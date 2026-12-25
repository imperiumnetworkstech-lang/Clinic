import { ArrowRight, HeartHandshake, MessageCircleQuestion, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import clinicData from '../../../content/clinic.public.json';
import { ClinicTour } from '../components/ClinicTour';
import { OpgFeature } from '../components/OpgFeature';
import { PageHeader } from '../components/PageHeader';
import { Picture, type ImageName } from '../components/Picture';
import { googleRating } from '../lib/clinic';
import { TeamGrid } from '../components/TeamGrid';
import { JsonLd } from '../components/JsonLd';
import { pageMeta, personSchemas } from '../lib/seo';
import { useSite } from '../lib/site';
import { button, container } from '../lib/ui';

export function meta() {
  return pageMeta({
    title: 'About Expressions Dental Clinic | Mapusa & Candolim, Goa',
    description:
      'A modern, comfortable dental clinic in North Goa where every option is explained clearly. Meet our clinic and the way we care for patients.',
    path: '/about',
  });
}

/**
 * Confirmed facts only. The year founded, years of experience, registration numbers and dentists'
 * biographies are still to come from the clinic: see PLACEHOLDERS.md.
 */
const STORY = [
  'We run two dental clinics in Bardez, North Goa. The main one is at Duler in Mapusa, where many of our patients are local families. The other is on Candolim Beach Road, where we also see visitors and people staying for the season.',
  'Our team includes dentists who focus on root canals, crowns and implants, braces, and children’s teeth. If your treatment needs more than one of them, they plan it together.',
  'We start by listening and looking. Then we tell you what we’ve found, what your choices are and what each one involves, so you can decide without being rushed.',
];

const PHOTOS: Array<{ name: ImageName; alt: string }> = [
  {
    name: 'dentists-standing',
    alt: 'The clinic’s two dentists in blue scrubs',
  },
  {
    name: 'dentist-at-clinic',
    alt: 'One of the dentists in front of the Expressions Dental Clinic sign',
  },
  { name: 'photo-62', alt: 'Dentist explaining with a dental model at the desk' },
  { name: 'photo-42', alt: 'Shop front of Expressions Dental Clinic in Duler, Mapusa' },
];

const PROMISES = [
  {
    icon: MessageCircleQuestion,
    title: 'We explain first',
    text: 'You’ll understand the cause of the problem and your options before any treatment begins.',
  },
  {
    icon: HeartHandshake,
    title: 'Comfort matters',
    text: 'A calm clinic and a team that knows how to put nervous patients at ease.',
  },
  {
    icon: ShieldCheck,
    title: 'Careful, modern care',
    text: 'Treatment planned around your needs in a modern dental office.',
  },
];

export default function About() {
  const site = useSite();
  return (
    <>
      <JsonLd data={personSchemas(site)} />
      <PageHeader
        crumbs={[{ name: 'About us', path: '/about' }]}
        title="About Expressions Dental Clinic"
        intro={clinicData.clinic.legacyIntro}
      />

      <section className={`${container} grid items-center gap-12 py-12 md:py-20 lg:grid-cols-2`}>
        <div className="space-y-5 text-lg leading-relaxed">
          {STORY.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <p className="text-base text-muted">
            Patients rate our Duler clinic{' '}
            <a
              href={googleRating.href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-link underline"
            >
              {googleRating.rating}★ from {googleRating.count} Google reviews
            </a>
            .
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {PHOTOS.map((photo, index) => (
            <Picture
              key={photo.name}
              name={photo.name}
              alt={photo.alt}
              sizes="(min-width: 1024px) 300px, 45vw"
              className={index % 2 === 1 ? 'translate-y-8' : ''}
              imgClassName="aspect-[4/5] w-full xl:aspect-square rounded-3xl object-cover"
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="dentists-title" className="bg-surface py-16 md:py-20">
        <div className={container}>
          <h2
            id="dentists-title"
            className="mb-8 text-[clamp(1.75rem,1.3rem+1.6vw,2.6rem)] font-bold"
          >
            Our dentists
          </h2>
          <TeamGrid heading="h3" compact />
        </div>
      </section>

      <ClinicTour />

      <OpgFeature />

      <section className="py-16 md:py-20">
        <div className={container}>
          <h2 className="text-[clamp(1.75rem,1.3rem+1.6vw,2.6rem)] font-bold">
            How we look after you
          </h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {PROMISES.map((item) => (
              <div key={item.title} className="border-t border-neutral-200 pt-6">
                <item.icon size={26} className="text-primary-600" />
                <h3 className="mt-4 text-lg font-bold">{item.title}</h3>
                <p className="mt-2 text-muted">{item.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/book" viewTransition className={button.primary}>
              Book an appointment
              <ArrowRight size={18} />
            </Link>
            <Link to="/treatments" viewTransition className={button.secondary}>
              See our treatments
            </Link>
            {site.branches.map((branch) => (
              <Link key={branch.id} to={branch.path} viewTransition className={button.secondary}>
                {branch.shortName} clinic
              </Link>
            ))}
            <Link to="/team" viewTransition className={button.secondary}>
              Meet our team
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
