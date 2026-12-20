import { Check, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { container } from '../lib/ui';
import { Picture } from './Picture';
import { SectionHeading } from './ui/primitives';

/** needs-doctor-review */
const POINTS = [
  'Shows all your teeth, both jaws and the roots in one picture',
  'Helps us see wisdom teeth and problems hidden below the gums',
  'Helps us plan treatment such as implants, braces and extractions',
];

/** The clinic's OPG machine: a silent looping clip that starts in view unless motion is reduced. */
export function OpgFeature() {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  // Once the visitor pauses or plays it themselves, scrolling no longer starts it.
  const chosen = useRef(false);

  useEffect(() => {
    const element = video.current;
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) element.pause();
        else if (!chosen.current) element.play().catch(() => undefined);
      },
      { threshold: 0.4 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    const element = video.current;
    if (!element) return;
    chosen.current = true;
    if (element.paused) element.play().catch(() => undefined);
    else element.pause();
  };

  return (
    <section id="opg" aria-labelledby="opg-title" className="scroll-mt-20 py-20 md:py-28">
      <div className={`${container} grid items-center gap-12 lg:grid-cols-2 lg:gap-20`}>
        <div
          data-reveal="zoom"
          className="relative mx-auto aspect-[4/5] w-full max-w-md overflow-hidden rounded-[2rem] bg-neutral-200 shadow-[0_40px_80px_-36px_rgb(31_36_43/0.6)]"
        >
          <video
            ref={video}
            src="/videos/opg.mp4"
            muted
            loop
            playsInline
            preload="none"
            tabIndex={-1}
            aria-label="The OPG dental X-ray machine at Expressions Dental Clinic"
            onPlaying={() => {
              setPlaying(true);
              setStarted(true);
            }}
            onPause={() => setPlaying(false)}
            className="absolute inset-0 size-full object-cover"
          />
          <Picture
            name="opg-poster"
            alt=""
            sizes="(min-width: 640px) 448px, 92vw"
            className={`absolute inset-0 transition-opacity duration-300 ${started ? 'opacity-0' : ''}`}
            imgClassName="size-full object-cover"
          />
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? 'Pause the OPG machine video' : 'Play the OPG machine video'}
            className="absolute right-4 bottom-4 grid size-12 cursor-pointer place-items-center rounded-full bg-white text-primary-600 shadow-lg transition hover:scale-110"
          >
            {playing ? (
              <Pause size={20} fill="currentColor" />
            ) : (
              <Play size={20} fill="currentColor" className="translate-x-px" />
            )}
          </button>
        </div>
        <div data-reveal="right">
          <SectionHeading
            id="opg-title"
            kicker="Our equipment"
            title="One X-ray of your whole smile"
            intro="Our OPG (orthopantomogram) machine takes one wide picture of your whole mouth. You stay still for a short time while it moves around your head."
          />
          <ul className="mt-8 space-y-4">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3 text-lg">
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-600">
                  <Check size={16} aria-hidden="true" />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
