import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { container, moreLink } from '../lib/ui';
import { TeamGrid } from './TeamGrid';
import { SectionHeading } from './ui/primitives';

export function TeamSection() {
  return (
    <section
      id="team"
      aria-labelledby="team-title"
      className="scroll-mt-20 bg-surface py-12 md:py-16"
    >
      <div className={container}>
        <div data-reveal className="mb-6 flex items-center justify-between gap-4">
          <SectionHeading id="team-title" title="Our team" />
          <Link to="/team" prefetch="intent" viewTransition className={moreLink}>
            Meet our team
            <ArrowRight size={18} />
          </Link>
        </div>
        <TeamGrid heading="h3" compact />
      </div>
    </section>
  );
}
