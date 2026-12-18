import { Composition } from "remotion";
import { ClinicTour, TOUR_FRAMES } from "./ClinicTour";
import { Reel } from "./Reel";
import { FPS, HEIGHT, WIDTH, layout, reels } from "./timeline";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {reels.map((reel) => (
        <Composition
          key={reel.id}
          id={reel.id}
          component={Reel}
          durationInFrames={layout(reel).total}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
          defaultProps={{ reelId: reel.id }}
        />
      ))}
      <Composition
        id="clinic-tour"
        component={ClinicTour}
        durationInFrames={TOUR_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
    </>
  );
};
