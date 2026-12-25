import { CalendarPlus, Clock, Info, MapPin, Navigation, Phone } from 'lucide-react';
import { Link } from 'react-router';
import { BranchMap } from '../components/BranchMap';
import { HoursTable } from '../components/HoursTable';
import { WhatsAppIcon } from '../components/icons';
import { JsonLd } from '../components/JsonLd';
import { OpenNowBadge } from '../components/OpenNowBadge';
import { PageHeader } from '../components/PageHeader';
import { FaqSection, PageSections, TextSection } from '../components/PageSections';
import { ButtonLink } from '../components/ui/Button';
import { branchPageFor } from '../lib/local-pages.server';
import { dentistSchema, faqSchema, pageMeta } from '../lib/seo';
import { useSite } from '../lib/site';
import { button, container } from '../lib/ui';
import type { Route } from './+types/branch';

export const loader = ({ request }: Route.LoaderArgs) => branchPageFor(request);

export function meta({ data: page }: Route.MetaArgs) {
  if (!page) return [];
  return pageMeta({
    title: page.metaTitle,
    description: page.metaDescription,
    path: `/${page.slug}`,
  });
}

/** One clinic: where it is, when it's open, who it's for and how to reach it. */
export default function Branch({ loaderData: page }: Route.ComponentProps) {
  const site = useSite();
  const branch = site.branches.find(({ id }) => id === page.id);
  const other = site.branches.find(({ id }) => id !== page.id);
  if (!branch || !other) return null;

  return (
    <div data-branch={branch.id}>
      <JsonLd data={[dentistSchema(site, branch.id), faqSchema(page.faqs)]} />
      <PageHeader
        crumbs={[{ name: page.name, path: `/${page.slug}` }]}
        title={page.title}
        intro={page.intro}
      >
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <ButtonLink href={site.whatsappLink(page.whatsapp)} external variant="whatsapp">
            <WhatsAppIcon size={20} />
            WhatsApp us
          </ButtonLink>
          <ButtonLink href={site.primaryPhone.href} variant="secondary">
            <Phone size={18} className="text-primary-600" />
            Call {site.primaryPhone.display}
          </ButtonLink>
          <Link to="/book" prefetch="intent" viewTransition className={button.secondary}>
            <CalendarPlus size={18} className="text-primary-600" />
            Request an appointment
          </Link>
        </div>
      </PageHeader>

      <div className={`${container} grid gap-12 py-12 md:py-16 lg:grid-cols-[1fr_24rem] xl:gap-20`}>
        <article className="min-w-0">
          <PageSections sections={page.sections} />
          <TextSection heading="On the map">
            <BranchMap branch={branch} />
          </TextSection>
          <FaqSection heading="Common questions" faqs={page.faqs} />
          <p className="mt-4 flex max-w-5xl gap-3 rounded-2xl bg-surface p-4 text-sm text-muted">
            <Info size={18} className="mt-0.5 shrink-0" />
            <span>
              General information, not personal medical advice.{' '}
              <Link to="/medical-disclaimer" className="font-semibold text-link underline">
                Medical disclaimer
              </Link>
            </span>
          </p>
        </article>

        <aside className="order-first space-y-6 lg:sticky lg:top-28 lg:order-none lg:self-start">
          <div className="rounded-2xl bg-white p-6 ring-1 ring-neutral-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">Address and hours</h2>
              <OpenNowBadge hours={branch.hours} />
            </div>
            <address className="mt-4 flex gap-3 leading-relaxed not-italic">
              <MapPin size={20} className="mt-1 shrink-0 text-primary-600" />
              <span>
                <strong className="block">{branch.name}</strong>
                {branch.address}
              </span>
            </address>
            <h3 className="mt-5 flex items-center gap-2 font-semibold">
              <Clock size={18} className="text-primary-600" />
              Opening hours
            </h3>
            <HoursTable branch={branch} />
            <ButtonLink href={branch.directionsHref} external className="mt-5 w-full">
              <Navigation size={18} />
              Get directions
            </ButtonLink>
          </div>
          <p className="px-1">
            Closer to {other.shortName}?{' '}
            <Link to={other.path} viewTransition className="font-semibold text-link underline">
              See our {other.shortName} clinic
            </Link>
          </p>
        </aside>
      </div>
    </div>
  );
}
