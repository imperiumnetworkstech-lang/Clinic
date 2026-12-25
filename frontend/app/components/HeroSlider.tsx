import { ArrowRight, MapPin, Pause, Play, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { WhatsAppIcon } from './icons';
import { Picture } from './Picture';
import { googleRating } from '../lib/clinic';
import { useSite, type HomeEdits, type SitePhoto } from '../lib/site';
import { button, container } from '../lib/ui';

const GENERAL_ENQUIRY = 'Hello Expressions Dental Clinic, I would like to book an appointment.';

interface Slide {
  id: string;
  image: SitePhoto;
  phoneImage?: SitePhoto;
  /** An uploaded wide photo: phones show it above the text instead of behind it. */
  wide?: boolean;
  /** Upright clip, shown at the top on phones and on the right on desktops; `image` is its poster. */
  video?: string;
  alt: string;
  caption: string;
  /** The caption is a recurring theme of the clinic's Google reviews, not a new claim. */
  fromReviews: boolean;
  focus: string;
  /** How long the slide stays up; the progress bar's CSS animation is the single clock. */
  ms: number;
}

const slidesFor = (home: HomeEdits): Slide[] => [
  {
    id: 'cover',
    image: home.coverPhoto,
    wide: typeof home.coverPhonePhoto !== 'string',
    phoneImage: home.coverPhonePhoto,
    alt: home.coverAlt,
    caption: home.coverCaption,
    fromReviews: false,
    focus: `${typeof home.coverPhonePhoto === 'string' ? 'object-top' : 'object-[70%_30%]'} lg:object-[75%_45%]`,
    ms: 5000,
  },
  home.secondPhoto
    ? {
        id: 'second',
        image: home.secondPhoto,
        wide: true,
        alt: home.secondCaption,
        caption: home.secondCaption,
        fromReviews: false,
        focus: 'object-[70%_30%] lg:object-[75%_45%]',
        ms: 5000,
      }
    : {
        id: 'consultation',
        image: 'hero-consultation',
        video: '/videos/hero-consultation.mp4',
        alt: 'A dentist explaining an X-ray on a large screen to two patients',
        caption: 'Options explained clearly',
        fromReviews: true,
        focus: 'object-[50%_70%] sm:object-[50%_22%]',
        ms: 6500,
      },
];

/** Plays from the start each time its slide comes up, and stops with the slideshow. */
function SlideVideo({
  slide,
  src,
  active,
  running,
  onEnded,
}: {
  slide: Slide;
  src: string;
  active: boolean;
  running: boolean;
  onEnded: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (active && video.current) video.current.currentTime = 0;
  }, [active]);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (active && running) element.play().catch(() => undefined);
    else element.pause();
  }, [active, running]);

  return (
    <div className="absolute inset-x-0 top-0 h-[26rem] [mask-image:linear-gradient(to_top,transparent,black_45%)] md:h-[36rem] lg:left-auto lg:h-full lg:w-[58%] lg:[mask-image:linear-gradient(to_right,transparent,black_35%)]">
      <Picture
        name={slide.image}
        alt={slide.alt}
        sizes="(min-width: 1024px) 58vw, 100vw"
        className="block size-full"
        imgClassName={`size-full object-cover ${slide.focus}`}
      />
      <video
        ref={video}
        src={src}
        muted
        playsInline
        preload="auto"
        tabIndex={-1}
        aria-hidden="true"
        onPlaying={() => setStarted(true)}
        onEnded={onEnded}
        className={`absolute inset-0 size-full object-cover ${slide.focus} ${started ? '' : 'opacity-0'}`}
      />
    </div>
  );
}

