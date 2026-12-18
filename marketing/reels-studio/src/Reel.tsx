import { Audio } from "@remotion/media";
import { TransitionSeries, springTiming } from "@remotion/transitions";
import type {
  TransitionPresentation,
  TransitionPresentationComponentProps,
} from "@remotion/transitions";
import {
  AbsoluteFill,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { EndCard } from "./EndCard";
import { FONT } from "./fonts";
import { Scene } from "./Scene";
import { SceneFull } from "./SceneFull";
import {
  TRANSITION,
  endCard,
  layout,
  reels,
  type ReelData,
  type Segment,
} from "./timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Soft dissolve: the old scene drifts forward and fades while the new one settles in. */
const PushZoom: React.FC<
  TransitionPresentationComponentProps<Record<string, never>>
> = ({ children, presentationDirection, presentationProgress: p }) => {
  const exiting = presentationDirection === "exiting";
  return (
    <AbsoluteFill
      style={{
        scale: String(exiting ? 1 + p * 0.05 : 0.97 + p * 0.03),
        opacity: exiting ? 1 - p : p,
        filter: `blur(${(exiting ? p : 1 - p) * 6}px)`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
const pushZoom = (): TransitionPresentation<Record<string, never>> => ({
  component: PushZoom,
  props: {},
});

/** Logo, AI label and progress segments that stay on screen across the scenes. */
const Chrome: React.FC<{ reel: ReelData; segments: Segment[] }> = ({
  reel,
  segments,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scenes = segments.slice(0, -1);
  const endStart = segments[segments.length - 1].start;
  const fade = interpolate(
    frame,
    [endStart, endStart + TRANSITION],
    [1, 0],
    clamp,
  );
  const firstHour = interpolate(frame, [0, endStart], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, opacity: fade }}>
      <div
        style={{
          position: "absolute",
          top: 116,
          left: 62,
          padding: "12px 20px",
          borderRadius: 22,
          background: "rgba(10,12,18,0.62)",
          backdropFilter: "blur(14px)",
          border: "1.5px solid rgba(255,255,255,0.14)",
          boxShadow: "0 16px 40px -18px rgba(0,0,0,0.7)",
        }}
      >
        <Img
          src={staticFile("brand/logo.png")}
          style={{ width: 240, display: "block" }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          top: 140,
          right: 70,
          background: "rgba(0,0,0,0.4)",
          border: "2px solid rgba(255,255,255,0.55)",
          borderRadius: 40,
          padding: "10px 24px",
          color: "#fff",
          fontSize: 28,
          fontWeight: 700,
          letterSpacing: "0.04em",
        }}
      >
        AI-generated
      </div>
      <div
        style={{
          position: "absolute",
          top: 262,
          left: 70,
          right: 70,
          display: "flex",
          gap: 10,
        }}
      >
        {scenes.map((s, i) => (
          <div
            key={i}
            style={{
              flex: s.duration,
              height: 7,
              borderRadius: 4,
              background: "rgba(255,255,255,0.28)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                background: "#fff",
                width: `${interpolate(frame, [s.start, s.start + s.duration - TRANSITION], [0, 100], clamp)}%`,
              }}
            />
          </div>
        ))}
      </div>
      {reel.timer && (
        <div
          style={{
            position: "absolute",
            top: 360,
            right: 100,
            width: 170,
            height: 170,
          }}
        >
          <svg
            viewBox="0 0 100 100"
            style={{ width: "100%", height: "100%", rotate: "-90deg" }}
          >
            <circle
              cx="50"
              cy="50"
              r="44"
              fill="rgba(0,0,0,0.45)"
              stroke="rgba(255,255,255,0.3)"
              strokeWidth="7"
            />
            <circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke="#fff"
              strokeWidth="7"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={1 - firstHour}
            />
          </svg>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
            }}
          >
            <div
              style={{
                fontSize: 50,
                fontWeight: 800,
                lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {Math.round(firstHour * 60)}
            </div>
            <div
              style={{
                fontSize: 20,
                fontWeight: 700,
                letterSpacing: "0.14em",
                marginTop: 6,
              }}
            >
              MIN
            </div>
          </div>
        </div>
      )}
      <div style={{ display: "none" }}>{fps}</div>
    </AbsoluteFill>
  );
};

export const Reel: React.FC<{ reelId: string }> = ({ reelId }) => {
  const reel = reels.find((r) => r.id === reelId) ?? reels[0];
  const { segments, total } = layout(reel);
  const { fps } = useVideoConfig();
  const last = segments.length - 1;

  // The music dips while the voice is speaking.
  const speaking = segments.map((s) => [
    s.start + s.lead,
    s.start + s.lead + Math.ceil(s.voice.length * fps),
  ]);
  const musicVolume = (f: number) => {
    const duck = Math.max(
      ...speaking.map(([a, b]) =>
        interpolate(f, [a - 6, a, b, b + 8], [0, 1, 1, 0], clamp),
      ),
    );
    const fades = interpolate(
      f,
      [0, 8, total - 40, total],
      [0, 1, 1, 0],
      clamp,
    );
    return (0.3 - 0.21 * duck) * fades;
  };

  return (
    <AbsoluteFill style={{ background: "#0b0b10" }}>
      <TransitionSeries>
        {reel.scenes.flatMap((scene, i) => [
          <TransitionSeries.Sequence
            key={`s${i}`}
            name={scene.kicker}
            durationInFrames={segments[i].duration}
          >
            {reel.layout === "full" ? (
              <SceneFull
                scene={scene}
                theme={reel.theme}
                lead={segments[i].lead}
                duration={segments[i].duration}
                index={i}
              />
            ) : (
              <Scene
                scene={scene}
                theme={reel.theme}
                lead={segments[i].lead}
                duration={segments[i].duration}
              />
            )}
          </TransitionSeries.Sequence>,
          <TransitionSeries.Transition
            key={`t${i}`}
            presentation={pushZoom()}
            timing={springTiming({
              config: { damping: 200, mass: 1.2 },
              durationInFrames: TRANSITION,
            })}
          />,
        ])}
        <TransitionSeries.Sequence
          name="End card"
          durationInFrames={segments[last].duration}
        >
          <EndCard
            card={endCard}
            voice={reel.endVoice}
            theme={reel.theme}
            lead={segments[last].lead}
          />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      <Chrome reel={reel} segments={segments} />
      <Audio src={staticFile(reel.music)} volume={musicVolume} />
      {segments.slice(1).map((s, i) => (
        <Sequence key={`w${i}`} from={Math.max(s.start - 4, 0)} name="Whoosh">
          <Audio
            src={staticFile("audio/whoosh.mp3")}
            trimBefore={9}
            volume={0.28}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
