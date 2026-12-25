import {
  ArrowRight,
  BadgeIndianRupee,
  HeartHandshake,
  House,
  MapPin,
  MessageCircleQuestion,
  Navigation,
  Phone,
  Star,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { Link } from 'react-router';
import { WhatsAppIcon } from '../components/icons';
import { Picture, preloadPhoto, type ImageName } from '../components/Picture';
import { BeforeAfter } from '../components/BeforeAfter';
import { ClinicTour } from '../components/ClinicTour';
import { OpgFeature } from '../components/OpgFeature';
import { TeamSection } from '../components/TeamSection';
import { TestimonialList } from '../components/TestimonialList';
import { HeroSlider } from '../components/HeroSlider';
import { WorkVideos } from '../components/WorkVideos';
import { TreatmentMarquee } from '../components/TreatmentMarquee';
import { TreatmentCategoryGrid } from '../components/TreatmentCategoryGrid';
import { JsonLd } from '../components/JsonLd';
import { SectionHeading } from '../components/ui/primitives';
import { googleRating } from '../lib/clinic';
import { revealDelay } from '../lib/reveal';
import { dentistSchemas, organizationSchema, pageMeta, websiteSchema } from '../lib/seo';
import { buildSite, useSite } from '../lib/site';
import { useScrollReveal } from '../lib/useScrollReveal';
import { button, container, moreLink } from '../lib/ui';
import type { Route } from './+types/home';

export function meta({ matches }: Route.MetaArgs) {
  const { home } = buildSite(matches[0].loaderData ?? {});
  return [
    // First, so the main photo isn't left waiting behind the scripts.
    preloadPhoto(home.coverPhonePhoto, '100vw', '(max-width: 1023px)'),
    preloadPhoto(home.coverPhoto, '100vw', '(min-width: 1024px)'),
    ...pageMeta({
      title: 'Dentist in Mapusa & Candolim, Goa | Expressions Dental',
      description:
        'Family, advanced and cosmetic dentistry at our clinics in Duler (Mapusa) and Candolim, Goa. Book online, on WhatsApp or by phone.',
      path: '/',
    }),
  ];
}

function Stars({ className = '' }: { className?: string }) {
  return (
    <span className={`flex text-amber-400 ${className}`} aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={16} fill="currentColor" strokeWidth={0} />
      ))}
    </span>
  );
}

/** Heading on the left, its link on the right. */
const headingRow = 'flex flex-col justify-between gap-3 md:flex-row md:items-end md:gap-10';

/* ---------------------------------------------------------------- review themes */

const THEMES: Array<{ icon: ComponentType<{ size?: number }>; title: string; text: string }> = [
  {
    icon: HeartHandshake,
    title: 'A comfortable visit',
    text: 'Patients often say their treatment was far more comfortable than they expected.',
  },
  {
    icon: MessageCircleQuestion,
    title: 'Options explained clearly',
    text: 'Reviewers mention that we explain the root cause and the options before treating.',
  },
  {
    icon: House,
    title: 'An at-home atmosphere',
    text: 'Long-time patients describe a friendly clinic and courteous, well-behaved staff.',
  },
  {
    icon: BadgeIndianRupee,
    title: 'Reasonable fees',
    text: 'Patients, including visitors from abroad, describe our fees as fair and reasonable.',
  },
];

