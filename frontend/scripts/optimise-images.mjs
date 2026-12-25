/**
 * Turns the photos in frontend/photos into the WebP files the website shows
 * (public/images/opt), plus a list of their sizes that the <Picture> component uses to emit
 * srcset, width and height (no layout shift).
 *
 * To add a photo, put a JPG, PNG or WebP in frontend/photos and run:
 *   pnpm --filter @edc/frontend images
 * A JPG or PNG is replaced by a high-quality WebP, so the project stays small. The folder is not
 * public, and photos in photos/unused never reach the website.
 * Add the start of a name (e.g. `images team-`) to redo only those and keep the rest as they are.
 */
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'photos');
const output = path.join(root, 'public/images/opt');
const manifestFile = path.join(root, 'app/lib/images.generated.json');
const WIDTHS = [400, 640, 960, 1280];
/** Larger photos are never shown at more than this. */
const LARGEST = 3000;
const UNCOMPRESSED = /\.(jpe?g|png)$/i;

/** Several photos at once, but never so many that the computer slows down. */
async function each(items, work) {
  const queue = [...items];
  const worker = async () => {
    for (let item = queue.shift(); item; item = queue.shift()) await work(item);
  };
  await Promise.all(Array.from({ length: 4 }, worker));
}

const nameOf = (file) => file.replace(/\.[^.]+$/, '');

/** A new JPG or PNG takes the place of an older WebP with the same name. */
async function shrinkOriginal(folder, file) {
  const from = path.join(folder, file);
  const image = sharp(await readFile(from)).rotate();
  await image
    .resize({ width: LARGEST, height: LARGEST, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 90, effort: 6 })
    .toFile(path.join(folder, `${nameOf(file)}.webp`));
  await rm(from);
}

await mkdir(output, { recursive: true });
const only = process.argv[2];
const manifest = only ? JSON.parse(await readFile(manifestFile, 'utf8')) : {};
const files = (await readdir(source))
  .filter((file) => UNCOMPRESSED.test(file) || file.endsWith('.webp'))
  .filter((file) => !only || file.startsWith(only));
const replaced = new Set(files.filter((file) => UNCOMPRESSED.test(file)).map(nameOf));

await each(
  files.filter((file) => UNCOMPRESSED.test(file) || !replaced.has(nameOf(file))),
  async (file) => {
    const name = nameOf(file);
    const image = sharp(await readFile(path.join(source, file))).rotate();
    const { autoOrient } = await image.metadata();
    const scale = Math.min(1, LARGEST / Math.max(autoOrient.width, autoOrient.height));
    const width = Math.round(autoOrient.width * scale);
    const height = Math.round(autoOrient.height * scale);
    // A size close to the full one isn't worth a second file.
    const widths = [...WIDTHS.filter((w) => w < width * 0.85), width];
    for (const w of widths) {
      await image
        .clone()
        .resize({ width: w })
        .webp({ quality: 75, effort: 6 })
        .toFile(path.join(output, `${name}-${w}.webp`));
    }
    manifest[name] = { width, height, widths };
    if (UNCOMPRESSED.test(file)) await shrinkOriginal(source, file);
  },
);

const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => (a < b ? -1 : 1)));
await writeFile(manifestFile, `${JSON.stringify(sorted, null, 2)}\n`);

// Files left over from photos or sizes that are no longer used.
const wanted = new Set(
  Object.entries(sorted).flatMap(([name, { widths }]) => widths.map((w) => `${name}-${w}.webp`)),
);
for (const file of await readdir(output)) {
  if (!wanted.has(file)) await rm(path.join(output, file));
}
process.stdout.write(`Compressed ${files.length} photos; ${wanted.size} files on the website\n`);
