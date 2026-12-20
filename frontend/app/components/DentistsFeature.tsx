import { ArrowRight, MessageCircleQuestion, Search, Sparkles } from 'lucide-react';
import { Link } from 'react-router';
import { revealDelay } from '../lib/reveal';
import { button, container } from '../lib/ui';
import { Picture } from './Picture';
import { SectionHeading } from './ui/primitives';

const APPROACH = [
  {
    icon: MessageCircleQuestion,
    title: 'Clear answers first',
    text: 'You see the problem and talk through your options before any treatment.',
  },
  {
    icon: Search,
    title: 'An eye for detail',
    text: 'Magnifying loupes help them see fine detail that is easy to miss.',
  },
  {
    icon: Sparkles,
    title: 'Everyday to advanced care',
    text: 'From check-ups and fillings to implants and complete smile makeovers.',
  },
];

const photo =
  'w-full rounded-[1.75rem] object-cover shadow-[0_24px_48px_-28px_rgb(31_36_43/0.5)] transition duration-700 group-hover:scale-[1.03]';

/**
 * The team, right after the hero. Names are left out at the client's request (2026-12-20).
 * [[CLIENT TO PROVIDE: photos of the other doctors, to add them here]]
 */
export function DentistsFeature() {
  return (
    <section id="dentists" aria-labelledby="dentists-title" className="bg-surface py-20 md:py-28">
      <div className={container}>
        <div data-reveal>
          <SectionHeading
            id="dentists-title"
            align="center"
            kicker="Meet the dentists"
            title="Our team"
            intro="Skilled hands and friendly faces. Gentle, thorough and easy to talk to, from your first visit onwards."
          />
        </div>

        {/* 3:4 + 4:3 + 3:4 photos in matching fractions, so all three line up at one height. */}
        <div className="mt-12 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-[9fr_16fr_9fr]">
          <div
            data-reveal="zoom"
            className="group col-span-2 overflow-hidden rounded-[1.75rem] lg:order-2 lg:col-span-1"
          >
            <Picture
              name="dentists-together"
              alt="The two dentists at Expressions Dental Clinic in blue scrubs, arms crossed and smiling"
              sizes="(min-width: 1024px) 550px, 92vw"
              className="block"
              imgClassName={`${photo} aspect-[4/3]`}
            />
          </div>
          <div data-reveal="left" className="group overflow-hidden rounded-[1.75rem] lg:order-1">
            <Picture
              name="dentist-portrait-2"
              alt="Dentist in blue scrubs, smiling with arms crossed"
              sizes="(min-width: 1024px) 310px, 45vw"
              className="block"
              imgClassName={`${photo} aspect-[3/4]`}
            />
          </div>
          <div data-reveal="right" className="group overflow-hidden rounded-[1.75rem] lg:order-3">
            <Picture
              name="dentist-portrait-1"
              alt="Dentist in light blue scrubs, smiling with arms crossed"
              sizes="(min-width: 1024px) 310px, 45vw"
              className="block"
              imgClassName={`${photo} aspect-[3/4]`}
            />
          </div>
        </div>

        <ul className="mt-12 grid gap-8 md:grid-cols-3">
          {APPROACH.map(({ icon: Icon, title, text }, index) => (
            <li key={title} data-reveal style={revealDelay(index)} className="flex gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-50 text-primary-600">
                <Icon size={22} aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-lg font-bold">{title}</h3>
                <p className="mt-1 text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-12 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/book" prefetch="intent" viewTransition className={button.primary}>
            Book a visit
            <ArrowRight size={18} />
          </Link>
          <Link to="/gallery" prefetch="intent" viewTransition className={button.secondary}>
            See their work
          </Link>
        </div>
      </div>
    </section>
  );
}
