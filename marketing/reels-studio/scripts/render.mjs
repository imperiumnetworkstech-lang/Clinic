// Renders every reel, then brings its loudness to -14 LUFS (Instagram's playback level).
// Run scripts/voice.py first. Usage (in marketing/reels-studio): node scripts/render.mjs [reel-id]
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const load = (file) =>
  JSON.parse(readFileSync(path.join(root, "src/data", file), "utf8")).reels;
const reels = [...load("reels.json"), ...load("topics.json")];
const only = process.argv[2];
if (only && !reels.some((r) => r.id === only))
  throw new Error(`No reel named ${only}`);
const raw = path.join(root, "out/raw");
mkdirSync(raw, { recursive: true });

const run = (cmd, args) => {
  const res = spawnSync(cmd, args, {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (res.status !== 0) throw new Error(`${cmd} ${args[0]} failed`);
};

for (const { id } of reels.filter((r) => !only || r.id === only)) {
  const draft = `out/raw/${id}.mp4`; // relative: the Windows shell splits paths with spaces
  run("npx", [
    "remotion",
    "render",
    id,
    draft,
    "--crf=18",
    "--audio-bitrate=192k",
    "--log=error",
    "--concurrency=4",
  ]);
  run("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-i",
    draft,
    "-c:v",
    "copy",
    "-af",
    "loudnorm=I=-14:TP=-1.5:LRA=9",
    "-ar",
    "48000",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    `out/${id}.mp4`,
  ]);
  process.stdout.write(`${id}: out/${id}.mp4\n`);
}
