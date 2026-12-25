import { revealDelay } from '../lib/reveal';
import { useSite } from '../lib/site';
import { Picture } from './Picture';

/** Portraits with the name underneath. `compact` is one small row, which phones swipe sideways. */
export function TeamGrid({
  heading: Heading,
  compact = false,
}: {
  heading: 'h2' | 'h3';
  compact?: boolean;
}) {
  const { team } = useSite();
  return (
    <ul
      aria-label="Our dentists"
      tabIndex={compact ? 0 : undefined}
      className={
        compact
          ? '-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto [scrollbar-width:none] px-4 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:gap-5 lg:overflow-visible lg:px-0'
          : 'grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 lg:gap-y-10'
      }
    >
      {team.map(({ id, name, role, detail, photo }, index) => (
        <li
          key={id}
          data-reveal
          style={revealDelay(index)}
          className={compact ? 'w-32 shrink-0 snap-start lg:w-auto lg:flex-1' : ''}
        >
          <Picture
            name={photo}
            alt={`${name}, ${role}, at Expressions Dental Clinic`}
            sizes={
              compact
                ? '(min-width: 1024px) 14vw, 128px'
                : '(min-width: 1024px) 280px, (min-width: 640px) 31vw, 46vw'
            }
            className="block overflow-hidden rounded-xl bg-neutral-100"
            imgClassName={`w-full object-cover object-top ${compact ? 'aspect-square' : 'aspect-[4/5]'}`}
          />
          <Heading
            className={`mt-3 leading-snug font-bold ${compact ? 'text-[0.95rem]' : 'text-lg'}`}
          >
            {name}
          </Heading>
          <p className={`mt-0.5 leading-snug text-muted ${compact ? 'text-sm' : ''}`}>{role}</p>
          {detail && !compact ? <p className="text-muted">{detail}</p> : null}
        </li>
      ))}
    </ul>
  );
}
