/**
 * Makes the silent before/after clips in public/videos/work from the clinic's originals.
 * Each half is permanently blurred from the top of the frame to just below the lowest point
 * the patient's eyes reach in the chosen seconds. Sound is removed: patients' voices identify them.
 *
 * Originals show full faces, so keep them outside the repository.
 * Run: node scripts/mask-work-videos.mjs <folder of originals> <path to ffmpeg>
 * After changing a clip, check every second of the result by eye before publishing it.
 */
import { execFileSync } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const [originals, ffmpeg] = process.argv.slice(2);
if (!originals || !ffmpeg) throw new Error('Usage: mask-work-videos.mjs <originals> <ffmpeg>');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const videos = path.join(root, 'public/videos/work');
const posters = path.join(root, 'public/images/original');
const file = (time) => path.join(originals, `WhatsApp Video 2026-12-18 at ${time}.mp4`);

/** size: source pixels; start/length: seconds; blur: [left, right] and top, as fractions of height. */
const CLIPS = [
  {
    id: '01',
    time: '6.01.11 PM',
    size: [480, 640],
    start: 0,
    length: 5.4,
    blur: [0.54, 0.54],
    top: 0.29,
  },
  {
    id: '02',
    time: '6.01.16 PM (1)',
    size: [368, 368],
    start: 4,
    length: 8,
    blur: [0.45, 0.46],
    top: 0.13,
  },
  {
    id: '03',
    time: '6.01.17 PM',
    size: [368, 368],
    start: 6.7,
    length: 4.8,
    blur: [0.45, 0.46],
    top: 0.13,
  },
  {
    id: '04',
    time: '6.01.20 PM (1)',
    size: [368, 368],
    start: 8,
    length: 4.5,
    blur: [0.43, 0.42],
    top: 0.08,
  },
  {
    id: '05',
    time: '6.01.22 PM',
    size: [368, 368],
    start: 0,
    length: 5.8,
    blur: [0.52, 0.52],
    top: 0.2,
  },
  {
    id: '06',
    time: '6.02.04 PM',
    size: [368, 368],
    start: 0,
    length: 8,
    blur: [0.43, 0.45],
    top: 0.12,
  },
];
const FEATHER = 0.045;

const run = (args) => execFileSync(ffmpeg, ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
const encode = ['-an', '-map_metadata', '-1', '-c:v', 'libx264', '-crf', '25', '-preset', 'slow'];
const web = ['-pix_fmt', 'yuv420p', '-movflags', '+faststart'];

await mkdir(videos, { recursive: true });
for (const { id, time, size, start, length, blur, top } of CLIPS) {
  const [width, height] = size;
  const pixels = Buffer.alloc(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const edge = (x < width / 2 ? blur[0] : blur[1]) * height;
      const strength = 1 - Math.max(0, y - edge) / (FEATHER * height);
      // The thin line between the two halves stays sharp.
      const divider = Math.abs(x - width / 2) < 3;
      pixels[y * width + x] = divider ? 0 : Math.round(255 * Math.max(0, Math.min(1, strength)));
    }
  }
  const mask = path.join(videos, `mask-${id}.png`);
  await writeFile(
    mask,
    await sharp(pixels, { raw: { width, height, channels: 1 } })
      .png()
      .toBuffer(),
  );
  const cropHeight = Math.round((width * 3) / 4 / 2) * 2;
  const output = path.join(videos, `work-${id}.mp4`);
  run([
    ...['-ss', `${start}`, '-t', `${length}`, '-i', file(time), '-loop', '1', '-i', mask],
    '-filter_complex',
    `[0:v]fps=30,split[sharp][copy];` +
      `[copy]scale=iw/16:-2:flags=area,scale=${width}:${height}:flags=bicubic,gblur=sigma=${width / 32}[soft];` +
      `[1:v]format=gray[alpha];[soft][alpha]alphamerge[cover];` +
      `[sharp][cover]overlay=shortest=1,crop=${width}:${cropHeight}:0:${Math.round(top * height)},` +
      `scale=640:480:flags=lanczos`,
    ...['-t', `${length}`, ...encode, ...web, output],
  ]);
  run([
    '-ss',
    '0.5',
    '-i',
    output,
    '-frames:v',
    '1',
    '-q:v',
    '2',
    path.join(posters, `work-${id}.jpg`),
  ]);
  await rm(mask);
}

// Close-up of the teeth only: nobody can be recognised, so nothing needs hiding but the sound.
const closeUp = path.join(videos, 'work-close-up.mp4');
run(['-i', file('6.01.10 PM (1)'), ...encode, ...web, closeUp]);
run([
  '-ss',
  '2',
  '-i',
  closeUp,
  '-frames:v',
  '1',
  '-q:v',
  '2',
  path.join(posters, 'work-close-up.jpg'),
]);
