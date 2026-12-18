import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FONT } from "./fonts";
import type { EndCardData, Voice } from "./timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Pin: React.FC<{ color: string }> = ({ color }) => (
  <svg viewBox="0 0 24 24" width={44} height={44} fill={color} aria-hidden>
    <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
  </svg>
);

const WhatsApp: React.FC = () => (
  <svg viewBox="0 0 32 32" width={64} height={64} aria-hidden>
    <path
      fill="#fff"
      d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3Zm0 23.4c-2.1 0-4.1-.6-5.8-1.6l-.4-.2-3.8 1.2 1.2-3.7-.3-.4c-1.2-1.8-1.8-3.8-1.8-5.9C5.1 10 10 5.2 16 5.2S26.9 10 26.9 15.8 22 26.4 16 26.4Zm6-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.7s1.2 3.1 1.4 3.4c.2.2 2.4 3.6 5.8 5 .8.3 1.4.5 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.1-.3-.2-.6-.4Z"
    />
  </svg>
);

/** Brand outro: the logo lands, then both clinics, the website and the WhatsApp number follow. */
export const EndCard: React.FC<{
  card: EndCardData;
  voice: Voice;
  theme: string;
  lead: number;
}> = ({ card, voice, theme, lead }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({
    frame: frame - 4,
    fps,
    config: { damping: 200 },
    durationInFrames: 26,
  });
  const line = (delay: number) =>
    spring({
      frame: frame - delay,
      fps,
      config: { damping: 200 },
      durationInFrames: 22,
    });
  const rise = (delay: number): React.CSSProperties => ({
    opacity: line(delay),
    translate: `0px ${interpolate(line(delay), [0, 1], [24, 0])}px`,
  });
  const sweep = interpolate(frame, [0, 34], [0, 1], clamp);
  return (
    <AbsoluteFill
      style={{ background: "#ffffff", fontFamily: FONT, alignItems: "center" }}
    >
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 28%, ${theme}26 0%, rgba(255,255,255,0) 60%)`,
          opacity: sweep,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 14,
          background: theme,
          scale: `${sweep} 1`,
          transformOrigin: "left center",
        }}
      />
      <div
        style={{
          marginTop: 420,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <Img
          src={staticFile("brand/logo.png")}
          style={{
            width: 620,
            scale: String(interpolate(logo, [0, 1], [0.92, 1])),
            opacity: interpolate(logo, [0, 0.5], [0, 1], clamp),
          }}
        />

        {/* Two clinics, clearly split. */}
        <div
          style={{
            marginTop: 90,
            display: "flex",
            alignItems: "stretch",
            ...rise(16),
          }}
        >
          {card.clinics.map((clinic, i) => (
            <div
              key={clinic}
              style={{ display: "flex", alignItems: "stretch" }}
            >
              {i > 0 && (
                <div
                  style={{
                    width: 4,
                    borderRadius: 2,
                    background: theme,
                    margin: "4px 44px",
                  }}
                />
              )}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Pin color={theme} />
                <div
                  style={{
                    fontSize: 50,
                    fontWeight: 800,
                    color: "#1f2430",
                    lineHeight: 1.1,
                  }}
                >
                  {clinic}
                </div>
                <div
                  style={{
                    fontSize: 30,
                    fontWeight: 600,
                    color: "#6b7280",
                    letterSpacing: "0.06em",
                  }}
                >
                  {card.region.toUpperCase()}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: 80,
            fontSize: 44,
            fontWeight: 800,
            color: "#ffffff",
            background: theme,
            borderRadius: 60,
            padding: "18px 44px",
            opacity: line(24),
            scale: String(interpolate(line(24), [0, 1], [0.95, 1])),
          }}
        >
          {card.website}
        </div>
      </div>

      {/* WhatsApp number, large, at the foot of the card. */}
      <div
        style={{
          position: "absolute",
          bottom: 400,
          display: "flex",
          alignItems: "center",
          gap: 22,
          background: "#1fa855",
          color: "#fff",
          borderRadius: 80,
          padding: "22px 52px 22px 34px",
          boxShadow: "0 24px 50px -24px rgba(31,168,85,0.9)",
          ...rise(32),
        }}
      >
        <WhatsApp />
        <div
          style={{ display: "flex", flexDirection: "column", lineHeight: 1.05 }}
        >
          <div
            style={{
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: "0.08em",
              opacity: 0.9,
            }}
          >
            WHATSAPP
          </div>
          <div
            style={{
              fontSize: 66,
              fontWeight: 800,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {card.phone}
          </div>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 300,
          maxWidth: 860,
          textAlign: "center",
          fontSize: 28,
          color: "#6b7280",
          opacity: line(40),
        }}
      >
        {card.disclaimer}
      </div>

      <Sequence from={lead} name="Voice">
        <Audio src={staticFile(voice.src)} />
      </Sequence>
    </AbsoluteFill>
  );
};
