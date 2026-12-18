import { Audio, Video } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FONT } from "./fonts";
import type { SceneData, Word } from "./timeline";

const CARD = { left: 70, top: 330, width: 940, height: 760 };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Footage: a blurred full-screen copy behind a sharp, rounded frame with a slow push-in. */
const Footage: React.FC<{ src: string; focus: string; duration: number }> = ({
  src,
  focus,
  duration,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({
    frame,
    fps,
    config: { damping: 200 },
    durationInFrames: 24,
  });
  return (
    <>
      <AbsoluteFill style={{ scale: "1.25" }}>
        <Video
          src={staticFile(`footage/${src}.mp4`)}
          muted
          loop
          objectFit="cover"
          style={{
            width: "100%",
            height: "100%",
            filter: "blur(38px) brightness(0.5) saturate(1.25)",
          }}
        />
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          ...CARD,
          borderRadius: 44,
          overflow: "hidden",
          boxShadow: "0 50px 90px -30px rgba(0,0,0,0.75)",
          outline: "2px solid rgba(255,255,255,0.22)",
          scale: String(interpolate(enter, [0, 1], [0.96, 1])),
          translate: `0px ${interpolate(enter, [0, 1], [30, 0])}px`,
          opacity: interpolate(frame, [0, 12], [0, 1], clamp),
        }}
      >
        <Video
          src={staticFile(`footage/${src}.mp4`)}
          muted
          loop
          objectFit="cover"
          style={{
            width: "100%",
            height: "100%",
            objectPosition: focus,
            scale: String(
              interpolate(frame, [0, duration], [1.08, 1.0], clamp),
            ),
          }}
        />
        <AbsoluteFill
          style={{
            background:
              "linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.62) 100%)",
          }}
        />
      </div>
    </>
  );
};

/** Short caption lines of the voice, with the spoken word lit up, sitting on the footage. */
type Box = { left: number; width: number; top: number };
const CARD_CAPTIONS: Box = {
  left: CARD.left + 40,
  width: CARD.width - 80,
  top: CARD.top + CARD.height - 190,
};

