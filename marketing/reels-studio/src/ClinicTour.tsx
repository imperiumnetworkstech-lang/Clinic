import { Audio, Video } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import candolimVoice from "./data/tour.json";
import mapusaVoice from "./data/tour-mapusa.json";
import { FONT } from "./fonts";
import { Captions } from "./Scene";

const FPS = 30;
const THEME = "#d2027f";
/** Frames of quiet before the voice starts. */
const LEAD = 9;
/** Frames each shot dissolves into the next. */
const XFADE = 7;
/** The clip, where in it to start, and how fast to play it. Times are on the voice's clock. */
type Shot = {
  at: number;
  clip: string;
  from: number;
  rate?: number;
  blur?: boolean;
  /** A photo instead of a clip: the file name is used as it is. */
  still?: boolean;
};

/** Everything that differs between the two clinics' tours. */
type TourPlan = {
  /** Folder in public/ holding the clips. */
  dir: string;
  voice: { voice: string; words: { w: string; t: number; d: number }[] };
  music: string;
  shots: Shot[];
  chapters: { at: number; label: string }[];
  endAt: number;
  /** When the voice has finished and the music may swell. */
  tailAt: number;
  totalSeconds: number;
  address: string;
  note?: string;
  /** Seconds the corner logo is on screen; it is hidden while the real sign fills the shot. */
  logo?: [number, number];
};

const CANDOLIM_SHOTS: Shot[] = [
  { at: 0, clip: "0998", from: 0 }, // Candolim Beach Road, Holiday Beach Resort, clinic front
  { at: 7.65, clip: "0998", from: 8.6, rate: 1.45 }, // the sign, close up
  { at: 11.4, clip: "0998", from: 14.0, rate: 1.2 }, // walking in, waiting area, corridor
  { at: 18.4, clip: "0998", from: 24.0 }, // treatment room
  { at: 19.8, clip: "0965", from: 0.5 },
  { at: 21.0, clip: "0969", from: 1.0 },
  { at: 22.15, clip: "0993", from: 0.3 }, // dental laser
  { at: 25.8, clip: "0998", from: 49.3, rate: 1.3 }, // consultation room
  { at: 30.95, clip: "0999", from: 0, rate: 0.6 }, // team board
  { at: 36.85, clip: "0998", from: 57.0, rate: 1.5 }, // stepping out to the road
  { at: 41.1, clip: "0957", from: 0.2, rate: 0.6, blur: true }, // end card background
];
/** Place labels that change with the tour. */
const CANDOLIM_CHAPTERS: TourPlan["chapters"] = [
  { at: 0, label: "Clinic tour · Candolim" },
  { at: 3.5, label: "Candolim Beach Road" },
  { at: 5.6, label: "Holiday Beach Resort" },
  { at: 7.7, label: "Expressions Dental Clinic" },
  { at: 14.4, label: "Waiting area" },
  { at: 18.4, label: "Treatment rooms" },
  { at: 22.15, label: "Dental laser" },
  { at: 25.8, label: "Consultation room" },
  { at: 30.95, label: "Our team" },
  { at: 36.85, label: "Candolim, Goa" },
];
const CANDOLIM: TourPlan = {
  dir: "tour",
  voice: candolimVoice,
  music: "tour/music.mp3",
  shots: CANDOLIM_SHOTS,
  chapters: CANDOLIM_CHAPTERS,
  endAt: 41.1,
  tailAt: 44.6,
  totalSeconds: 47.6,
  address: "Candolim Beach Road, Goa",
};

/**
 * Mapusa: only shots without patients are used. Treatment, consultation, X-ray and tooth-scan clips
 * from the same shoot are deliberately left out.
 */
const MAPUSA: TourPlan = {
  dir: "mapusa",
  voice: mapusaVoice,
  music: "mapusa/music.mp3",
  shots: [
    { at: 0, clip: "front", from: 0 },
    { at: 2.25, clip: "walkin", from: 0.6, rate: 1 }, // through the door to reception
    { at: 8.65, clip: "reception", from: 0.2, rate: 1.5 },
    { at: 12.3, clip: "steri", from: 0 }, // the "Sterilisation Area" sign
    { at: 13.5, clip: "pouch", from: 0.3 }, // sealing instruments in pouches
    { at: 14.95, clip: "autoclave", from: 0.3 },
    { at: 16.9, clip: "yellow", from: 0 },
    { at: 18.3, clip: "chair", from: 0.5 },
    { at: 19.7, clip: "screen", from: 0 },
    { at: 23.55, clip: "corridor", from: 2.2, rate: 2 }, // up to the "OPG (X-RAY)" door
    { at: 26.1, clip: "opg", from: 0 },
    { at: 29.75, clip: "consult", from: 0.6, rate: 1.25 },
    { at: 34.95, clip: "team.jpg", from: 0, still: true },
    { at: 41.8, clip: "outro", from: 0, rate: 0.8 },
    { at: 45.2, clip: "endbg", from: 0, blur: true },
  ],
  chapters: [
    { at: 0, label: "Clinic tour · Mapusa" },
    { at: 4.6, label: "Duler, Mapusa" },
    { at: 8.65, label: "Reception & waiting area" },
    { at: 12.3, label: "Sterilisation area" },
    { at: 16.9, label: "Treatment rooms" },
    { at: 23.55, label: "OPG X-ray" },
    { at: 29.75, label: "Consultation room" },
    { at: 34.95, label: "Our team" },
    { at: 41.8, label: "Duler, Mapusa" },
  ],
  endAt: 45.2,
  tailAt: 49.9,
  totalSeconds: 52.3,
  address: "Duler, Mapusa, Goa",
  note: "Voice is AI-generated",
  logo: [6.2, 41.6],
};

