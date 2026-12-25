import { ExternalLink, PenLine, Star } from 'lucide-react';
import clinicData from '../../../content/clinic.public.json';
import { PageHeader } from '../components/PageHeader';
import { TestimonialList } from '../components/TestimonialList';
import { ButtonLink } from '../components/ui/Button';
import { googleRating } from '../lib/clinic';
import { pageMeta } from '../lib/seo';
import { container } from '../lib/ui';

export function meta() {
  return pageMeta({
    title: 'Patient Reviews | Expressions Dental Clinic, Goa',
    description: `What patients say about Expressions Dental Clinic. Rated ${googleRating.rating} from ${googleRating.count} Google reviews for our Duler (Mapusa) clinic.`,
    path: '/reviews',
  });
}

const WRITE_REVIEW = `https://search.google.com/local/writereview?placeid=${clinicData.locations[0]?.googlePlaceId}`;

/** Themes Google shows most often in the clinic's reviews (read 2026-11-03). */
const THEMES = [
  'A comfortable visit',
  'At-home atmosphere',
  'Reasonable fees',
  'Explanation of options',
];

function Stars() {
  return (
    <span className="flex text-amber-400" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={18} fill="currentColor" strokeWidth={0} />
      ))}
    </span>
  );
}

export default function Reviews() {
  return (
    <>
      <PageHeader
        crumbs={[{ name: 'Reviews', path: '/reviews' }]}
        title="What our patients say"
        intro="Kind words from local families and visitors from abroad. Read every review on Google."
      >
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <a
            href={googleRating.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 rounded-2xl bg-white px-5 py-3 ring-1 ring-neutral-200 transition hover:ring-neutral-300"
          >
            <span className="font-display text-4xl font-bold">{googleRating.rating}</span>
            <span>
              <Stars />
              <span className="mt-0.5 flex items-center gap-1 text-sm text-muted">
                {googleRating.count} Google reviews · Duler clinic
                <ExternalLink size={14} aria-hidden="true" />
              </span>
            </span>
          </a>
          <ButtonLink href={WRITE_REVIEW} external variant="secondary">
            <PenLine size={18} className="text-primary-600" />
            Write a review
          </ButtonLink>
        </div>
      </PageHeader>

      <section className={`${container} py-12 md:py-16`}>
        <h2 className="text-xl font-bold">Mentioned most often on Google</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {THEMES.map((theme) => (
            <li
              key={theme}
              className="rounded-md bg-primary-50 px-4 py-2 font-semibold text-primary-700"
            >
              {theme}
            </li>
          ))}
        </ul>

        <h2 className="mt-12 text-xl font-bold">Patient stories</h2>
        <div className="mt-8">
          <TestimonialList />
        </div>
        <p className="mt-6 text-sm text-muted">
          Testimonials are shared by patients and published as received.
        </p>
      </section>
    </>
  );
}
