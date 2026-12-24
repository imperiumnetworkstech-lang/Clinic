import { ArrowRight, CalendarPlus, Play, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import { BeforeAfter } from '../components/BeforeAfter';
import { PageHeader } from '../components/PageHeader';
import { WorkVideos } from '../components/WorkVideos';
import { revealDelay } from '../lib/reveal';
import { pageMeta } from '../lib/seo';
import { useSite } from '../lib/site';
import { getTreatment, treatmentHref } from '../lib/treatments';
import { button, container } from '../lib/ui';
import { useScrollReveal } from '../lib/useScrollReveal';

export function meta() {
  return pageMeta({
    title: 'Before & After Smile Gallery | Expressions Dental, Goa',
    description:
      'Before and after photos of real patients treated at Expressions Dental Clinic, Goa: smile makeovers, missing teeth, crowns and full smiles.',
    path: '/gallery',
  });
}

/** Equal boxes: two columns on phones, three on tablets, one row of six on desktops. */
const jumpLink =
  'flex min-h-12 items-center justify-between gap-2 rounded-full bg-white px-4 font-semibold whitespace-nowrap ring-1 ring-neutral-300 transition hover:bg-primary-600 hover:text-white hover:ring-primary-600';

export default function Gallery() {
  const { galleryCount, galleryGroups } = useSite();
  useScrollReveal();
  return (
    <>
      <PageHeader
        crumbs={[{ name: 'Smile gallery', path: '/gallery' }]}
        title="Real smiles, before and after"
        intro={`${galleryCount} results from our own clinic. See each patient before and after treatment, side by side.`}
      >
        <p className="mt-5 flex max-w-2xl gap-2 text-sm text-muted">
          <ShieldCheck size={18} aria-hidden="true" className="shrink-0 text-secondary-600" />
          To protect our patients’ privacy, their eyes are always hidden.
        </p>
        <nav
          aria-label="Gallery sections"
          className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6"
        >
          {galleryGroups.map((group) => (
            <a key={group.id} href={`#${group.id}`} className={jumpLink}>
              {group.shortTitle}
              <span className="text-sm opacity-70">{group.cases.length}</span>
            </a>
          ))}
          <a href="#work-videos" className={jumpLink}>
            Videos
            <Play size={14} fill="currentColor" aria-hidden="true" className="shrink-0" />
          </a>
        </nav>
      </PageHeader>

      {galleryGroups.map((group, groupIndex) => (
        <section
          key={group.id}
          id={group.id}
          aria-labelledby={`${group.id}-title`}
          className={`scroll-mt-20 py-16 md:py-20 ${groupIndex % 2 === 1 ? 'bg-surface' : ''}`}
        >
          <div className={container}>
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <h2
                  id={`${group.id}-title`}
                  className="text-[clamp(1.75rem,1.3rem+1.6vw,2.6rem)] leading-tight font-bold"
                >
                  {group.title}
                </h2>
                <p className="mt-3 text-lg text-muted">{group.blurb}</p>
              </div>
              <ul className="flex flex-wrap gap-x-6" aria-label="Related treatments">
                {group.treatments.map(getTreatment).map(
                  (treatment) =>
                    treatment && (
                      <li key={treatment.slug}>
                        <Link
                          to={treatmentHref(treatment.slug)}
                          prefetch="intent"
                          viewTransition
                          className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-link hover:underline"
                        >
                          {treatment.name}
                          <ArrowRight size={16} />
                        </Link>
                      </li>
                    ),
                )}
              </ul>
            </div>
            <ul
              className={`mt-10 grid gap-5 sm:grid-cols-2 ${group.id === 'close-ups' ? 'lg:grid-cols-3' : 'lg:gap-6'}`}
            >
              {group.cases.map((item, index) => (
                <li key={item.id} data-reveal style={revealDelay(index % 2)}>
                  <BeforeAfter item={item} subject={group.title} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}

      <WorkVideos className="bg-surface" />

      <section aria-labelledby="gallery-cta" className="pt-16 pb-20 md:pb-28">
        <div className={container}>
          <p className="mx-auto mb-10 max-w-2xl text-center text-sm text-muted">
            Photos are grouped by the change you can see. The right treatment is different for every
            patient and results vary, so your dentist will examine you and explain your options
            first.
          </p>
          <div className="rounded-[2rem] bg-gradient-to-br from-primary-600 to-primary-800 px-6 py-14 text-center text-white sm:px-12">
            <h2
              id="gallery-cta"
              className="mx-auto max-w-2xl text-[clamp(1.75rem,1.3rem+1.8vw,2.75rem)] leading-tight font-bold"
            >
              What could your smile look like?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-primary-50">
              Book a consultation and we’ll talk through what is possible for you.
            </p>
            <Link to="/book" viewTransition className={`${button.onBrand} mt-8`}>
              <CalendarPlus size={18} />
              Book a consultation
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
