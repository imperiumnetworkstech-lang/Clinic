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
    phoneImage: home.coverPhonePhoto,
    alt: home.coverAlt,
    caption: home.coverCaption,
    fromReviews: false,
    focus: 'object-top lg:object-[75%_45%]',
    ms: 5000,
  },
  {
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
      className="relative isolate overflow-hidden bg-surface text-neutral-950"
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
                className="block size-full"
                imgClassName={`hero-photo size-full object-cover ${slide.focus} ${
                  mounted && index === active ? 'is-active' : ''
                }`}
              />
            )}
          </div>
        ) : null,
      )}

      {/* Legibility: brightened only where the text sits, so the faces keep their natural brightness. */}
      <div aria-hidden="true" className="hero-shade absolute inset-0 -z-10" />

      <div
        className={`${container} relative flex min-h-[40rem] flex-col justify-end pt-60 pb-24 sm:min-h-[42rem] md:pt-[27rem] md:pb-36 lg:min-h-[clamp(40rem,calc(100svh-9.5rem),47rem)] lg:justify-center lg:pt-10`}
      >
        <div className="max-w-2xl lg:max-w-[36rem]">
          <p
            className="hero-rise inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-neutral-800 shadow-sm ring-1 ring-primary-100"
            style={{ animationDelay: '0ms' }}
          >
            <MapPin size={15} className="text-primary-600" />
            Duler, Mapusa · Candolim, Goa
          </p>
          <h1
            id="hero-title"
            className="hero-rise-still mt-6 text-[clamp(2.4rem,1.6rem+3.6vw,4.5rem)] lg:max-xl:max-w-[26rem] lg:max-xl:text-[3.2rem] leading-[1.04] font-extrabold tracking-[-0.035em]"
          >
            {home.heading}{' '}
            <span className="hero-shimmer bg-gradient-to-r from-primary-600 via-primary-500 to-primary-600 bg-[length:200%_auto] bg-clip-text text-transparent">
              {home.headingAccent}
            </span>
          </h1>
          <p
            className="hero-rise mt-6 max-w-xl lg:max-w-[21rem] xl:max-w-[30rem] text-[clamp(1.075rem,1rem+0.35vw,1.25rem)] leading-relaxed text-neutral-800"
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
              className={button.secondary}
            >
              <WhatsAppIcon size={20} className="text-[#128C4A]" />
              WhatsApp us
            </a>
          </div>

          <dl
            className="hero-rise mt-8 grid max-w-lg lg:max-xl:max-w-[25rem] grid-cols-[repeat(3,auto)] justify-between gap-3 border-t sm:grid-cols-3 sm:justify-normal sm:gap-4 border-secondary-200 pt-6"
            style={{ animationDelay: '320ms' }}
          >
            <div>
              <dt className="text-sm text-muted">Google rating</dt>
              <dd className="mt-1">
                <a
                  href={googleRating.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${googleRating.rating} out of 5 from ${googleRating.count} Google reviews`}
                  className="-my-2 flex min-h-11 items-center gap-1.5 font-display text-2xl font-bold hover:text-primary-700"
                >
                  {googleRating.rating}
                  <Star size={18} className="text-amber-500" fill="currentColor" strokeWidth={0} />
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Treated cases</dt>
              <dd className="mt-1 font-display text-xl font-bold whitespace-nowrap sm:text-2xl">
                {home.treatedCases}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Branches</dt>
              <dd className="mt-1 text-sm font-semibold whitespace-nowrap leading-snug sm:text-lg">
                Mapusa, Goa
                <br />
                Candolim, Goa
              </dd>
            </div>
          </dl>
        </div>

        {/* Slide controls: caption, one progress bar per slide, and a pause button (WCAG 2.2.2). */}
        <div className="mt-8 flex items-center gap-4 rounded-2xl bg-white/85 px-4 py-2.5 ring-1 ring-white backdrop-blur-md lg:absolute lg:right-8 lg:bottom-36 lg:mt-0 lg:w-[27rem]">
          <div className="min-w-0 flex-1">
            <p className="flex items-baseline gap-3 text-sm" aria-live="polite">
              <span className="shrink-0 font-display font-bold whitespace-nowrap tabular-nums text-muted">
                {String(active + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
              </span>
              <span key={active} className="hero-caption truncate font-semibold">
                {current?.caption}
                {current?.fromReviews && (
                  <span className="font-normal text-muted"> · Google reviews</span>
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
                  <span className="relative block h-1 w-full overflow-hidden rounded-full bg-primary-200 transition-colors group-hover:bg-primary-300">
                    <span
                      key={index === active ? `run-${active}` : 'idle'}
                      className={`absolute inset-y-0 left-0 rounded-full bg-primary-600 ${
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
              className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-700 transition-colors hover:bg-primary-100"
            >
              {paused ? <Play size={18} fill="currentColor" /> : <Pause size={18} />}
            </button>
          ) : null}
        </div>

        <Picture
          name="art-care"
          alt=""
          sizes="(min-width: 1024px) 256px, (min-width: 768px) 160px, 96px"
          // It would cover the X-ray on the video slide, so it belongs to the cover photo only.
          className={`hero-float pointer-events-none transition-opacity duration-700 ${active === 0 ? '' : 'opacity-0'} absolute top-3 right-1 size-24 md:top-8 md:right-6 md:size-40 lg:top-10 lg:right-auto lg:left-[56%] lg:size-52 xl:left-[55%] xl:size-64`}
          imgClassName="size-full object-contain drop-shadow-[0_18px_18px_rgb(1_41_52/0.25)]"
        />
      </div>
    </section>
  );
}
