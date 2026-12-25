import { normalisePhone } from '@edc/shared';
import { z } from 'zod';
import manifest from './images.generated.json';
import type { ImageName } from '../components/Picture';
import { DAYS } from './hours';
import { DEFAULT_SECTIONS, type FaqItem, type SiteEdits } from './site';

/** Checks every edit from /admin before it is stored, and again when it is read back. */

const text = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters`);
const required = (label: string, max: number) => text(max).min(1, `${label} can’t be empty`);

const phone = z
  .string()
  .trim()
  .transform(normalisePhone)
  .refine((value) => /^\+[1-9]\d{7,14}$/.test(value), 'Enter a valid phone number');
const optionalPhone = z.union([z.literal(''), phone]);

/** Only https links, so a "javascript:" address can never reach the page. */
const link = z.union([
  z.literal(''),
  z.url({ protocol: /^https$/, error: 'Paste the full link, starting with https://' }).max(300),
]);

const mediaPath = z.string().regex(/^\/media\/[a-f0-9]{32}\.(webp|jpg)$/);
const uploaded = z.object({
  src: mediaPath,
  small: mediaPath,
  width: z.number().int().min(1).max(4000),
  height: z.number().int().min(1).max(4000),
});
const photo = z.union([
  z.custom<ImageName>((value) => typeof value === 'string' && Object.hasOwn(manifest, value)),
  uploaded,
]);

const id = z.string().regex(/^[\w-]{1,60}$/);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Choose a time');
const day = z
  .array(
    z
      .object({ open: time, close: time })
      .refine((value) => value.close > value.open, 'Closing time must be after opening time'),
  )
  .max(3);
const hours = z.object(
  Object.fromEntries(DAYS.map((name) => [name, day])) as Record<(typeof DAYS)[number], typeof day>,
);
const branch = z.object({ address: required('The address', 300), hours: hours.nullable() });

const uniqueIds = (items: Array<{ id: string }>) =>
  new Set(items.map((item) => item.id)).size === items.length;

export const sectionSchemas = {
  contact: z.object({
    mainPhone: phone,
    otherPhone: optionalPhone,
    whatsapp: phone,
    email: z.email('Enter a valid email address').max(254),
    facebook: link,
    youtube: link,
    twitter: link,
    instagram: link,
    branches: z.object({ mapusa: branch, candolim: branch }),
  }),
  gallery: z.preprocess(
    // Saved before sections could be edited: a plain list of results.
    (value) => (Array.isArray(value) ? { sections: DEFAULT_SECTIONS, items: value } : value),
    z
      .object({
        sections: z
          .array(z.object({ id, title: required('The section name', 40), blurb: text(140) }))
          .max(20, 'The gallery can have 20 sections')
          .refine(uniqueIds, 'Two sections have the same number'),
        items: z
          .array(z.object({ id, group: id, before: photo, after: photo, visible: z.boolean() }))
          .max(200, 'The gallery can hold 200 results')
          .refine(uniqueIds, 'Two results have the same number'),
      })
      .refine(
        ({ sections, items }) =>
          items.every((item) => sections.some((section) => section.id === item.group)),
        'Every result needs a section',
      ),
  ),
  team: z
    .array(
      z.object({
        id,
        name: required('The name', 80),
        role: required('The role', 100),
        detail: text(100),
        photo,
        visible: z.boolean(),
      }),
    )
    .max(40)
    .refine(uniqueIds, 'Two people have the same number'),
  home: z
    .object({
      notice: text(160),
      heading: required('The heading', 60),
      headingAccent: text(40),
      intro: required('The introduction', 260),
      treatedCases: required('Treated cases', 20),
      coverPhoto: photo,
      coverPhonePhoto: photo,
      coverAlt: required('The photo description', 160),
      coverCaption: required('The caption', 60),
      // Defaults keep edits that were saved before the second slide could be changed.
      secondPhoto: uploaded.nullable().default(null),
      secondCaption: text(60).default(''),
    })
    .refine(
      (home) => !home.secondPhoto || home.secondCaption !== '',
      'Write a caption for the second image',
    ),
  faqs: z
    .array(
      z.object({
        id,
        question: required('The question', 200),
        answer: required('The answer', 2000),
      }),
    )
    .max(60)
    .refine(uniqueIds, 'Two questions have the same number'),
} satisfies { [K in keyof Required<SiteEdits>]: z.ZodType<SiteEdits[K]> } & {
  faqs: z.ZodType<FaqItem[]>;
};

export type SectionName = keyof typeof sectionSchemas;
export const isSection = (value: string | undefined): value is SectionName =>
  value !== undefined && Object.hasOwn(sectionSchemas, value);
