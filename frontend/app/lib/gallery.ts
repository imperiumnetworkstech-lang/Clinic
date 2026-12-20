import type { ImageName } from '../components/Picture';

/**
 * Before/after gallery. Photos come from scripts/mask-smiles.mjs, which hides patients' eyes.
 *
 * Cases are grouped by the change that can be seen in the photos, not by the procedure used:
 * [[CLIENT TO CONFIRM: the treatment each patient had, and that each gave written consent]].
 */
export type GalleryGroupId =
  'smile-makeovers' | 'missing-teeth' | 'full-smiles' | 'worn-teeth' | 'close-ups';

export interface GalleryCase {
  id: string;
  before: ImageName;
  after: ImageName;
}

export interface GalleryGroup {
  id: GalleryGroupId;
  title: string;
  /** One or two words, so the jump buttons stay on one line on phones. */
  shortTitle: string;
  blurb: string;
  /** Treatment pages that cover this kind of problem. */
  treatments: string[];
  cases: GalleryCase[];
}

const result = <Id extends string>(id: Id) => ({
  id,
  before: `result-${id}-before` as const,
  after: `result-${id}-after` as const,
});

export const galleryGroups: GalleryGroup[] = [
  {
    id: 'smile-makeovers',
    title: 'Smile makeovers',
    shortTitle: 'Makeovers',
    blurb: 'Brighter, more even smiles that still look natural.',
    treatments: ['smile-designing', 'laminate-veneers'],
    cases: [
      result('22'),
      result('15'),
      result('09'),
      result('10'),
      result('11'),
      result('12'),
      result('34'),
      result('07'),
      result('08'),
      result('13'),
      result('19'),
      result('05'),
      result('25'),
      result('31'),
      result('27'),
    ],
  },
  {
    id: 'missing-teeth',
    title: 'Gaps and missing teeth',
    shortTitle: 'Missing teeth',
    blurb: 'Gaps filled so patients can smile and chew with confidence.',
    treatments: ['dental-implants'],
    cases: [result('30'), result('18'), result('06'), result('03'), result('01')],
  },
  {
    id: 'full-smiles',
    title: 'A full set of teeth again',
    shortTitle: 'Full smiles',
    blurb: 'For patients who had lost most or all of their visible teeth.',
    treatments: ['dentures', 'dental-implants'],
    cases: [result('26'), result('24'), result('23')],
  },
  {
    id: 'worn-teeth',
    title: 'Worn and chipped teeth',
    shortTitle: 'Worn teeth',
    blurb: 'Teeth rebuilt to a healthy shape, size and colour.',
    treatments: ['dental-crowns', 'ceramic-crowns', 'cad-cam-crowns'],
    cases: [result('14'), result('17'), result('02'), result('04')],
  },
  {
    id: 'close-ups',
    title: 'The detail, up close',
    shortTitle: 'Close-ups',
    blurb: 'A closer look at shape, colour and fit.',
    treatments: ['dental-crowns', 'ceramic-crowns'],
    cases: [
      result('16'),
      result('20'),
      result('21'),
      result('29'),
      result('28'),
      result('32'),
      result('33'),
    ],
  },
];

export const galleryCount = galleryGroups.reduce((total, group) => total + group.cases.length, 0);

/** One striking case from each of the first three groups, for the home page. */
export const featuredCases = galleryGroups.slice(0, 3).flatMap((group) => {
  const [first] = group.cases;
  return first ? [{ ...first, title: group.title }] : [];
});

/** The gallery group to preview on a treatment page, if one fits. */
export function galleryGroupFor(treatmentSlug: string): GalleryGroup | undefined {
  return galleryGroups.find((group) => group.treatments.includes(treatmentSlug));
}