const frames = (plan: TourPlan) => Math.round(plan.totalSeconds * FPS) + LEAD;
export const TOUR_FRAMES = frames(CANDOLIM);
export const MAPUSA_TOUR_FRAMES = frames(MAPUSA);

const f = (sec: number) => Math.round(sec * FPS) + LEAD;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const ShotView: React.FC<{
  shot: Shot;
  duration: number;
  index: number;
  dir: string;
}> = ({ shot, dir, duration, index }) => {
  const frame = useCurrentFrame();
  const fadeIn =
    index === 0 ? 1 : interpolate(frame, [0, XFADE], [0, 1], clamp);
  const push = interpolate(frame, [0, duration], [1.08, 1.0], clamp);
  const drift =
    (index % 2 === 0 ? 1 : -1) *
    interpolate(frame, [0, duration], [14, 0], clamp);
  return (
    <AbsoluteFill style={{ opacity: fadeIn }}>
      <AbsoluteFill
        style={{ scale: String(push), translate: `${drift}px 0px` }}
      >
        {shot.still ? (
          <Img
            src={staticFile(`${dir}/${shot.clip}`)}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <Video
            src={staticFile(`${dir}/${shot.clip}.mp4`)}
            muted
            trimBefore={Math.round(shot.from * FPS)}
            playbackRate={shot.rate ?? 1}
            objectFit="cover"
            style={{
              width: "100%",
              height: "100%",
              filter: shot.blur
                ? "blur(22px) brightness(0.55) saturate(1.1)"
                : "contrast(1.06) saturate(1.12) brightness(1.03)",
            }}
          />
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Pin: React.FC<{ size?: number; color?: string }> = ({
  size = 30,
  color = "#fff",
}) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill={color} aria-hidden>
    <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
  </svg>
);

/** The small place label that slides to the next name as the tour moves on. */
const Chapter: React.FC<{ plan: TourPlan }> = ({ plan }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = (frame - LEAD) / fps;
  const cur = plan.chapters.reduce(
    (found, c) => (t >= c.at ? c : found),
    plan.chapters[0],
  );
  const local = frame - f(cur.at);
  const inn = spring({
    frame: local,
    fps,
    config: { damping: 200 },
    durationInFrames: 14,
  });
  const gone = interpolate(
    frame,
    [f(plan.endAt) - 6, f(plan.endAt) + 4],
    [1, 0],
    clamp,
  );
  return (
    <div
      style={{
        position: "absolute",
        left: 64,
        top: 1236,
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "12px 26px 12px 18px",
        borderRadius: 40,
        background: THEME,
        color: "#fff",
        fontFamily: FONT,
        fontSize: 34,
        fontWeight: 700,
        letterSpacing: "0.01em",
        boxShadow: "0 14px 34px -14px rgba(0,0,0,0.6)",
        opacity: inn * gone,
        translate: `${(1 - inn) * -30}px 0px`,
      }}
    >
      <Pin size={30} />
      {cur.label}
    </div>
  );
};

const EndCard: React.FC<{ plan: TourPlan }> = ({ plan }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rise = (delay: number): React.CSSProperties => {
    const s = spring({
      frame: frame - delay,
      fps,
      config: { damping: 200 },
      durationInFrames: 22,
    });
    return { opacity: s, translate: `0px ${(1 - s) * 26}px` };
  };
  const pill = (bg: string): React.CSSProperties => ({
    display: "flex",
    alignItems: "center",
    gap: 18,
    padding: "20px 40px",
    borderRadius: 70,
    background: bg,
    color: "#fff",
    fontSize: 50,
    fontWeight: 800,
    boxShadow: "0 22px 48px -22px rgba(0,0,0,0.8)",
  });
  return (
    <AbsoluteFill style={{ fontFamily: FONT, alignItems: "center" }}>
      <div
        style={{
          marginTop: 330,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 34,
        }}
      >
        <div
          style={{
            background: "#ffffff",
            borderRadius: 34,
            padding: "26px 40px",
            boxShadow: "0 30px 70px -30px rgba(0,0,0,0.9)",
            ...rise(2),
          }}
        >
          <Img
            src={staticFile("brand/logo.png")}
            style={{ width: 560, display: "block" }}
          />
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            color: "#fff",
            fontSize: 44,
            fontWeight: 700,
            ...rise(10),
          }}
        >
          <Pin size={42} color={THEME} />
          {plan.address}
        </div>
        <div style={{ height: 30 }} />
        <div
          style={{
            ...pill("linear-gradient(90deg,#833ab4,#e1306c,#f77737)"),
            ...rise(18),
          }}
        >
          <svg
            viewBox="0 0 24 24"
            width={52}
            height={52}
            fill="none"
            stroke="#fff"
            strokeWidth={2}
            aria-hidden
          >
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4.2" />
            <circle cx="17.3" cy="6.7" r="1" fill="#fff" />
          </svg>
          @dentistingoa
        </div>
        <div style={{ ...pill("#1fa855"), ...rise(26) }}>
          <svg viewBox="0 0 32 32" width={52} height={52} aria-hidden>
            <path
              fill="#fff"
              d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3Zm0 23.4c-2.1 0-4.1-.6-5.8-1.6l-.4-.2-3.8 1.2 1.2-3.7-.3-.4c-1.2-1.8-1.8-3.8-1.8-5.9C5.1 10 10 5.2 16 5.2S26.9 10 26.9 15.8 22 26.4 16 26.4Zm6-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.7s1.2 3.1 1.4 3.4c.2.2 2.4 3.6 5.8 5 .8.3 1.4.5 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.1-.3-.2-.6-.4Z"
            />
          </svg>
          +91 96570 61122
        </div>
        <div
          style={{
            color: "rgba(255,255,255,0.9)",
            fontSize: 38,
            fontWeight: 600,
            marginTop: 10,
            ...rise(34),
          }}
        >
          expressionsdentalclinic.com
        </div>
        {plan.note && (
          <div
            style={{
              color: "rgba(255,255,255,0.75)",
              fontSize: 28,
              fontWeight: 600,
              ...rise(40),
            }}
          >
            {plan.note}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

const Tour: React.FC<{ plan: TourPlan }> = ({ plan }) => {
  const frame = useCurrentFrame();
  const total = frames(plan);
  const words = plan.voice.words;
  // Music sits under the voice and swells a little in the gaps and at the end.
  const speaking = (fr: number) => {
    const t = (fr - LEAD) / FPS;
    return words.some((w) => t >= w.t - 0.15 && t <= w.t + w.d + 0.25) ? 1 : 0;
  };
  const musicVolume = (fr: number) => {
    const fades = interpolate(
      fr,
      [0, 12, total - 45, total],
      [0, 1, 1, 0],
      clamp,
    );
    const tail = interpolate(
      fr,
      [f(plan.tailAt), f(plan.tailAt + 0.8)],
      [0, 1],
      clamp,
    );
    const duck = speaking(fr);
    return (duck ? 0.16 : 0.3) * fades + tail * 0.12 * fades;
  };
  const endIn = interpolate(
    frame,
    [f(plan.endAt), f(plan.endAt) + 10],
    [0, 1],
    {
      ...clamp,
      easing: Easing.out(Easing.cubic),
    },
  );
  const [logoOn, logoOff] = plan.logo ?? [-1, total];
  const logoIn = interpolate(
    frame,
    [f(logoOn), f(logoOn) + 10, f(logoOff), f(logoOff) + 10],
    [0, 1, 1, 0],
    clamp,
  );
  return (
    <AbsoluteFill style={{ background: "#07080c" }}>
      {plan.shots.map((shot, i) => {
        const start = i === 0 ? 0 : f(shot.at) - XFADE;
        const end = i + 1 < plan.shots.length ? f(plan.shots[i + 1].at) : total;
        return (
          <Sequence
            key={i}
            from={start}
            durationInFrames={end - start}
            name={`Shot ${shot.clip}`}
          >
            <ShotView
              shot={shot}
              duration={end - start}
              index={i}
              dir={plan.dir}
            />
          </Sequence>
        );
      })}
      {/* Gentle shading so the logo, label and captions always read. */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(7,8,12,0.55) 0%, rgba(7,8,12,0) 16%, rgba(7,8,12,0) 55%, rgba(7,8,12,0.55) 72%, rgba(7,8,12,0.88) 100%)",
          opacity: 1 - endIn,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.35) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 110,
          left: 62,
          padding: "12px 20px",
          borderRadius: 22,
          background: "rgba(10,12,18,0.6)",
          backdropFilter: "blur(14px)",
          border: "1.5px solid rgba(255,255,255,0.14)",
          opacity: logoIn * (1 - endIn),
        }}
      >
        <Img
          src={staticFile("brand/logo.png")}
          style={{ width: 250, display: "block" }}
        />
      </div>
      <Chapter plan={plan} />
      <div style={{ opacity: 1 - endIn }}>
        <Captions
          words={words}
          lead={LEAD}
          theme={THEME}
          size={62}
          box={{ left: 60, width: 960, top: 1340 }}
        />
      </div>
      <Sequence from={f(plan.endAt)} name="End card">
        <EndCard plan={plan} />
      </Sequence>
      <Sequence from={LEAD} name="Voice">
        <Audio src={staticFile(plan.voice.voice)} />
      </Sequence>
      <Audio src={staticFile(plan.music)} volume={musicVolume} />
    </AbsoluteFill>
  );
};

export const ClinicTour: React.FC = () => <Tour plan={CANDOLIM} />;
export const MapusaTour: React.FC = () => <Tour plan={MAPUSA} />;
