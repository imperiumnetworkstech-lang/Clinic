import { Pause, Play, VolumeX } from 'lucide-react';
import { useRef, useState, type PointerEvent } from 'react';
import { revealDelay } from '../lib/reveal';
import { container } from '../lib/ui';
import { Picture, type ImageName } from './Picture';
import { SectionHeading } from './ui/primitives';

/** Silent clips made by scripts/mask-work-videos.mjs, with patients' eyes permanently blurred. */
const CLIPS: ImageName[] = ['work-01', 'work-04', 'work-03', 'work-06', 'work-05', 'work-02'];

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Clip({ name, label, split }: { name: ImageName; label: string; split: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);

  // A refused start simply leaves the still picture and the play button in place.
  const play = () => void video.current?.play().catch(() => undefined);
  const pause = () => video.current?.pause();
  const onHover = (action: () => void) => (event: PointerEvent) => {
    if (event.pointerType === 'mouse') action();
  };

  return (
    <button
      type="button"
      onClick={() => (video.current?.paused === false ? pause() : play())}
      onPointerEnter={onHover(() => !prefersStill() && play())}
      onPointerLeave={onHover(pause)}
      aria-label={`${playing ? 'Pause' : 'Play'} ${label}`}
      className="group relative block size-full cursor-pointer overflow-hidden rounded-3xl bg-neutral-900 shadow-[0_24px_48px_-28px_rgb(31_36_43/0.55)] ring-1 ring-neutral-200/70 transition duration-300 hover:-translate-y-1 hover:shadow-[0_32px_56px_-24px_rgb(209_0_122/0.45)]"
    >
      <video
        ref={video}
        src={`/videos/work/${name}.mp4`}
        muted
        loop
        playsInline
        preload="none"
        tabIndex={-1}
        aria-hidden="true"
        onPlaying={() => {
          setPlaying(true);
          setStarted(true);
        }}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 size-full object-cover"
      />
      <Picture
        name={name}
        alt=""
        sizes="(min-width: 1024px) 400px, (min-width: 640px) 46vw, 92vw"
        className={`absolute inset-0 transition-opacity duration-300 ${started ? 'opacity-0' : ''}`}
        imgClassName="size-full object-cover"
      />
      {split && (
        <>
          <span className="absolute top-3 left-3 rounded-full bg-neutral-900/80 px-3 py-1 text-xs font-bold text-white">
            Before
          </span>
          <span className="absolute top-3 right-3 rounded-full bg-primary-600 px-3 py-1 text-xs font-bold text-white">
            After
          </span>
        </>
      )}
      <span
        className={`absolute right-3 bottom-3 grid size-12 place-items-center rounded-full bg-white text-primary-600 shadow-lg transition duration-300 group-hover:scale-110 ${
          playing ? 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100' : ''
        }`}
      >
        {playing ? (
          <Pause size={20} fill="currentColor" />
        ) : (
          <Play size={20} fill="currentColor" className="translate-x-px" />
        )}
      </span>
    </button>
  );
}

/** Short silent videos of finished treatments: one tall close-up beside six before/after clips. */
export function WorkVideos({ className = '' }: { className?: string }) {
  return (
    <section
      id="work-videos"
      aria-labelledby="work-videos-title"
      className={`scroll-mt-20 py-20 md:py-28 ${className}`}
    >
      <div className={container}>
        <div data-reveal>
          <SectionHeading
            id="work-videos-title"
            kicker="Our work on video"
            title="See the change in motion"
            intro="Short clips of our patients before and after treatment. Tap any one to play it."
          />
        </div>
        <ul className="mt-12 grid grid-cols-1 gap-4 sm:auto-rows-fr sm:grid-cols-2 sm:gap-5 lg:grid-cols-[1.15fr_1fr_1fr_1fr]">
          <li data-reveal="zoom" className="aspect-[3/4] sm:row-span-2 sm:aspect-auto">
            <Clip
              name="work-close-up"
              label="close-up video of teeth before and after"
              split={false}
            />
          </li>
          {CLIPS.map((name, index) => (
            <li key={name} data-reveal style={revealDelay(index % 3)} className="aspect-[4/3]">
              <Clip name={name} label={`before and after video ${index + 1}`} split />
            </li>
          ))}
        </ul>
        <p className="mt-6 flex items-center gap-2 text-sm text-muted">
          <VolumeX size={16} aria-hidden="true" className="shrink-0" />
          No sound, and patients’ eyes are always hidden. Results vary from person to person.
        </p>
      </div>
    </section>
  );
}
