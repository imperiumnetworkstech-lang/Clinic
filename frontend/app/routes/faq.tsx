import { JsonLd } from '../components/JsonLd';
import { PageHeader } from '../components/PageHeader';
import { Accordion } from '../components/ui/Accordion';
import { loadFaqs } from '../lib/content.server';
import { faqSchema, pageMeta } from '../lib/seo';
import { container } from '../lib/ui';
import type { Route } from './+types/faq';

export function meta() {
  return pageMeta({
    title: 'Dental FAQs | Expressions Dental Clinic, Goa',
    description:
      'Answers to common questions about check-ups, flossing, children’s teeth, X-rays, sensitivity, whitening and dental emergencies.',
    path: '/faq',
  });
}

export async function loader() {
  const faqs = await loadFaqs();
  return {
    faqs: faqs.map((faq) => ({
      id: faq.id,
      q: faq.question,
      paragraphs: faq.answer.split(/\n\s*\n/),
    })),
  };
}

export default function Faq({ loaderData }: Route.ComponentProps) {
  const { faqs } = loaderData;
  const half = Math.ceil(faqs.length / 2);
  return (
    <>
      <JsonLd data={faqSchema(faqs.map((faq) => ({ q: faq.q, a: faq.paragraphs.join(' ') })))} />
      <PageHeader
        crumbs={[{ name: 'FAQ', path: '/faq' }]}
        title="Frequently asked questions"
        intro="General dental questions our patients often ask. For advice about your own teeth, please book a check-up."
      />
      <section className={`${container} py-12 md:py-16`}>
        <h2 className="sr-only">Questions and answers</h2>
        <div className="grid items-start lg:grid-cols-2 lg:gap-x-16">
          {[faqs.slice(0, half), faqs.slice(half)].map((column, index) => (
            <Accordion
              key={column[0]?.id ?? index}
              className={index === 1 ? 'border-t-0 lg:border-t' : ''}
              items={column.map((faq) => ({
                id: faq.id,
                title: faq.q,
                content: (
                  <div className="space-y-3">
                    {faq.paragraphs.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                ),
              }))}
            />
          ))}
        </div>
      </section>
    </>
  );
}
