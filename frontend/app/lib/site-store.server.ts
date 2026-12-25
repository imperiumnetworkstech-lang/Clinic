import { db, firebaseConfigured } from './firebase.server';
import { removePhotos } from './media-store.server';
import { sectionSchemas, type SectionName } from './site-schema';
import type { FaqItem, SiteEdits } from './site';

/** The owner's edits: one small Firestore document per section, under `site/`. */
type Stored = SiteEdits & { faqs?: FaqItem[] };

const TTL_MS = Number(process.env.CONTENT_CACHE_MS ?? 30_000);
const SECTIONS = Object.keys(sectionSchemas) as SectionName[];
let cache: { at: number; value: Stored } | null = null;

/** Straight from the database, for the edit screens. */
export async function readEdits(): Promise<Stored> {
  const documents = await db().getAll(...SECTIONS.map((name) => db().collection('site').doc(name)));
  const edits: Record<string, unknown> = {};
  documents.forEach((document, index) => {
    const name = SECTIONS[index];
    if (!name || !document.exists) return;
    const parsed = sectionSchemas[name].safeParse(document.get('data'));
    if (parsed.success) edits[name] = parsed.data;
  });
  return edits as Stored;
}

/** For visitors: cached briefly, and never slow or broken because of the database. */
export async function loadEdits(): Promise<Stored> {
  if (!firebaseConfigured()) return {};
  if (cache && Date.now() - cache.at < TTL_MS) return cache.value;
  let timer: NodeJS.Timeout | undefined;
  try {
    const value = await Promise.race([
      readEdits(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Firestore timed out')), 3000);
      }),
    ]);
    cache = { at: Date.now(), value };
    return value;
  } catch {
    // Showing the bundled gallery here could bring back a patient photo that was taken down.
    return cache?.value ?? { gallery: { sections: [], items: [] } };
  } finally {
    clearTimeout(timer);
  }
}

function photosIn(section: unknown): string[] {
  const links = JSON.stringify(section ?? null).match(/\/media\/[a-f0-9]{32}\.jpg/g);
  return [...new Set(links ?? [])];
}

/** Saves one section, then deletes uploaded photos nothing on the site uses any more. */
export async function saveSection(name: SectionName, value: unknown): Promise<void> {
  const before = await readEdits();
  await db().collection('site').doc(name).set({ data: value, updatedAt: new Date().toISOString() });
  cache = null;
  const stillUsed = new Set(photosIn({ ...before, [name]: value }));
  const unused = photosIn(before[name]).filter((path) => !stillUsed.has(path));
  // The edit is already saved, so a leftover file must not make it look as if saving failed.
  await removePhotos(unused).catch(() => undefined);
}
