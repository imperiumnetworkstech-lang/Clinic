import { Audio, Video } from "@remotion/media";
import {
  AbsoluteFill,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Captions, Headline } from "./Scene";
import { FPS, type SceneData } from "./timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The scene's clip or photo, filling whatever box it is placed in. */
const Media: React.FC<{ scene: SceneData; style?: React.CSSProperties }> = ({
  scene,
  style,
}) => {
  const look: React.CSSProperties = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    ...style,
  };
  if (scene.footage.startsWith("p/")) {
    return (
      <Img src={staticFile(`footage/${scene.footage}.jpg`)} style={look} />
    );
  }
  return (
    <Video
      src={staticFile(`footage/${scene.footage}.mp4`)}
      muted
      loop
      objectFit="cover"
      trimBefore={scene.start ? Math.round(scene.start * FPS) : undefined}
      playbackRate={scene.rate ?? 1}
      style={look}
    />
  );
};

/** Slow, steady camera push over the scene. */
const Push: React.FC<{
  duration: number;
  drift: number;
  from?: number;
  children: React.ReactNode;
}> = ({ duration, drift, from = 1.1, children }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        scale: String(interpolate(frame, [0, duration], [from, 1.0], clamp)),
        translate: `${interpolate(frame, [0, duration], [drift * 24, 0], clamp)}px 0px`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** A landscape shot kept whole in a framed band, over a soft blurred copy of itself. */
const Band: React.FC<{
  scene: SceneData;
  theme: string;
  duration: number;
  drift: number;
}> = ({ scene, theme, duration, drift }) => (
  <>
    <AbsoluteFill style={{ scale: "1.3" }}>
      <Media
        scene={scene}
        style={{ filter: "blur(40px) brightness(0.5) saturate(1.2)" }}
      />
    </AbsoluteFill>
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${theme}66 0%, rgba(7,8,12,0) 45%)`,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 60,
        top: 306,
        width: 960,
        height: 540,
        borderRadius: 36,
        overflow: "hidden",
        boxShadow: "0 40px 90px -30px rgba(0,0,0,0.85)",
        outline: "3px solid rgba(255,255,255,0.25)",
      }}
    >
      <Push duration={duration} drift={drift} from={1.06}>
        <Media
          scene={scene}
          style={{ filter: "contrast(1.04) saturate(1.06)" }}
        />
      </Push>
    </div>
  </>
);

/** A scene where the footage fills the 9:16 frame (or a framed band) and the words sit over it. */
export const SceneFull: React.FC<{
  scene: SceneData;
  theme: string;
  lead: number;
  duration: number;
  index: number;
}> = ({ scene, theme, lead, duration, index }) => {
  const big = scene.kind === "hook" || scene.kind === "outro";
  const drift = index % 2 === 0 ? 1 : -1;
  return (
    <AbsoluteFill style={{ background: "#07080c", isolation: "isolate" }}>
      {scene.fit === "band" ? (
        <Band scene={scene} theme={theme} duration={duration} drift={drift} />
      ) : (
        <>
          <Push duration={duration} drift={drift}>
            <Media
              scene={scene}
              style={{ filter: "contrast(1.06) saturate(1.08)" }}
            />
          </Push>
          {/* Brand tint at the top. */}
          <AbsoluteFill
            style={{
              background: `linear-gradient(180deg, ${theme}66 0%, rgba(7,8,12,0.15) 22%, rgba(7,8,12,0) 38%)`,
            }}
          />
        </>
      )}
      {/* Deep shade at the bottom so the words always read cleanly. */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(7,8,12,0) 42%, rgba(7,8,12,0.35) 52%, rgba(7,8,12,0.86) 74%, rgba(7,8,12,0.94) 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 40%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.35) 100%)",
        }}
      />
      <Captions
        words={scene.voice.words}
        lead={lead}
        theme={theme}
        size={70}
        box={{ left: 70, width: 940, top: 880 }}
      />
      <Headline
        scene={scene}
        theme={theme}
        top={big ? 1110 : 1140}
        right={150}
      />
      <Sequence from={lead} name="Voice">
        <Audio src={staticFile(scene.voice.src)} />
      </Sequence>
    </AbsoluteFill>
  );
};