export const Captions: React.FC<{
  words: Word[];
  lead: number;
  theme: string;
  box?: Box;
  size?: number;
}> = ({ words, lead, theme, box = CARD_CAPTIONS, size = 64 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = (frame - lead) / fps;
  const groups: Word[][] = [];
  words.forEach((w, i) => {
    const prev = words[i - 1];
    const g = groups[groups.length - 1];
    const pause = prev !== undefined && w.t - (prev.t + prev.d) > 0.12;
    if (!g || g.length >= 4 || pause) groups.push([w]);
    else g.push(w);
  });
  const idx = groups.findIndex(
    (g, i) => time < (groups[i + 1]?.[0].t ?? Infinity) - 0.02,
  );
  const group = groups[idx];
  if (!group || time < group[0].t - 0.08) return null;
  const local = time - group[0].t;
  const appear = interpolate(local, [-0.1, 0.12], [0, 1], {
    ...clamp,
    easing: Easing.out(Easing.cubic),
  });
  return (
    <div
      style={{
        position: "absolute",
        ...box,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "4px 18px",
        opacity: appear,
        translate: `0px ${(1 - appear) * 12}px`,
      }}
    >
      {group.map((w, i) => {
        const on = time >= w.t;
        const current = on && time < w.t + w.d + 0.05;
        return (
          <span
            key={i}
            style={{
              fontFamily: FONT,
              fontSize: size,
              fontWeight: 800,
              letterSpacing: "-0.02em",
              textTransform: "uppercase",
              color: on ? "#ffffff" : "rgba(255,255,255,0.82)",
              background: current ? theme : "transparent",
              borderRadius: 16,
              padding: "0 14px",
              textShadow: current
                ? "none"
                : "0 3px 6px rgba(0,0,0,0.55), 0 6px 26px rgba(0,0,0,0.7)",
            }}
          >
            {w.w}
          </span>
        );
      })}
    </div>
  );
};

/** Kicker label, headline whose words land one after another, and the supporting line. */
export const Headline: React.FC<{
  scene: SceneData;
  theme: string;
  top?: number;
  right?: number;
}> = ({ scene, theme, top = CARD.top + CARD.height + 56, right = 80 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const big = scene.kind === "hook" || scene.kind === "outro";
  const words = scene.title.split(" ");
  const accent = (scene.accent ?? "").toLowerCase();
  const kick = spring({
    frame: frame - 6,
    fps,
    config: { damping: 200 },
    durationInFrames: 20,
  });
  const bodyIn = spring({
    frame: frame - 16 - words.length * 3,
    fps,
    config: { damping: 200 },
    durationInFrames: 22,
  });
  return (
    <div
      style={{ position: "absolute", left: 80, right, top, fontFamily: FONT }}
    >
      <div
        style={{
          display: "inline-block",
          background: theme,
          color: "#fff",
          borderRadius: 40,
          padding: "12px 28px",
          fontSize: 32,
          fontWeight: 800,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          opacity: kick,
          translate: `${interpolate(kick, [0, 1], [-24, 0])}px 0px`,
        }}
      >
        {scene.kicker}
      </div>
      <div
        style={{
          marginTop: 26,
          fontSize: big ? 104 : 92,
          fontWeight: 800,
          lineHeight: 1.02,
          letterSpacing: "-0.035em",
          color: "#fff",
          textShadow: "0 6px 30px rgba(0,0,0,0.45)",
        }}
      >
        {words.map((w, i) => {
          const s = spring({
            frame: frame - 10 - i * 3,
            fps,
            config: { damping: 200 },
            durationInFrames: 20,
          });
          const isAccent =
            accent !== "" && w.replace(/[^\w']/g, "").toLowerCase() === accent;
          const mark = spring({
            frame: frame - 16 - words.length * 3,
            fps,
            config: { damping: 200 },
            durationInFrames: 18,
          });
          return (
            <span key={i}>
              <span
                style={{
                  display: "inline-block",
                  position: "relative",
                  opacity: interpolate(s, [0, 0.6], [0, 1], clamp),
                  translate: `0px ${interpolate(s, [0, 1], [24, 0])}px`,
                  padding: isAccent ? "0 14px" : 0,
                }}
              >
                {isAccent && (
                  <span
                    style={{
                      position: "absolute",
                      inset: "8% 0 2% 0",
                      background: theme,
                      borderRadius: 16,
                      zIndex: -1,
                      scale: `${mark} 1`,
                      transformOrigin: "left center",
                    }}
                  />
                )}
                {w}
              </span>{" "}
            </span>
          );
        })}
      </div>
      {scene.body && (
        <div
          style={{
            marginTop: 20,
            fontSize: 46,
            fontWeight: 500,
            lineHeight: 1.28,
            color: "rgba(255,255,255,0.86)",
            opacity: bodyIn,
            translate: `0px ${interpolate(bodyIn, [0, 1], [16, 0])}px`,
          }}
        >
          {scene.body}
        </div>
      )}
    </div>
  );
};

export const Scene: React.FC<{
  scene: SceneData;
  theme: string;
  lead: number;
  duration: number;
}> = ({ scene, theme, lead, duration }) => {
  return (
    <AbsoluteFill style={{ background: "#0b0b10", isolation: "isolate" }}>
      <Footage src={scene.footage} focus={scene.focus} duration={duration} />
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, ${theme}55 0%, rgba(10,10,16,0) 30%, rgba(10,10,16,0.55) 62%, rgba(10,10,16,0.92) 100%)`,
        }}
      />
      <Headline scene={scene} theme={theme} />
      <Captions words={scene.voice.words} lead={lead} theme={theme} />
      <Sequence from={lead} name="Voice">
        <Audio src={staticFile(scene.voice.src)} />
      </Sequence>
    </AbsoluteFill>
  );
};
