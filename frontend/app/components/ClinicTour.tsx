import { CalendarPlus, Navigation, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useSite } from '../lib/site';
import { button, container } from '../lib/ui';
import { Picture, type ImageName } from './Picture';
import { SectionHeading } from './ui/primitives';

interface Tour {
  branch: 'candolim' | 'mapusa';
  name: string;
  seconds: number;
  video: string;
  preview: string;
  poster: ImageName;
  /** Parts of the tour a visitor can jump to; `at` is seconds into the video. */
  stops: Array<{ image: ImageName; title: string; at: number }>;
}

const CANDOLIM: Tour = {
  branch: 'candolim',
  name: 'Candolim',
  seconds: 48,
  video: '/videos/clinic-tour.mp4',
  preview: '/videos/clinic-tour-preview.mp4',
  poster: 'clinic-tour-poster',
  stops: [
    { image: 'tour-stop-1', title: 'Finding us', at: 4 },
    { image: 'tour-stop-2', title: 'Waiting area', at: 13 },
    { image: 'tour-stop-3', title: 'Treatment rooms', at: 18 },
    { image: 'tour-stop-4', title: 'Dental laser', at: 22 },
    { image: 'tour-stop-5', title: 'Consultation room', at: 26 },
  ],
};

const MAPUSA: Tour = {
  branch: 'mapusa',
  name: 'Mapusa',
  seconds: 53,
  video: '/videos/mapusa-tour.mp4',
  preview: '/videos/mapusa-tour-preview.mp4',
  poster: 'mapusa-tour-poster',
  stops: [
    { image: 'mapusa-stop-1', title: 'Reception', at: 9 },
    { image: 'mapusa-stop-2', title: 'Sterilisation area', at: 13 },
    { image: 'mapusa-stop-3', title: 'Treatment rooms', at: 17 },
    { image: 'mapusa-stop-4', title: 'OPG X-ray', at: 26 },
    { image: 'mapusa-stop-5', title: 'Consultation room', at: 30 },
  ],
};

const TOURS = [CANDOLIM, MAPUSA];

/** Video walkthroughs of both clinics; the visitor picks which one to see. */
export function ClinicTour() {
  const [tour, setTour] = useState(CANDOLIM);

  return (
    <section
      id="clinic-tour"
      aria-labelledby="clinic-tour-title"
      className="scroll-mt-20 py-16 md:py-20"
    >
      <div className={container}>
        <div
          role="group"
          aria-label="Choose a clinic to tour"
          className="mb-8 inline-flex gap-1 rounded-xl bg-neutral-100 p-1"
        >
          {TOURS.map((option) => (
            <button
              key={option.branch}
              type="button"
              aria-pressed={option.branch === tour.branch}
              onClick={() => setTour(option)}
              className={`min-h-11 cursor-pointer rounded-lg px-6 font-semibold transition-colors ${
                option.branch === tour.branch
                  ? 'bg-primary-600 text-white'
                  : 'text-neutral-800 hover:bg-white'
              }`}
            >
              {option.name}
            </button>
          ))}
        </div>
        <TourPlayer key={tour.branch} tour={tour} />
      </div>
    </section>
  );
}

/**
 * One clinic's tour. A 5-second silent preview plays once when it scrolls into view (unless reduced
 * motion is on); the full video loads only when asked for.
 */
function TourPlayer({ tour }: { tour: Tour }) {
  const video = useRef<HTMLVideoElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const branch = useSite().branches.find(({ id }) => id === tour.branch);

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
    <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto] lg:gap-24">
      <div data-reveal className="min-w-0">
        <SectionHeading
          id="clinic-tour-title"
          title={`Step inside our ${tour.name} clinic`}
          intro={`See exactly where you’re going before your first visit. Play the whole ${tour.seconds}-second tour, or jump straight to a room.`}
        />
        <ul className="mt-7 divide-y divide-neutral-200 border-y border-neutral-200">
          {tour.stops.map((stop) => (
            <li key={stop.image}>
              <button
                type="button"
                onClick={() => play(stop.at)}
                aria-label={`Play the tour from: ${stop.title}`}
                className="group flex w-full cursor-pointer items-center gap-4 py-2.5 text-left font-semibold hover:text-primary-700"
              >
                <Picture
                  name={stop.image}
                  alt=""
                  sizes="88px"
                  className="block h-14 w-22 shrink-0 overflow-hidden rounded-lg bg-neutral-100"
                  imgClassName="size-full object-cover"
                />
                <span className="flex-1">{stop.title}</span>
                <Play
                  size={16}
                  fill="currentColor"
                  aria-hidden="true"
                  className="mr-1 shrink-0 text-primary-600"
                />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link to="/book" prefetch="intent" viewTransition className={button.primary}>
            <CalendarPlus size={18} />
            Book a visit
          </Link>
          {branch && (
            <a
              href={branch.directionsHref}
              target="_blank"
              rel="noopener noreferrer"
              className={button.secondary}
            >
              <Navigation size={18} />
              Directions
            </a>
          )}
        </div>
      </div>

      <div
        data-reveal
        className="relative mx-auto aspect-[9/16] w-full max-w-[19rem] overflow-hidden rounded-2xl bg-neutral-950 text-white lg:w-[20rem] lg:max-w-none"
      >
        <video
          ref={video}
          src={tour.video}
          controls
          playsInline
          preload="none"
          onPlay={() => setStarted(true)}
          aria-label={`Walkthrough of Expressions Dental Clinic, ${tour.name}, with on-screen captions`}
          className="size-full object-cover"
        />
        {!started && (
          <button
            type="button"
            onClick={() => play()}
            aria-label={`Play the ${tour.name} clinic tour video`}
            className="group absolute inset-0 cursor-pointer"
          >
            <Picture
              name={tour.poster}
              alt=""
              sizes="352px"
              className="block size-full"
              imgClassName="size-full object-cover transition duration-700 group-hover:scale-105"
            />
            <video
              ref={preview}
              src={tour.preview}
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
            <span className="absolute top-1/2 left-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-primary-600 shadow-lg transition duration-300 group-hover:scale-110">
              <Play size={26} fill="currentColor" className="translate-x-0.5" />
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