function ReviewThemes() {
  return (
    <section aria-labelledby="why-title" className="py-16 md:py-20">
      <div className={`${container} grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-20`}>
        <div data-reveal>
          <SectionHeading
            id="why-title"
            title="What people mention most in their reviews"
            intro="These are the themes that come up again and again in our Google reviews."
          />
        </div>
        <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
          {THEMES.map(({ icon: Icon, title, text }, index) => (
            <li key={title} data-reveal style={revealDelay(index)} className="flex gap-5 py-5">
              <span className="mt-0.5 shrink-0 text-primary-600">
                <Icon size={26} />
              </span>
              <div>
                <h3 className="text-lg font-bold">{title}</h3>
                <p className="mt-1 text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- smile results */

function SmileResults() {
  const { featuredCases, galleryCount } = useSite();
  if (!featuredCases.length) return null;
  return (
    <section aria-labelledby="results-title" className="py-16 md:py-20">
      <div className={container}>
        <div data-reveal className={headingRow}>
          <SectionHeading
            id="results-title"
            title="Real patients. Real results."
            intro="See the same patients before and after treatment. We hide patients’ eyes to protect their privacy. Results vary from person to person."
          />
          <Link to="/gallery" prefetch="intent" viewTransition className={moreLink}>
            See all {galleryCount} results
            <ArrowRight size={18} />
          </Link>
        </div>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredCases.map((item, index) => (
            <li key={item.id} data-reveal style={revealDelay(index)}>
              <BeforeAfter item={item} subject={item.title} />
              <p className="mt-3 font-display font-bold">{item.title}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- treatments */

function Treatments() {
  return (
    <section id="treatments" aria-labelledby="treatments-title" className="py-16 md:py-20">
      <div className={container}>
        <div data-reveal className={headingRow}>
          <SectionHeading
            id="treatments-title"
            title="Complete dental care under one roof"
            intro="Everything from routine check-ups to implants and smile makeovers."
          />
          <Link to="/treatments" prefetch="intent" viewTransition className={moreLink}>
            All treatments explained
            <ArrowRight size={18} />
          </Link>
        </div>
        <div className="mt-7">
          <TreatmentCategoryGrid />
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- clinic photos */

const PHOTOS: Array<{ name: ImageName; alt: string; caption: string; className: string }> = [
  {
    name: 'photo-41',
    alt: 'Dentist in scrubs pointing at the Expressions Dental Clinic sign',
    caption: 'Welcome to Expressions',
    className: 'col-span-2 row-span-2 md:col-span-1',
  },
  {
    name: 'photo-60',
    alt: 'Dentist reviewing a dental X-ray on a laptop at the consultation desk',
    caption: 'X-rays reviewed with you',
    className: 'col-span-2 md:col-span-2',
  },
  {
    name: 'photo-47',
    alt: 'Dentist standing beside the dental chair in the treatment room',
    caption: 'Modern treatment rooms',
    className: 'col-span-1',
  },
  {
    name: 'photo-42',
    alt: 'Shop front of Expressions Dental Clinic in Duler, Mapusa',
    caption: 'Our Duler clinic',
    className: 'col-span-1',
  },
];

function ClinicPhotos() {
  return (
    <section id="clinic" aria-labelledby="clinic-title" className="bg-surface py-16 md:py-20">
      <div className={container}>
        <div data-reveal>
          <SectionHeading
            id="clinic-title"
            title="A calm, modern space to look after your smile"
            intro="Real photos from our clinic: no stock images, no actors."
          />
        </div>
        <div className="mt-10 grid auto-rows-[9.5rem] grid-cols-2 gap-3 sm:auto-rows-[13rem] md:grid-cols-3 md:gap-4">
          {PHOTOS.map((photo, index) => (
            <figure
              key={photo.name}
              data-reveal="zoom"
              style={revealDelay(index, 110)}
              className={`relative overflow-hidden rounded-xl bg-neutral-200 ${photo.className}`}
            >
              <Picture
                name={photo.name}
                alt={photo.alt}
                sizes="(min-width: 768px) 33vw, 50vw"
                className="block h-full"
                imgClassName="h-full w-full object-cover"
              />
              <figcaption className="absolute bottom-2.5 left-2.5 rounded-md bg-white px-2.5 py-1 text-sm font-semibold">
                {photo.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- testimonials */

function Testimonials() {
  return (
    <section id="reviews" aria-labelledby="reviews-title" className="py-16 md:py-20">
      <div className={container}>
        <div data-reveal className={headingRow}>
          <SectionHeading
            id="reviews-title"
            title="Patients who come back year after year"
            intro="Locals and visitors from abroad trust us with their family’s dental care."
          />
          <a
            href={googleRating.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex min-h-11 shrink-0 items-center gap-3"
          >
            <span className="font-display text-4xl font-bold">{googleRating.rating}</span>
            <span>
              <Stars />
              <span className="mt-0.5 block text-sm font-semibold text-link group-hover:underline">
                Read all {googleRating.count} reviews on Google
              </span>
            </span>
          </a>
        </div>
        <div className="mt-8">
          <TestimonialList />
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- locations */

function Locations() {
  const { branches, primaryPhone, whatsappLink } = useSite();
  return (
    <section id="locations" aria-labelledby="locations-title" className="bg-surface py-16 md:py-20">
      <div className={container}>
        <div data-reveal>
          <SectionHeading
            id="locations-title"
            title="Two clinics in North Goa"
            intro="Choose the clinic closest to you. Call or WhatsApp before you visit."
          />
        </div>
        <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-0 md:divide-x md:divide-neutral-300">
          {branches.map((branch, index) => (
            <article
              key={branch.id}
              data-branch={branch.id}
              data-reveal
              style={revealDelay(index)}
              className="flex flex-col md:first:pr-12 md:last:pl-12"
            >
              <h3 className="flex items-center gap-2 text-xl font-bold">
                <MapPin size={22} className="text-primary-600" />
                <Link to={branch.path} viewTransition className="hover:text-primary-700">
                  {branch.shortName}
                </Link>
              </h3>
              <p className="mt-2 flex-1 leading-relaxed text-muted">{branch.address}</p>
              <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
                <a
                  href={branch.directionsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${button.secondary} gap-1.5 px-1 text-[0.85rem] sm:gap-2 sm:text-[0.975rem] [&_svg]:shrink-0`}
                >
                  <Navigation size={18} className="text-primary-600" />
                  Directions
                </a>
                <a
                  href={primaryPhone.href}
                  className={`${button.secondary} gap-1.5 px-1 text-[0.85rem] sm:gap-2 sm:text-[0.975rem] [&_svg]:shrink-0`}
                >
                  <Phone size={18} className="text-primary-600" />
                  Call
                </a>
                <a
                  href={whatsappLink(
                    `Hello Expressions Dental Clinic, I'd like to book an appointment at your ${branch.shortName} clinic.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${button.secondary} gap-1.5 px-1 text-[0.85rem] sm:gap-2 sm:text-[0.975rem] [&_svg]:shrink-0`}
                >
                  <WhatsAppIcon size={18} className="text-[#128C4A]" />
                  WhatsApp
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- final CTA */

function FinalCta() {
  const { primaryPhone } = useSite();
  return (
    <section aria-labelledby="cta-title" className="py-16 md:py-20">
      <div className={container}>
        <div
          data-reveal
          className="flex flex-col gap-7 rounded-2xl bg-primary-600 px-6 py-10 text-white sm:px-10 lg:flex-row lg:items-center lg:justify-between lg:px-14 lg:py-14"
        >
          <div className="max-w-xl">
            <h2
              id="cta-title"
              className="text-[clamp(1.7rem,1.4rem+1.3vw,2.4rem)] leading-tight font-bold"
            >
              Toothache, or just due for a check-up?
            </h2>
            <p className="mt-3 text-lg text-white">
              Send us a message and we’ll find you the earliest convenient time.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <Link to="/book" prefetch="intent" viewTransition className={button.onBrand}>
              Book an appointment
            </Link>
            <a href={primaryPhone.href} className={button.onBrandGhost}>
              <Phone size={18} />
              Call {primaryPhone.display}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  useScrollReveal();
  const site = useSite();
  return (
    <>
      <JsonLd data={[organizationSchema(site), websiteSchema(), ...dentistSchemas(site)]} />
      <HeroSlider />
      <TreatmentMarquee />
      <Treatments />
      <TeamSection />
      <ClinicTour />
      <OpgFeature />
      <SmileResults />
      <WorkVideos className="bg-surface" />
      <ReviewThemes />
      <ClinicPhotos />
      <Testimonials />
      <Locations />
      <FinalCta />
    </>
  );
}
