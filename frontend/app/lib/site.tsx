import { createContext, useContext, useMemo, type ReactNode } from 'react';
import clinicData from '../../../content/clinic.public.json';
import type { ImageName } from '../components/Picture';
import { clinic, primaryPhone as defaultPrimaryPhone, treatedCases } from './clinic';
import { galleryGroups as defaultGroups } from './gallery';
import { weeklyHours, type WeeklyHours } from './hours';

/**
 * What visitors see: the content bundled with the site, with the owner's edits from /admin
 * (stored in Firebase) laid on top. A section that was never edited keeps its bundled copy.
 */

/** A photo uploaded in /admin. Only these links and sizes are stored, never the photo itself. */
export interface UploadedPhoto {
  src: string;
  small: string;
  width: number;
  height: number;
}
export type SitePhoto = ImageName | UploadedPhoto;

export type BranchId = 'mapusa' | 'candolim';

export interface ContactEdits {
  mainPhone: string;
  otherPhone: string;
  whatsapp: string;
  email: string;
  facebook: string;
  youtube: string;
  twitter: string;
  instagram: string;
  branches: Record<BranchId, { address: string; hours: WeeklyHours | null }>;
}

/** A heading in the gallery. The owner can add, rename and reorder these. */
export interface GallerySection {
  id: string;
  title: string;
  blurb: string;
}

export interface GalleryItem {
  id: string;
  /** The section's id. */
  group: string;
  before: SitePhoto;
  after: SitePhoto;
  visible: boolean;
}

export interface GalleryEdits {
  sections: GallerySection[];
  items: GalleryItem[];
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  detail: string;
  photo: SitePhoto;
  visible: boolean;
}

