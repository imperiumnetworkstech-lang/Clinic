import { revealDelay } from '../lib/reveal';
import { Picture, type ImageName } from './Picture';

/**
 * Names, photos and specialities supplied by the client on 2026-12-20.
 * [[CLIENT TO PROVIDE: registration numbers, and the remaining doctors' photos]]
 */
const TEAM: Array<{ name: string; role: string; detail?: string; photo: ImageName }> = [
  {
    name: 'Dr. Sandeep Rajalbandi',
    role: 'Root canal specialist and cosmetic dentist',
    photo: 'dentist-portrait-2',
  },
  {
    name: 'Dr. Santosh Rajalbandi',
    role: 'MDS, Prosthodontist and implant specialist',
    photo: 'dentist-portrait-1',
  },
  {
    name: 'Dr. Deepa Rajalbandi',
    role: 'MDS, Oral and maxillofacial pathologist',
    photo: 'team-deepa',
  },
  { name: 'Dr. Sravani Rajalbandi', role: 'Dental surgeon', photo: 'team-sravani' },
  { name: 'Dr. Yshanna De Souza', role: 'Pediatric dentist', photo: 'team-yshanna' },
  {
    name: 'Dr. Revanth S. Soonthodu',
    role: 'Orthodontist',
    detail: 'Braces and Invisalign provider',
    photo: 'team-revanth',
  },
];

export function TeamGrid({ heading: Heading }: { heading: 'h2' | 'h3' }) {
  return (
    <ul className="mx-auto flex max-w-sm flex-wrap justify-center gap-6 sm:max-w-2xl lg:max-w-5xl">
      {TEAM.map(({ name, role, detail, photo }, index) => (
        <li
          key={name}
          data-reveal
          style={revealDelay(index)}
          className="group w-full overflow-hidden sm:w-[calc(50%-0.75rem)] lg:w-[calc((100%-3rem)/3)] rounded-[1.75rem] bg-white shadow-[0_24px_48px_-28px_rgb(31_36_43/0.5)] ring-1 ring-neutral-200/70"
        >
          <div className="overflow-hidden">
            <Picture
              name={photo}
              alt={`${name}, ${role}, at Expressions Dental Clinic`}
              sizes="(min-width: 1024px) 325px, (min-width: 640px) 330px, 92vw"
              className="block"
              imgClassName="aspect-[3/4] w-full object-cover transition duration-700 group-hover:scale-[1.03]"
            />
          </div>
          <div className="px-4 py-5 text-center">
            <Heading className="text-lg leading-snug font-bold">{name}</Heading>
            <p className="mt-1 font-medium text-primary-700">{role}</p>
            {detail ? <p className="mt-0.5 text-muted">{detail}</p> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
