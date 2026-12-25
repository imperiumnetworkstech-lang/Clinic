import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { revealDelay } from '../lib/reveal';
import { treatmentCategories, treatmentHref, type CategoryId } from '../lib/treatments';
import { Picture, type ImageName } from './Picture';

export const CATEGORY_ART: Record<CategoryId, ImageName> = {
  'general-treatments': 'art-care',
  'advanced-treatments': 'art-implant',
  'cosmetic-treatments': 'art-smile',
};

const CATEGORY_TINT: Record<CategoryId, string> = {
  'general-treatments': 'from-secondary-100',
  'advanced-treatments': 'from-neutral-100',
  'cosmetic-treatments': 'from-primary-100',
};

/** The three treatment categories with every treatment linking to its own page. */
export function TreatmentCategoryGrid({ headingLevel = 'h3' }: { headingLevel?: 'h2' | 'h3' }) {
  const Heading = headingLevel;
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {treatmentCategories.map((category, index) => {
        return (
          <article
            key={category.id}
            id={category.slug}
            data-reveal
            style={revealDelay(index, 120)}
            className={`group/card flex scroll-mt-28 flex-col rounded-[1.75rem] bg-gradient-to-b ${CATEGORY_TINT[category.id]} to-white to-40% p-7 ring-1 ring-neutral-200/80 transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-28px_rgb(31_36_43/0.35)] sm:p-8`}
          >
            <Picture
              name={CATEGORY_ART[category.id]}
              alt=""
              sizes="208px"
              className="mx-auto block size-52 transition duration-500 group-hover/card:-translate-y-1 group-hover/card:scale-105"
              imgClassName="size-full object-contain drop-shadow-[0_18px_18px_rgb(1_41_52/0.18)]"
            />
            <Heading className="mt-4 text-xl font-bold">{category.title}</Heading>
            <p className="mt-2 text-muted">{category.blurb}</p>
            <ul className="mt-6 -mx-3 divide-y divide-neutral-200/80 border-t border-neutral-200/80">
              {category.treatments.map((treatment) => (
                <li key={treatment.slug}>
                  <Link
                    to={treatmentHref(treatment.slug)}
                    prefetch="intent"
                    viewTransition
                    className="group flex min-h-12 items-center justify-between gap-3 rounded-xl px-3 font-semibold transition hover:bg-white hover:text-primary-700"
                  >
                    {treatment.name}
                    <ChevronRight
                      size={18}
                      aria-hidden="true"
                      className="shrink-0 text-neutral-400 transition group-hover:translate-x-0.5 group-hover:text-primary-600"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </article>
        );
      })}
    </div>
  );
}