export interface HomeEdits {
  notice: string;
  heading: string;
  headingAccent: string;
  intro: string;
  treatedCases: string;
  coverPhoto: SitePhoto;
  /** The bundled cover has its own phone crop; an uploaded cover is used on every screen. */
  coverPhonePhoto: SitePhoto;
  coverAlt: string;
  coverCaption: string;
  /** Replaces the consultation video on the second slide. */
  secondPhoto: UploadedPhoto | null;
  secondCaption: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface SiteEdits {
  contact?: ContactEdits;
  gallery?: GalleryEdits;
  team?: TeamMember[];
  home?: HomeEdits;
}

export type SectionKey = keyof SiteEdits | 'faqs';

const digits = (phone: string) => phone.replace(/\D/g, '');

/** "+919657061122" → "+91 96570 61122"; other countries' numbers are shown as entered. */
export function displayPhone(phone: string): string {
  const indian = phone.match(/^\+91(\d{5})(\d{5})$/);
  return indian ? `+91 ${indian[1]} ${indian[2]}` : phone;
}

const phoneLink = (phone: string) => ({ display: displayPhone(phone), href: `tel:${phone}` });

const DEFAULT_CONTACT: ContactEdits = {
  mainPhone: defaultPrimaryPhone.href.replace('tel:', ''),
  otherPhone:
    clinic.contact.phones.find((phone) => `tel:${phone.e164}` !== defaultPrimaryPhone.href)?.e164 ??
    '',
  whatsapp: clinic.contact.whatsapp,
  email: clinic.contact.email,
  facebook: clinic.social.facebook,
  youtube: clinic.social.youtube,
  twitter: clinic.social.twitter,
  instagram: '',
  branches: Object.fromEntries(
    clinicData.locations.map((location) => [
      location.id,
      {
        address:
          ('addressOnGoogle' in location && location.addressOnGoogle) || location.addressOnWebsite,
        hours: weeklyHours(location.id),
      },
    ]),
  ) as ContactEdits['branches'],
};

export const DEFAULT_SECTIONS: GallerySection[] = defaultGroups.map(({ id, title, blurb }) => ({
  id,
  title,
  blurb,
}));

const DEFAULT_GALLERY: GalleryEdits = {
  sections: DEFAULT_SECTIONS,
  items: defaultGroups.flatMap((group) =>
    group.cases.map((item) => ({ ...item, group: group.id, visible: true })),
  ),
};

/**
 * Names, photos and specialities supplied by the client from 2026-12-20 to 2026-12-24.
 * [[CLIENT TO PROVIDE: registration numbers, and the remaining doctors' photos]]
 */
const member = (photo: ImageName, name: string, role: string, detail = ''): TeamMember => ({
  id: photo,
  name,
  role,
  detail,
  photo,
  visible: true,
});
const DEFAULT_TEAM: TeamMember[] = [
  member(
    'dentist-portrait-2',
    'Dr. Sandeep Rajalbandi',
    'Root canal specialist and cosmetic dentist',
  ),
  member(
    'dentist-portrait-1',
    'Dr. Santosh Rajalbandi',
    'MDS, Prosthodontist and implant specialist',
  ),
  member('team-deepa', 'Dr. Deepa Rajalbandi', 'MDS, Oral and maxillofacial pathologist'),
  member('team-sravani', 'Dr. Sravani Rajalbandi', 'Dental surgeon'),
  member('team-priya', 'Dr. Priya Bandiwadekar', 'Dental surgeon'),
  member('team-yshanna', 'Dr. Yshanna De Souza', 'Pediatric dentist'),
  member(
    'team-revanth',
    'Dr. Revanth S. Soonthodu',
    'Orthodontist',
    'Braces and Invisalign provider',
  ),
];

const DEFAULT_HOME: HomeEdits = {
  notice: '',
  heading: 'Gentle, modern dentistry for',
  headingAccent: 'the whole family',
  intro:
    'From check-ups and root canals to implants and smile makeovers, we explain every option clearly and treat you comfortably at our two clinics in North Goa.',
  treatedCases,
  coverPhoto: 'hero-dentists',
  coverPhonePhoto: 'hero-dentists-phone',
  coverAlt: 'Dr. Sandeep Rajalbandi and Dr. Santosh Rajalbandi smiling in blue scrubs',
  coverCaption: 'Meet your dentists',
  secondPhoto: null,
  secondCaption: '',
};

/** The owner's edits where there are any, otherwise the bundled content. Feeds the edit forms. */
export function withDefaults(edits: SiteEdits): Required<SiteEdits> {
  return {
    contact: edits.contact ?? DEFAULT_CONTACT,
    gallery: edits.gallery ?? DEFAULT_GALLERY,
    team: edits.team ?? DEFAULT_TEAM,
    home: edits.home ?? DEFAULT_HOME,
  };
}

/** Everything pages need, ready to display. */
export function buildSite(edits: SiteEdits) {
  const { contact, gallery, team, home } = withDefaults(edits);
  const primaryPhone = phoneLink(contact.mainPhone);
  const shown = gallery.items.filter((item) => item.visible);
  const galleryGroups = gallery.sections
    .map((section) => {
      const original = defaultGroups.find((group) => group.id === section.id);
      return {
        ...section,
        shortTitle: original?.title === section.title ? original.shortTitle : section.title,
        treatments: original?.treatments ?? [],
        cases: shown.filter((item) => item.group === section.id),
      };
    })
    .filter((group) => group.cases.length > 0);

  return {
    home,
    team: team.filter((entry) => entry.visible),
    primaryPhone,
    phones: contact.otherPhone ? [phoneLink(contact.otherPhone), primaryPhone] : [primaryPhone],
    email: contact.email,
    whatsappLink: (message: string) =>
      `https://wa.me/${digits(contact.whatsapp)}?text=${encodeURIComponent(message)}`,
    whatsappDisplay: displayPhone(contact.whatsapp),
    social: [
      { label: 'Facebook' as const, href: contact.facebook },
      { label: 'Instagram' as const, href: contact.instagram },
      { label: 'YouTube' as const, href: contact.youtube },
      { label: 'X (Twitter)' as const, href: contact.twitter },
    ].filter((entry) => entry.href),
    branches: clinicData.locations.map((location) => {
      const id = location.id as BranchId;
      return {
        id,
        shortName: id === 'mapusa' ? 'Duler, Mapusa' : 'Candolim',
        name: location.name,
        path: `/dentist-${id}`,
        geo: { lat: location.geo.lat, lng: location.geo.lng },
        address: contact.branches[id].address,
        hours: contact.branches[id].hours,
        directionsHref: `https://www.google.com/maps/search/?api=1&query=${location.geo.lat},${location.geo.lng}&query_place_id=${location.googlePlaceId}`,
      };
    }),
    galleryGroups,
    galleryCount: shown.length,
    /** One striking case from each of the first three groups, for the home page. */
    featuredCases: galleryGroups.slice(0, 3).flatMap((group) => {
      const [first] = group.cases;
      return first ? [{ ...first, title: group.title }] : [];
    }),
    /** The gallery group to preview on a treatment page, if one fits. */
    galleryGroupFor: (treatmentSlug: string) =>
      galleryGroups.find((group) => group.treatments.includes(treatmentSlug)),
  };
}

export type Site = ReturnType<typeof buildSite>;

const SiteContext = createContext<Site>(buildSite({}));

export function SiteProvider({ edits, children }: { edits: SiteEdits; children: ReactNode }) {
  const site = useMemo(() => buildSite(edits), [edits]);
  return <SiteContext.Provider value={site}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
