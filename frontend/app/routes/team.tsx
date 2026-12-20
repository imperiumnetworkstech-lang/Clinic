import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '../components/PageHeader';
import { TeamGrid } from '../components/TeamGrid';
import { pageMeta } from '../lib/seo';
import { button, container } from '../lib/ui';

export function meta() {
  return pageMeta({
    title: 'Our Team | Dentists at Expressions Dental Clinic, Goa',
    description:
      'Meet the dentists at Expressions Dental Clinic in Mapusa and Candolim, Goa, including specialists in root canals, implants, braces and children’s dentistry.',
    path: '/team',
  });
}

export default function Team() {
  return (
    <>
      <PageHeader
        crumbs={[{ name: 'Our team', path: '/team' }]}
        title="Meet our team"
        intro="Gentle, thorough and easy to talk to, from your first visit onwards."
      />

      <section aria-label="Our dentists" className={`${container} py-12 md:py-20`}>
        <TeamGrid heading="h2" />
      </section>

      <section className="bg-surface py-16 md:py-20">
        <div className={`${container} text-center`}>
          <h2 className="text-[clamp(1.75rem,1.3rem+1.6vw,2.6rem)] font-bold">
            Come and say hello
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-muted">
            Book a visit and we’ll explain your options before any treatment begins.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/book" prefetch="intent" viewTransition className={button.primary}>
              Book an appointment
              <ArrowRight size={18} />
            </Link>
            <Link to="/gallery" prefetch="intent" viewTransition className={button.secondary}>
              See our work
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
