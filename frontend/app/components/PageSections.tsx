import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { PageSection } from '../lib/local-pages.server';
import { Accordion } from './ui/Accordion';

export function TextSection({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="border-t border-neutral-200 py-9 first:border-t-0 first:pt-0">
      <h2 className="text-[clamp(1.4rem,1.2rem+0.8vw,1.85rem)] font-bold">{heading}</h2>
      <div className="mt-4 max-w-5xl space-y-4 text-[1.0625rem] leading-relaxed">{children}</div>
    </section>
  );
}

/** Long-form page text: paragraphs, bullet points, numbered steps and links, in that order. */
export function PageSections({ sections }: { sections: PageSection[] }) {
  return sections.map((section) => (
    <TextSection key={section.heading} heading={section.heading}>
      {section.list && (
        <ul className="grid gap-x-12 gap-y-2 pl-5 xl:grid-cols-2 [&>li]:list-disc [&>li]:marker:text-primary-500">
          {section.list.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      {section.steps && (
        <ol className="grid gap-x-12 gap-y-5 xl:grid-cols-2">
          {section.steps.map((step, index) => (
            <li key={step.title} className="flex gap-4">
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-50 font-bold text-primary-700"
              >
                {index + 1}
              </span>
              <div>
                <h3 className="font-bold">{step.title}</h3>
                <p className="mt-0.5 text-muted">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {section.paragraphs?.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      {section.links && (
        <ul className="flex flex-wrap gap-x-6">
          {section.links.map((link) => (
            <li key={link.href}>
              <Link
                to={link.href}
                prefetch="intent"
                viewTransition
                className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-link hover:underline"
              >
                {link.label}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </TextSection>
  ));
}

export function FaqSection({
  heading,
  faqs,
}: {
  heading: string;
  faqs: Array<{ q: string; a: string }>;
}) {
  return (
    <TextSection heading={heading}>
      <Accordion
        items={faqs.map((faq, index) => ({ id: `faq-${index}`, title: faq.q, content: faq.a }))}
      />
    </TextSection>
  );
}
