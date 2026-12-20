/**
 * Prepares the clinic's before/after photos for the gallery. Face photos show the whole head,
 * with everything from the hair to the middle of the nose blurred beyond recovery. Close-ups of teeth are only cropped. Metadata is dropped.
 *
 * The original photos identify patients: keep them outside the repository.
 * Run: node scripts/mask-smiles.mjs <folder of originals> [output folder], then `pnpm images`.
 */
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [source, output = path.join(root, 'public/images/original')] = process.argv.slice(2);
if (!source) throw new Error('Pass the folder that holds the original photos');

const FACE_SIZE = { width: 720, height: 960 };
const TEETH_SIZE = { width: 960, height: 540 };
/** How far down the photo the mouth sits (0 to 1), where the original leaves enough room. */
const MOUTH_AT = 0.7;

/**
 * Positions are in a 472-unit square that the photo is fitted into, centred.
 * side: [mouth left x, mouth right x, mouth y, eyes y]; panel: the [left, top, right, bottom] of
 * that half of the collage; mouthAt: how far down the crop the mouth sits (0 to 1).
 */
const FACES = [
  { id: '01', photo: 4, before: [81, 168, 283, 191], after: [318, 403, 291, 200] },
  { id: '02', photo: 7, before: [74, 171, 301, 172], after: [318, 409, 286, 185] },
  {
    id: '03',
    photo: 8,
    before: [68, 161, 216, 118],
    after: [313, 401, 193, 105],
    panels: [
      [1, 110, 237, 359],
      [243, 110, 469, 359],
    ],
  },
  { id: '04', photo: 9, before: [78, 163, 266, 171], after: [314, 394, 257, 163] },
  { id: '05', photo: 10, before: [86, 160, 268, 176], after: [321, 394, 272, 174] },
  {
    id: '06',
    photo: 11,
    before: [81, 168, 328, 252],
    after: [319, 406, 320, 249],
    // The clinic drew black glasses on this photo; paint them out so they do not blur into blobs.
    glasses: [
      [74, 231, 174, 231],
      [301, 231, 404, 228],
    ],
    panels: [
      [5, 5, 240, 464],
      [250, 5, 467, 464],
    ],
  },
  { id: '07', photo: 12, before: [81, 154, 273, 184], after: [316, 386, 269, 183] },
  {
    id: '08',
    photo: 13,
    before: [80, 149, 284, 198],
    after: [308, 382, 282, 193],
    panels: [
      [10, 10, 240, 460],
      [252, 10, 462, 460],
    ],
  },
  {
    id: '09',
    photo: 14,
    before: [62, 152, 318, 206],
    after: [292, 384, 314, 208],
    panels: [
      [6, 6, 228, 466],
      [235, 6, 467, 466],
    ],
  },
  {
    id: '10',
    photo: 15,
    before: [73, 152, 286, 192],
    after: [298, 372, 268, 194],
    panels: [
      [5, 8, 229, 462],
      [238, 8, 466, 462],
    ],
  },
  { id: '11', photo: 16, before: [76, 168, 300, 181], after: [312, 406, 298, 191] },
  { id: '12', photo: 17, before: [66, 161, 290, 178], after: [301, 388, 287, 176] },
  {
    id: '13',
    photo: 18,
    before: [82, 170, 278, 179],
    after: [316, 394, 265, 178],
    panels: [
      [5, 6, 229, 466],
      [236, 10, 467, 466],
    ],
  },
  {
    id: '14',
    photo: 19,
    before: [82, 166, 295, 189],
    after: [311, 392, 281, 185],
    panels: [
      [5, 6, 239, 465],
      [247, 6, 467, 465],
    ],
  },
  {
    id: '15',
    photo: 20,
    before: [70, 154, 293, 194],
    after: [306, 394, 298, 200],
    panels: [
      [4, 4, 221, 466],
      [228, 4, 467, 466],
    ],
  },
  { id: '17', photo: 22, before: [76, 152, 306, 199], after: [318, 392, 288, 188] },
  {
    id: '18',
    photo: 23,
    before: [72, 154, 268, 192],
    after: [311, 378, 260, 178],
    panels: [
      [7, 8, 223, 421],
      [232, 8, 465, 428],
    ],
  },
  {
    id: '19',
    photo: 24,
    before: [82, 151, 332, 251],
    after: [314, 382, 330, 250],
    panels: [
      [10, 10, 234, 461],
      [246, 10, 462, 461],
    ],
  },
  { id: '22', photo: 28, before: [76, 138, 265, 192], after: [318, 378, 257, 186] },
  {
    id: '23',
    photo: 29,
    before: [89, 150, 275, 203],
    after: [326, 384, 274, 207],
    panels: [
      [4, 5, 226, 466],
      [239, 5, 466, 466],
    ],
  },
  { id: '24', photo: 30, before: [91, 156, 293, 209], after: [328, 386, 288, 208] },
  {
    id: '25',
    photo: 32,
    before: [172, 290, 174, 46],
    after: [172, 292, 384, 259],
    panels: [
      [10, 9, 462, 226],
      [10, 242, 462, 462],
    ],
  },
  { id: '26', photo: 33, before: [76, 156, 284, 209], after: [311, 374, 283, 208] },
  { id: '27', photo: 34, before: [88, 191, 310, 166], after: [318, 411, 308, 161] },
  { id: '30', photo: 37, before: [76, 168, 316, 183], after: [301, 390, 300, 200] },
  { id: '31', photo: 38, before: [70, 160, 297, 180], after: [311, 398, 294, 180] },
  {
    id: '34',
    photo: 41,
    before: [180, 264, 176, 68],
    after: [178, 260, 402, 293],
    panels: [
      [68, 8, 403, 226],
      [68, 242, 403, 460],
    ],
  },
];
/** The usual collage: two tall photos side by side. */
const SIDE_BY_SIDE = [
  [6, 8, 231, 463],
  [241, 8, 466, 463],
];

