import { revealDelay } from '../lib/reveal';
import { useSite } from '../lib/site';
import { Picture } from './Picture';

export function TeamGrid({ heading: Heading }: { heading: 'h2' | 'h3' }) {
  const { team } = useSite();
  return (
    <ul className="mx-auto flex flex-wrap justify-center gap-3 sm:max-w-2xl sm:gap-6 lg:max-w-none">
      {team.map(({ id, name, role, detail, photo }, index) => (
        <li
          key={id}
          data-reveal
          style={revealDelay(index)}
          className="group w-[calc(50%-0.375rem)] overflow-hidden rounded-2xl sm:w-[calc(50%-0.75rem)] sm:rounded-[1.75rem] lg:w-[calc((100%-4.5rem)/4)] bg-white shadow-[0_24px_48px_-28px_rgb(31_36_43/0.5)] ring-1 ring-neutral-200/70"
        >
          <div className="overflow-hidden">
            <Picture
              name={photo}
              alt={`${name}, ${role}, at Expressions Dental Clinic`}
              sizes="(min-width: 1024px) 280px, (min-width: 640px) 330px, 46vw"
              className="block"
              imgClassName="aspect-[3/4] w-full object-cover transition duration-700 group-hover:scale-[1.03]"
            />
          </div>
          <div className="px-2.5 py-4 text-center sm:px-4 sm:py-5">
            <Heading className="leading-snug font-bold sm:text-lg">{name}</Heading>
            <p className="mt-1 text-sm leading-snug font-medium text-primary-700 sm:text-base">
              {role}
            </p>
            {detail ? <p className="mt-0.5 text-sm text-muted sm:text-base">{detail}</p> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
