import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { button, container } from '../lib/ui';
import { TeamGrid } from './TeamGrid';
import { SectionHeading } from './ui/primitives';

export function TeamSection() {
  return (
    <section
      id="team"
      aria-labelledby="team-title"
      className="scroll-mt-20 bg-surface py-20 md:py-28"
    >
      <div className={container}>
        <div data-reveal className="mb-12">
          <SectionHeading
            id="team-title"
            align="center"
            kicker="Meet the dentists"
            title="Our team"
            intro="Gentle, thorough and easy to talk to, from your first visit onwards."
          />
        </div>
        <TeamGrid heading="h3" />
        <div className="mt-12 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/book" prefetch="intent" viewTransition className={button.primary}>
            Book a visit
            <ArrowRight size={18} />
          </Link>
          <Link to="/team" prefetch="intent" viewTransition className={button.secondary}>
            Meet our team
          </Link>
        </div>
      </div>
    </section>
  );
}
