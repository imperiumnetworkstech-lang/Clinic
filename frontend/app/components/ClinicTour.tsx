import { CalendarPlus, Navigation, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { branches } from '../lib/clinic';
import { button, container } from '../lib/ui';
import { Picture, type ImageName } from './Picture';

/** Parts of the tour a visitor can jump to; `at` is seconds into the video. */
const STOPS: Array<{ image: ImageName; title: string; at: number }> = [
  { image: 'tour-stop-1', title: 'Finding us', at: 4 },
  { image: 'tour-stop-2', title: 'Waiting area', at: 13 },
  { image: 'tour-stop-3', title: 'Treatment rooms', at: 18 },
  { image: 'tour-stop-4', title: 'Dental laser', at: 22 },
  { image: 'tour-stop-5', title: 'Consultation room', at: 26 },
];

/**
 * Video walkthrough of the Candolim clinic. A 5-second silent preview plays once when the section
 * scrolls into view (unless reduced motion is on); the full video loads only when asked for.
 */
export function ClinicTour() {
  const video = useRef<HTMLVideoElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const candolim = branches.find((branch) => branch.id === 'candolim');

  useEffect(() => {
    const element = preview.current;
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        element.play().catch(() => undefined);
      },
      { threshold: 0.5 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const play = (at?: number) => {
    const element = video.current;
    if (!element) return;
    setStarted(true);
    preview.current?.pause();
    if (at !== undefined) element.currentTime = at;
    element.focus({ preventScroll: true });
    element.scrollIntoView({ block: 'nearest' });
    // If the browser refuses to start, the video's own controls are there to press.
    element.play().catch(() => undefined);
  };

  return (
    <section
      id="clinic-tour"
      aria-labelledby="clinic-tour-title"
      className="relative scroll-mt-20 overflow-hidden bg-gradient-to-br from-primary-700 via-primary-600 to-primary-800 py-20 text-white md:py-28"
    >
      <Picture
        name="clinic-tour-poster"
        alt=""
        sizes="100vw"
        className="absolute inset-0 opacity-25 mix-blend-luminosity"
        imgClassName="size-full scale-125 object-cover blur-2xl"
      />
      <div
        className={`${container} relative grid items-center gap-12 lg:grid-cols-[1fr_auto] lg:gap-20`}
      >
        <div data-reveal="left" className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm font-bold ring-1 ring-white/25">
            <Play size={14} fill="currentColor" aria-hidden="true" />
            48-second clinic tour
          </p>
          <h2
            id="clinic-tour-title"
            className="mt-5 max-w-xl text-[clamp(2.25rem,1.5rem+2.8vw,4rem)] leading-[1.05] font-extrabold tracking-tight"
          >
            Step inside our Candolim clinic
          </h2>
          <p className="mt-5 max-w-xl text-lg text-primary-50">
            See exactly where you’re going before your first visit. Play the whole tour, or jump
            straight to a room.
          </p>
          <ul className="-mx-4 mt-8 flex snap-x scroll-px-4 gap-3 overflow-x-auto [scrollbar-width:none] px-4 py-1 sm:mx-0 sm:grid sm:grid-cols-6 sm:overflow-visible sm:px-0">
            {STOPS.map((stop, index) => (
              <li
                key={stop.image}
                className={`w-40 shrink-0 snap-start sm:w-auto ${index < 2 ? 'sm:col-span-3' : 'sm:col-span-2'}`}
              >
                <button
                  type="button"
                  onClick={() => play(stop.at)}
                  aria-label={`Play the tour from: ${stop.title}`}
                  className={`group relative block w-full cursor-pointer overflow-hidden rounded-2xl text-left ring-2 ring-white/20 transition duration-300 hover:-translate-y-1 hover:ring-white aspect-[4/3] ${index < 2 ? 'sm:aspect-[2/1]' : 'sm:aspect-[3/2]'}`}
                >
                  <Picture
                    name={stop.image}
                    alt=""
                    sizes="(min-width: 640px) 240px, 46vw"
                    className="block size-full"
                    imgClassName="size-full object-cover transition duration-700 group-hover:scale-110"
                  />
                  <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-neutral-950/90 to-transparent px-3 pt-8 pb-2.5 text-sm font-bold">
                    <Play size={12} fill="currentColor" aria-hidden="true" className="shrink-0" />
                    {stop.title}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link to="/book" prefetch="intent" viewTransition className={button.onBrand}>
              <CalendarPlus size={18} />
              Book a visit
            </Link>
            {candolim && (
              <a
                href={candolim.directionsHref}
                target="_blank"
                rel="noopener noreferrer"
                className={button.onBrandGhost}
              >
                <Navigation size={18} />
                Directions
              </a>
            )}
          </div>
        </div>

        <div
          data-reveal="zoom"
          className="relative mx-auto aspect-[9/16] w-full max-w-[22rem] overflow-hidden rounded-[2.25rem] bg-neutral-950 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.7)] ring-8 ring-white/20 lg:w-[22rem] lg:rotate-2 lg:transition-transform lg:duration-500 lg:hover:rotate-0"
        >
          <video
            ref={video}
            src="/videos/clinic-tour.mp4"
            controls
            playsInline
            preload="none"
            onPlay={() => setStarted(true)}
            aria-label="Walkthrough of Expressions Dental Clinic, Candolim, with on-screen captions"
            className="size-full object-cover"
          />
          {!started && (
            <button
              type="button"
              onClick={() => play()}
              aria-label="Play the clinic tour video"
              className="group absolute inset-0 cursor-pointer"
            >
              <Picture
                name="clinic-tour-poster"
                alt=""
                sizes="352px"
                className="block size-full"
                imgClassName="size-full object-cover transition duration-700 group-hover:scale-105"
              />
              <video
                ref={preview}
                src="/videos/clinic-tour-preview.mp4"
                muted
                playsInline
                preload="none"
                tabIndex={-1}
                aria-hidden="true"
                onPlaying={() => setPreviewing(true)}
                onEnded={() => setPreviewing(false)}
                className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ${
                  previewing ? '' : 'opacity-0'
                }`}
              />
              <span className="absolute top-1/2 left-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-primary-600 shadow-2xl ring-8 ring-white/30 transition duration-300 group-hover:scale-110">
                <Play size={32} fill="currentColor" className="translate-x-0.5" />
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
