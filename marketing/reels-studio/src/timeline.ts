import data from "./data/reels.json";
import topics from "./data/topics.json";

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
/** Frames two scenes overlap during a transition. */
export const TRANSITION = 16;
/** Frames before the first line of the reel starts. */
const HOOK_LEAD = 8;
/** Breathing room after each line, before the next scene begins to move in. */
const PAUSE = 14;
/** End card stays this long after its line. */
const END_HOLD = 75;
const MIN_SCENE = 75;

export type Word = { w: string; t: number; d: number };
export type Voice = { src: string; length: number; words: Word[] };
export type SceneData = {
  kind?: "hook" | "outro";
  /** Path under public/footage without extension; "p/…" is a still photo (.jpg), the rest are .mp4. */
  footage: string;
  /** "band": a landscape shot kept whole in a framed band above the captions. */
  fit?: "band";
  /** Second of the clip to start from, and its playback speed. */
  start?: number;
  rate?: number;
  focus: string;
  kicker: string;
  title: string;
  body?: string;
  accent?: string;
  vo: string;
  voice: Voice;
};
export type ReelData = {
  id: string;
  /** "full": footage fills the frame. Otherwise it sits in a rounded card. */
  layout?: "full";
  theme: string;
  music: string;
  timer?: boolean;
  scenes: SceneData[];
  endVoice: Voice;
};
export type EndCardData = {
  clinics: string[];
  region: string;
  phone: string;
  website: string;
  disclaimer: string;
};

export const reels = [...data.reels, ...topics.reels] as ReelData[];
export const endCard = data.endCard as EndCardData;

export type Segment = {
  /** Frame where the segment starts on the reel's timeline (its transition in begins here). */
  start: number;
  duration: number;
  /** Frames from the segment start until its voice line begins. */
  lead: number;
  voice: Voice;
};

/** Lays the scenes and the end card out back to back, each sized to fit its voice line. */
export const layout = (reel: ReelData) => {
  const segments: Segment[] = [];
  let cursor = 0;
  const voices = [...reel.scenes.map((s) => s.voice), reel.endVoice];
  voices.forEach((voice, i) => {
    const isEnd = i === voices.length - 1;
    const lead = i === 0 ? HOOK_LEAD : TRANSITION;
    const speech = Math.ceil(voice.length * FPS);
    const duration = Math.max(
      lead + speech + (isEnd ? END_HOLD : PAUSE + TRANSITION),
      MIN_SCENE,
    );
    segments.push({ start: cursor, duration, lead, voice });
    cursor += duration - TRANSITION;
  });
  const total = cursor + TRANSITION;
  return { segments, total };
};
