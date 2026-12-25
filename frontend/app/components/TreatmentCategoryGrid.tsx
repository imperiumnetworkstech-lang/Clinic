import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { useSite } from '../lib/site';
import { treatmentCategories, treatmentHref } from '../lib/treatments';
import { WhatsAppIcon } from './icons';

/** Every treatment in one joined table: a pink heading per group with its treatments right below. */
export function TreatmentCategoryGrid({ headingLevel = 'h3' }: { headingLevel?: 'h2' | 'h3' }) {
  const Heading = headingLevel;
  const { whatsappLink } = useSite();
  const longest = Math.max(...treatmentCategories.map(({ treatments }) => treatments.length));
  return (
    <div
      data-reveal
      className="grid overflow-hidden rounded-2xl bg-white ring-1 ring-neutral-200 lg:grid-cols-3 lg:divide-x lg:divide-neutral-200"
    >
      {treatmentCategories.map((category) => (
        <article
          key={category.id}
          id={category.slug}
          className="grid scroll-mt-28 content-start lg:row-span-2 lg:grid-rows-subgrid lg:gap-0"
        >
          <div className="bg-primary-600 px-5 py-4 text-white lg:px-7 lg:py-5">
            <Heading className="text-xl font-bold lg:text-2xl">{category.title}</Heading>
            <p className="mt-1 leading-snug text-white">{category.blurb}</p>
          </div>
          <div className="flex flex-col px-5 py-2 lg:px-7 lg:py-3">
            <ul className="grid grid-cols-2 gap-x-5 lg:grid-cols-1">
              {category.treatments.map((treatment) => (
                <li key={treatment.slug} className="border-b border-neutral-200 lg:last:border-b-0">
                  <Link
                    to={treatmentHref(treatment.slug)}
                    prefetch="intent"
                    viewTransition
                    className="group flex h-full min-h-11 items-center justify-between gap-2 py-2 leading-snug font-semibold hover:text-primary-700"
                  >
                    {treatment.name}
                    <ChevronRight
                      size={18}
                      aria-hidden="true"
                      className="shrink-0 text-primary-600 transition group-hover:translate-x-1"
                    />
                  </Link>
                </li>
              ))}
            </ul>
            {longest - category.treatments.length >= 3 && (
              <div className="my-3 flex flex-1 flex-col justify-center rounded-lg bg-surface px-5 py-4">
                <p className="font-display font-bold">Not sure what you need?</p>
                <a
                  href={whatsappLink('Hello, I am not sure which treatment I need. Can you help?')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 font-semibold text-link hover:underline"
                >
                  <WhatsAppIcon size={18} className="text-[#128C4A]" />
                  Ask us on WhatsApp
                </a>
              </div>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
