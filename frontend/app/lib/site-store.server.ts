import { db, firebaseConfigured } from './firebase.server';
import { removePhotos } from './media-store.server';
import { sectionSchemas, type SectionName } from './site-schema';
import type { FaqItem, SiteEdits } from './site';

/** The owner's edits: one small Firestore document per section, under `site/`. */
type Stored = SiteEdits & { faqs?: FaqItem[] };

const TTL_MS = Number(process.env.CONTENT_CACHE_MS ?? 30_000);
const SECTIONS = Object.keys(sectionSchemas) as SectionName[];
/** After the database fails, visitors aren't made to wait for it again for this long. */
const RETRY_MS = 10_000;
let cache: { at: number; value: Stored } | null = null;
let refreshing: Promise<Stored> | null = null;
let retryAfter = 0;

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

/** The database, or an error after three seconds. */
async function readEditsInTime(): Promise<Stored> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      readEdits(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Firestore timed out')), 3000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** One refresh at a time, shared by every visitor who needs it. */
function refresh(): Promise<Stored> {
  const startedFrom = cache;
  refreshing ??= readEditsInTime()
    .then((value) => {
      // A save while this was reading has cleared the copy: what was read may be out of date.
      if (cache === startedFrom) cache = { at: Date.now(), value };
      return value;
    })
    .catch(() => {
      retryAfter = Date.now() + RETRY_MS;
      // Showing the bundled gallery here could bring back a patient photo that was taken down.
      return cache?.value ?? { gallery: { sections: [], items: [] } };
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

/**
 * For visitors: never slow or broken because of the database. A copy that is a little old is shown
 * at once and refreshed behind the scenes; only the first visit, or a very old copy, waits.
 */
export async function loadEdits(): Promise<Stored> {
  if (!firebaseConfigured()) return {};
  const age = cache ? Date.now() - cache.at : Infinity;
  if (cache && age < TTL_MS) return cache.value;
  if (Date.now() < retryAfter) return cache?.value ?? { gallery: { sections: [], items: [] } };
  const fresh = refresh();
  return cache && age < TTL_MS * 10 ? cache.value : fresh;
}

function photosIn(section: unknown): string[] {
  const links = JSON.stringify(section ?? null).match(/\/media\/[a-f0-9]{32}\.(?:webp|jpg)/g);
  return [...new Set(links ?? [])];
}

/** Saves one section, then deletes uploaded photos nothing on the site uses any more. */
export async function saveSection(name: SectionName, value: unknown): Promise<void> {
  const before = await readEdits();
  await db().collection('site').doc(name).set({ data: value, updatedAt: new Date().toISOString() });
  cache = null;
  refreshing = null;
  const stillUsed = new Set(photosIn({ ...before, [name]: value }));
  const unused = photosIn(before[name]).filter((path) => !stillUsed.has(path));
  // The edit is already saved, so a leftover file must not make it look as if saving failed.
  await removePhotos(unused).catch(() => undefined);
}