export function HeroSlider() {
  const { home, whatsappLink } = useSite();
  const slides = slidesFor(home);
  const [active, setActive] = useState(0);
  // Nothing moves until the client has checked the visitor's motion preference.
  const [canAutoplay, setCanAutoplay] = useState(false);
  const [paused, setPaused] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setCanAutoplay(!query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  const running = canAutoplay && !paused;
  // Ignored unless that slide is still showing, so the bar and the video never both move it on.
  const advanceFrom = (slide: number) =>
    setActive((index) => (index === slide ? (index + 1) % slides.length : index));
  const current = slides[active];

  return (
    <section
      id="top"
      aria-labelledby="hero-title"
      aria-roledescription="carousel"
      className="relative isolate overflow-hidden bg-neutral-950 text-white"
    >
      {slides.map((slide, index) =>
        // The first photo is the LCP image; the video loads after hydration so it never competes.
        index === 0 || mounted ? (
          <div
            key={slide.id}
            aria-hidden={index !== active}
            className={`absolute inset-0 -z-20 transition-opacity duration-[900ms] ease-[var(--ease-out-soft)] ${
              index === active ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {slide.video ? (
              <SlideVideo
                slide={slide}
                src={slide.video}
                active={index === active}
                running={running}
                onEnded={() => advanceFrom(index)}
              />
            ) : (
              <Picture
                name={slide.image}
                phoneName={slide.phoneImage}
                alt={slide.alt}
                sizes="100vw"
                priority={index === 0}
                className={
                  slide.wide
                    ? 'block h-[26rem] w-full overflow-hidden [mask-image:linear-gradient(to_top,transparent,black_45%)] md:h-[36rem] lg:h-full lg:[mask-image:none]'
                    : 'block size-full'
                }
                imgClassName={`hero-photo size-full object-cover ${slide.focus} ${
                  mounted && index === active ? 'is-active' : ''
                }`}
              />
            )}
          </div>
        ) : null,
      )}

      {/* Legibility: dark only where the text sits, so the faces keep their natural brightness. */}
      <div aria-hidden="true" className="hero-shade absolute inset-0 -z-10" />
      <div
        aria-hidden="true"
        className="hero-glow absolute -top-40 -left-40 -z-10 hidden size-[34rem] rounded-full bg-primary-600/15 blur-3xl lg:block"
      />

      <div
        className={`${container} relative flex min-h-[40rem] flex-col justify-end pt-64 pb-6 md:pt-[28rem] sm:min-h-[42rem] lg:min-h-[48rem] lg:justify-center lg:pt-16 lg:pb-32`}
      >
        <div className="max-w-2xl lg:max-w-[36rem]">
          <p
            className="hero-rise inline-flex items-center gap-2 rounded-lg bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white ring-1 ring-white/20 backdrop-blur-md"
            style={{ animationDelay: '0ms' }}
          >
            <MapPin size={15} />
            Duler, Mapusa · Candolim, Goa
          </p>
          <h1
            id="hero-title"
            className="hero-rise-still mt-6 text-[clamp(2.4rem,1.6rem+3.6vw,4.5rem)] lg:max-xl:max-w-[26rem] lg:max-xl:text-[3.2rem] leading-[1.04] font-extrabold tracking-[-0.035em]"
          >
            {home.heading}{' '}
            <span className="hero-shimmer bg-gradient-to-r from-primary-300 via-primary-200 to-primary-300 bg-[length:200%_auto] bg-clip-text text-transparent">
              {home.headingAccent}
            </span>
          </h1>
          <p
            className="hero-rise mt-6 max-w-xl lg:max-w-[21rem] xl:max-w-[30rem] text-[clamp(1.075rem,1rem+0.35vw,1.25rem)] leading-relaxed text-white/85"
            style={{ animationDelay: '120ms' }}
          >
            {home.intro}
          </p>

          <div
            className="hero-rise mt-9 flex flex-col gap-3 sm:flex-row"
            style={{ animationDelay: '220ms' }}
          >
            <Link to="/book" prefetch="intent" viewTransition className={button.primary}>
              Book an appointment
              <ArrowRight size={18} />
            </Link>
            <a
              href={whatsappLink(GENERAL_ENQUIRY)}
              target="_blank"
              rel="noopener noreferrer"
              className={`${button.onBrandGhost} backdrop-blur-md`}
            >
              <WhatsAppIcon size={20} />
              WhatsApp us
            </a>
          </div>

          <dl
            className="hero-rise mt-10 grid max-w-lg grid-cols-[repeat(3,auto)] justify-between gap-3 border-t sm:grid-cols-3 sm:justify-normal sm:gap-4 border-white/20 pt-7"
            style={{ animationDelay: '320ms' }}
          >
            <div>
              <dt className="text-sm text-white/70">Google rating</dt>
              <dd className="mt-1 flex items-center gap-1.5 font-display text-2xl font-bold">
                {googleRating.rating}
                <Star size={18} className="text-amber-400" fill="currentColor" strokeWidth={0} />
              </dd>
            </div>
            <div>
              <dt className="text-sm text-white/70">Treated cases</dt>
              <dd className="mt-1 font-display text-xl font-bold whitespace-nowrap sm:text-2xl">
                {home.treatedCases}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-white/70">Branches</dt>
              <dd className="mt-1 text-sm font-semibold whitespace-nowrap leading-snug sm:text-lg">
                Mapusa, Goa
                <br />
                Candolim, Goa
              </dd>
            </div>
          </dl>
        </div>

        {/* Slide controls: caption, one progress bar per slide, and a pause button (WCAG 2.2.2). */}
        <div className="mt-10 flex items-center gap-4 lg:absolute lg:inset-x-10 2xl:inset-x-14 lg:bottom-8 lg:mt-0">
          <div className="min-w-0 flex-1">
            <p className="flex items-baseline gap-3 text-sm" aria-live="polite">
              <span className="font-display font-bold tabular-nums text-white/60">
                {String(active + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
              </span>
              <span key={active} className="hero-caption truncate font-semibold">
                {current?.caption}
                {current?.fromReviews && (
                  <span className="font-normal text-white/60"> · from our Google reviews</span>
                )}
              </span>
            </p>
            <div className="mt-3 flex gap-2">
              {slides.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActive(index)}
                  aria-label={`Show slide ${index + 1}: ${slide.caption}`}
                  aria-current={index === active}
                  className="group relative -my-5 flex h-11 flex-1 items-center"
                >
                  <span className="relative block h-1 w-full overflow-hidden rounded-full bg-white/25 transition-colors group-hover:bg-white/40">
                    <span
                      key={index === active ? `run-${active}` : 'idle'}
                      className={`absolute inset-y-0 left-0 rounded-full bg-white ${
                        index < active ? 'w-full' : index === active ? '' : 'w-0'
                      } ${index === active && canAutoplay ? 'hero-progress' : ''} ${
                        index === active && !canAutoplay ? 'w-full' : ''
                      }`}
                      style={
                        index === active && canAutoplay
                          ? {
                              animationDuration: `${slide.ms}ms`,
                              animationPlayState: running ? 'running' : 'paused',
                            }
                          : undefined
                      }
                      onAnimationEnd={() => advanceFrom(index)}
                    />
                  </span>
                </button>
              ))}
            </div>
          </div>
          {canAutoplay ? (
            <button
              type="button"
              onClick={() => setPaused((value) => !value)}
              aria-label={paused ? 'Play the slideshow' : 'Pause the slideshow'}
              className="grid size-11 shrink-0 place-items-center rounded-lg bg-white/10 ring-1 ring-white/25 backdrop-blur-md transition-colors hover:bg-white/20"
            >
              {paused ? <Play size={18} fill="currentColor" /> : <Pause size={18} />}
            </button>
          ) : null}
        </div>

        <a
          href={googleRating.href}
          target="_blank"
          rel="noopener noreferrer"
          className="hero-float absolute right-10 2xl:right-14 bottom-32 hidden items-center gap-3 rounded-2xl bg-white/95 px-4 py-3 text-neutral-900 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.6)] ring-1 ring-white/40 backdrop-blur xl:flex"
        >
          <span className="grid size-11 place-items-center rounded-xl bg-primary-50 font-display text-lg font-bold text-primary-700">
            {googleRating.rating}
          </span>
          <span>
            <span className="flex text-amber-400" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <Star key={i} size={16} fill="currentColor" strokeWidth={0} />
              ))}
            </span>
            <span className="mt-0.5 block text-sm font-medium text-neutral-700">
              {googleRating.count} Google reviews
            </span>
          </span>
        </a>
      </div>
    </section>
  );
}
