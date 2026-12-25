import { ArrowRight, CalendarPlus, Info, Phone } from 'lucide-react';
import { Link } from 'react-router';
import { WhatsAppIcon } from '../components/icons';
import { JsonLd } from '../components/JsonLd';
import { PageHeader } from '../components/PageHeader';
import { FaqSection, PageSections, TextSection } from '../components/PageSections';
import { ButtonLink } from '../components/ui/Button';
import { visitorPageFor, visitorPages } from '../lib/local-pages.server';
import { faqSchema, pageMeta, serviceSchema } from '../lib/seo';
import { useSite } from '../lib/site';
import { getTreatment, treatmentHref } from '../lib/treatments';
import { button, container } from '../lib/ui';
import type { Route } from './+types/visitor';

const HUB = 'english-speaking-dentist-goa';

export function loader({ request }: Route.LoaderArgs) {
  const page = visitorPageFor(request);
  const others = visitorPages
    .filter((entry) => entry.slug !== page.slug)
    .map(({ slug, name }) => ({ slug, name }));
  return { page, others };
}

export function meta({ data: loaded }: Route.MetaArgs) {
  if (!loaded) return [];
  const { page } = loaded;
  return pageMeta({
    title: page.metaTitle,
    description: page.metaDescription,
    path: `/${page.slug}`,
  });
}

/** Pages for people visiting Goa: the hub, dental emergencies and single treatments. */
export default function Visitor({ loaderData }: Route.ComponentProps) {
  const { page, others } = loaderData;
  const { branches, email, phones, primaryPhone, whatsappLink } = useSite();
  const treatment = getTreatment(page.treatment);
  const hub = page.slug === HUB;
  const bookHref = `/book?treatment=${page.bookReason}`;
  const whatsapp = (
    <ButtonLink href={whatsappLink(page.whatsapp)} external variant="whatsapp">
      <WhatsAppIcon size={20} />
      WhatsApp us
    </ButtonLink>
  );

  return (
    <>
      <JsonLd
        data={[
          ...(hub
            ? []
            : [
                serviceSchema({
                  name: page.name,
                  description: page.metaDescription,
                  path: `/${page.slug}`,
                }),
              ]),
          faqSchema(page.faqs),
        ]}
      />
      <PageHeader
        crumbs={[
          ...(hub ? [] : [{ name: 'English-speaking dentist', path: `/${HUB}` }]),
          { name: page.name, path: `/${page.slug}` },
        ]}
        title={page.title}
        intro={page.intro}
      >
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {!page.urgent && whatsapp}
          <ButtonLink href={primaryPhone.href} variant={page.urgent ? 'primary' : 'secondary'}>
            <Phone size={18} />
            Call {primaryPhone.display}
          </ButtonLink>
          {page.urgent ? (
            whatsapp
          ) : (
            <Link to={bookHref} prefetch="intent" viewTransition className={button.secondary}>
              <CalendarPlus size={18} className="text-primary-600" />
              {treatment ? 'Ask for a quote' : 'Send an enquiry'}
            </Link>
          )}
        </div>
      </PageHeader>

      <div className={`${container} grid gap-12 py-12 md:py-16 lg:grid-cols-[1fr_22rem] xl:gap-20`}>
        <article className="min-w-0">
          <PageSections sections={page.sections} />
          {!page.urgent && (
            <TextSection heading="Visiting Goa?">
              <p>
                <strong>Book before you arrive.</strong> Message us on WhatsApp or email{' '}
                <a href={`mailto:${email}`} className="font-semibold text-link underline">
                  {email}
                </a>{' '}
                with your travel dates, where you’re staying and what you’d like done. From abroad,
                dial {phones.map((phone) => phone.display).join(' or ')}.
              </p>
              <p>
                <strong>What to bring:</strong>
              </p>
              <ul className="space-y-2 pl-5 [&>li]:list-disc [&>li]:marker:text-primary-500">
                <li>Your passport or another photo ID</li>
                <li>Your travel insurance policy and its helpline number</li>
                <li>Recent dental X-rays or a treatment plan, printed or on your phone</li>
                <li>A list of your medicines, allergies and health conditions</li>
              </ul>
            </TextSection>
          )}
          <FaqSection heading="Questions visitors ask" faqs={page.faqs} />
          <p className="mt-4 flex max-w-5xl gap-3 rounded-2xl bg-surface p-4 text-sm text-muted">
            <Info size={18} className="mt-0.5 shrink-0" />
            <span>
              This is general information. Your dentist will advise on what is right for you after
              an examination.{' '}
              <Link to="/medical-disclaimer" className="font-semibold text-link underline">
                Medical disclaimer
              </Link>
            </span>
          </p>
        </article>

        <aside className="space-y-8 lg:sticky lg:top-28 lg:self-start">
          <LinkList
            title="Our clinics"
            links={branches.map((branch) => ({ label: branch.shortName, href: branch.path }))}
          />
          <LinkList
            title="For visitors"
            links={[
              ...(treatment
                ? [{ label: `More about ${treatment.name}`, href: treatmentHref(treatment.slug) }]
                : []),
              ...others.map((other) => ({ label: other.name, href: `/${other.slug}` })),
            ]}
          />
        </aside>
      </div>
    </>
  );
}

function LinkList({
  title,
  links,
}: {
  title: string;
  links: Array<{ label: string; href: string }>;
}) {
  return (
    <nav aria-label={title}>
      <h2 className="text-lg font-bold">{title}</h2>
      <ul className="mt-2 divide-y divide-neutral-200 border-y border-neutral-200">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              to={link.href}
              prefetch="intent"
              viewTransition
              className="flex min-h-12 items-center justify-between gap-3 font-semibold hover:text-primary-700"
            >
              {link.label}
              <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-neutral-500" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