/** Photos that show teeth only: [left, top, width] of each crop. */
const TEETH = [
  { id: '16', photo: 21, before: [33, 8, 400], after: [33, 241, 400] },
  { id: '20', photo: 25, before: [36, 5, 396], after: [36, 241, 396] },
  { id: '21', photo: 26, before: [10, 7, 396], after: [10, 240, 396] },
  { id: '28', photo: 35, before: [14, 9, 390], after: [14, 243, 390] },
  { id: '29', photo: 36, before: [7, 329, 220], after: [242, 327, 222] },
  { id: '32', photo: 39, before: [20, 3, 430], after: [38, 256, 370] },
  { id: '33', photo: 40, before: [41, 7, 394], after: [46, 241, 394] },
];

const photos = (await readdir(source)).filter((name) => /\.jpe?g$/i.test(name)).sort();
await mkdir(output, { recursive: true });

/** Cuts a box (in 472-unit coordinates) out of a photo and scales it to the output size. */
async function cut(photo, box, size) {
  const file = path.join(source, photos[photo - 1]);
  const { width, height } = await sharp(file).metadata();
  const scale = Math.max(width, height) / 472;
  const left = Math.max(0, Math.round((box.x - (472 - width / scale) / 2) * scale));
  const top = Math.max(0, Math.round((box.y - (472 - height / scale) / 2) * scale));
  return sharp(file)
    .extract({
      left,
      top,
      width: Math.min(Math.round(box.w * scale), width - left),
      height: Math.min(Math.round(box.h * scale), height - top),
    })
    .resize({ ...size, fit: 'cover', kernel: 'lanczos3' })
    .png()
    .toBuffer();
}

const save = (image, id, side) =>
  image.jpeg({ quality: 90, mozjpeg: true }).toFile(path.join(output, `result-${id}-${side}.jpg`));

async function face({ id, photo, panels = SIDE_BY_SIDE, glasses, ...item }) {
  const { width, height } = FACE_SIZE;
  for (const [index, side] of ['before', 'after'].entries()) {
    const [left, right, mouthY, eyesY] = item[side];
    const [x0, y0, x1, y1] = panels[index];
    const mouth = right - left;
    // As wide as the original allows. Wide, short originals are taken at full height, as a square.
    const w = Math.min(x1 - x0, y1 - y0);
    const h = (w * height) / width;
    const x = Math.min(Math.max((left + right) / 2 - w / 2, x0), x1 - w);
    const y = Math.min(Math.max(mouthY - h * MOUTH_AT, y0), y1 - h);
    const unit = width / w;
    // Where the original stops short of 3:4, its top edge is stretched up; the blur covers it.
    const missing = Math.max(0, Math.round((y0 - y) * unit));
    const photoPart = await cut(
      photo,
      { x, y: Math.max(y, y0), w, h: h - missing / unit },
      { width, height: height - missing },
    );
    const [ax, ay, bx, by] = glasses?.[index] ?? [];
    const paint = `<svg width="${width}" height="${height}">${
      glasses
        ? `<g fill="#cf9a86" transform="scale(${unit}) translate(${-x} ${-y})"><rect x="${ax}" y="${ay - 12}" width="${bx - ax}" height="24"/><circle cx="${ax}" cy="${ay}" r="42"/><circle cx="${bx}" cy="${by}" r="42"/></g>`
        : ''
    }</svg>`;
    const extended = await sharp(photoPart)
      .extend({ top: missing, extendWith: 'copy' })
      .png()
      .toBuffer();
    const crop = await sharp(extended)
      .composite([{ input: Buffer.from(paint) }])
      .png()
      .toBuffer();
    // Solid blur to just below the eyes, then a short fade into the sharp lower face.
    const solid = (eyesY + mouth * 0.3 - y) * unit;
    const fade = mouth * 0.28 * unit;
    const mask = Buffer.from(
      `<svg width="${width}" height="${height}"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${solid}" y2="${solid + fade}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
    );
    const blurred = await sharp(
      await sharp(crop)
        .blur(mouth * unit * 0.17)
        .png()
        .toBuffer(),
    )
      .ensureAlpha()
      .composite([{ input: mask, blend: 'dest-in' }])
      .png()
      .toBuffer();
    await save(sharp(crop).composite([{ input: blurred }]), id, side);
  }
}

for (const item of FACES) await face(item);
for (const item of TEETH) {
  for (const side of ['before', 'after']) {
    const [x, y, w] = item[side];
    const h = (w * TEETH_SIZE.height) / TEETH_SIZE.width;
    await save(sharp(await cut(item.photo, { x, y, w, h }, TEETH_SIZE)), item.id, side);
  }
}
process.stdout.write(`Prepared ${FACES.length + TEETH.length} before/after pairs\n`);
