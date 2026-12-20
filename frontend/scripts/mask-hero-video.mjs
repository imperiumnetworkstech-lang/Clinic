/**
 * Makes the silent cover video (public/videos/hero-consultation.mp4) and its poster from the
 * clinic's original, permanently blurring both patients' heads as the camera moves.
 *
 * The original shows patients' faces and voices, so keep it outside the repository.
 * Run: node scripts/mask-hero-video.mjs <IMG_0800.MOV> <path to ffmpeg>, then `images`.
 * After any change, check the whole result by eye before publishing it.
 */
import { execFileSync } from 'node:child_process';
import { rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [original, ffmpeg] = process.argv.slice(2);
if (!original || !ffmpeg) throw new Error('Usage: mask-hero-video.mjs <original> <ffmpeg>');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'public/videos/hero-consultation.mp4');
const poster = path.join(root, 'public/images/original/hero-consultation.jpg');

const FPS = 30;
const SECONDS = 6.5;
/** Head centres are tracked every 0.4s on a 506x900 copy of the frame. */
const [WIDTH, HEIGHT, STEP] = [506, 900, 0.4];
const HEADS = [
  {
    radius: [37, 36],
    x: [63, 63, 63, 60, 54, 45, 34, 24, 9, -7, -23, -39],
    y: [460, 458, 458, 458, 460, 462, 464, 465, 467, 469, 471, 473],
  },
  {
    radius: [52, 47],
    x: [75, 75, 77, 71, 63, 53, 40, 28, 10, -7, -22, -40, -58],
    y: [551, 547, 547, 547, 547, 547, 549, 551, 553, 555, 561, 568, 575],
  },
];

/** Straight-line position between tracked points; the last movement carries on off-screen. */
function at(points, time) {
  const index = Math.min(Math.floor(time / STEP), points.length - 2);
  return points[index] + (points[index + 1] - points[index]) * (time / STEP - index);
}

const frames = Math.round(SECONDS * FPS);
const mask = Buffer.alloc(WIDTH * HEIGHT * frames);
for (let frame = 0; frame < frames; frame++) {
  for (const { radius, x, y } of HEADS) {
    const [cx, cy] = [at(x, frame / FPS), at(y, frame / FPS)];
    for (let py = Math.max(0, Math.floor(cy - 70)); py < Math.min(HEIGHT, cy + 70); py++) {
      for (let px = 0; px < Math.min(WIDTH, cx + 80); px++) {
        const distance = Math.hypot((px - cx) / radius[0], (py - cy) / radius[1]);
        const strength = Math.round(255 * Math.max(0, Math.min(1, (1.16 - distance) / 0.16)));
        const index = (frame * HEIGHT + py) * WIDTH + px;
        mask[index] = Math.max(mask[index], strength);
      }
    }
  }
}
const maskFile = path.join(root, 'public/videos/hero-mask.raw');
await writeFile(maskFile, mask);

const run = (args) => execFileSync(ffmpeg, ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
run([
  ...['-i', original, '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${WIDTH}x${HEIGHT}`],
  ...['-r', `${FPS}`, '-i', maskFile, '-filter_complex'],
  `[0:v]fps=${FPS},scale=1080:1920:flags=lanczos,setsar=1,split[sharp][copy];` +
    `[copy]scale=40:72:flags=area,scale=1080:1920:flags=bicubic,gblur=sigma=14[soft];` +
    `[1:v]scale=1080:1920,format=gray[alpha];[soft][alpha]alphamerge[cover];` +
    `[sharp][cover]overlay=shortest=1,crop=1080:1300:0:490`,
  ...['-t', `${SECONDS}`, '-an', '-map_metadata', '-1', '-c:v', 'libx264', '-crf', '26'],
  ...['-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', output],
]);
await rm(maskFile);
run(['-i', output, '-frames:v', '1', '-q:v', '2', poster]);
