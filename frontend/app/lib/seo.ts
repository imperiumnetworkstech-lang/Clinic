import clinicData from '../../../content/clinic.public.json';
import { DAYS } from './hours';
import type { BranchId, Site } from './site';

/**
 * Canonical site URL. Set VITE_SITE_URL per environment; defaults to the clinic's domain so
 * canonicals never point at temporary preview URLs.
 */
export const SITE_URL = (
  import.meta.env.VITE_SITE_URL || 'https://expressionsdentalclinic.com'
).replace(/\/+$/, '');

/** Search engines may index only when this is explicitly switched on at launch. */
export const SITE_INDEXABLE = import.meta.env.VITE_SITE_INDEXABLE === 'true';

export const absoluteUrl = (path: string) => `${SITE_URL}${path === '/' ? '' : path}`;

const DEFAULT_IMAGE = '/images/brand/og-default.jpg';

interface PageMeta {
  title: string;
  description: string;
  path: string;
  image?: string;
  noindex?: boolean;
}

/** Title, description, canonical, Open Graph and Twitter tags for a page. */
export function pageMeta({ title, description, path, image = DEFAULT_IMAGE, noindex }: PageMeta) {
  const url = absoluteUrl(path);
  const imageUrl = image.startsWith('http') ? image : absoluteUrl(image);
  return [
    { title },
    { name: 'description', content: description },
    { tagName: 'link', rel: 'canonical', href: url },
    // Language alternates: English (India) today; Hindi/Konkani versions slot in here later.
    { tagName: 'link', rel: 'alternate', hrefLang: 'en-IN', href: url },
    { tagName: 'link', rel: 'alternate', hrefLang: 'x-default', href: url },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: clinicData.clinic.name },
    { property: 'og:locale', content: 'en_IN' },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    { property: 'og:image', content: imageUrl },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { property: 'og:image:alt', content: clinicData.clinic.name },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: imageUrl },
    { name: 'robots', content: noindex || !SITE_INDEXABLE ? 'noindex, nofollow' : 'index, follow' },
  ];
}

/* ------------------------------------------------------------------ JSON-LD builders */

const ORG_ID = `${SITE_URL}/#organization`;

const DAY_SCHEMA: Record<(typeof DAYS)[number], string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

const telephone = (phone: Site['primaryPhone']) => phone.href.replace('tel:', '');

export function organizationSchema(site: Site) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORG_ID,
    name: clinicData.clinic.name,
    url: SITE_URL,
    logo: absoluteUrl('/images/brand/mark-512.png'),
    email: site.email,
    telephone: site.phones.map(telephone),
    sameAs: site.social.map((entry) => entry.href),
  };
}

/** A photo of each clinic. */
const BRANCH_IMAGE: Record<string, string> = {
  mapusa: '/images/opt/photo-42-900.webp',
  candolim: '/images/opt/clinic-tour-poster-720.webp',
};

const dentistId = (branchId: string) => `${SITE_URL}/#${branchId}`;

/**
 * One Dentist entity per branch. Ratings are deliberately absent: Google disallows self-serving
 * review markup and we never publish an AggregateRating. priceRange waits for the clinic
 * (PLACEHOLDERS.md).
 */
export function dentistSchema(site: Site, branchId: BranchId) {
  const location = clinicData.locations.find((entry) => entry.id === branchId);
  const branch = site.branches.find((entry) => entry.id === branchId);
  if (!location || !branch) return {};
  const { hours } = branch;
  const googleProfile = `https://www.google.com/maps/place/?q=place_id:${location.googlePlaceId}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'Dentist',
    '@id': dentistId(location.id),
    name: location.name,
    parentOrganization: { '@id': ORG_ID },
    url: absoluteUrl(branch.path),
    image: absoluteUrl(BRANCH_IMAGE[location.id] ?? DEFAULT_IMAGE),
    telephone: telephone(site.primaryPhone),
    email: site.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: branch.address,
      addressLocality: location.locality,
      addressRegion: location.region,
      ...(location.postalCode ? { postalCode: location.postalCode } : {}),
      addressCountry: location.country,
    },
    geo: { '@type': 'GeoCoordinates', latitude: location.geo.lat, longitude: location.geo.lng },
    hasMap: branch.directionsHref,
    areaServed: location.areaServed.map((name) => ({ '@type': 'Place', name: `${name}, Goa` })),
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'appointments',
      telephone: telephone(site.primaryPhone),
      availableLanguage: clinicData.languagesSpoken.confirmed,
    },
    sameAs: [googleProfile, ...site.social.map((entry) => entry.href)],
    ...(hours
      ? {
          openingHoursSpecification: DAYS.flatMap((day) =>
            hours[day].map((interval) => ({
              '@type': 'OpeningHoursSpecification',
              dayOfWeek: DAY_SCHEMA[day],
              opens: interval.open,
              closes: interval.close,
            })),
          ),
        }
      : {}),
  };
}

export const dentistSchemas = (site: Site) =>
  site.branches.map((branch) => dentistSchema(site, branch.id));

/** The dentists shown on the page. A degree is included only when their role line states it. */
export function personSchemas(site: Site) {
  return site.team.map((person) => {
    const degree = person.role.match(/\b(MDS|BDS)\b/)?.[1];
    return {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: person.name,
      jobTitle: person.role.replace(/^(MDS|BDS),\s*/, ''),
      worksFor: { '@id': ORG_ID },
      url: absoluteUrl('/team'),
      ...(degree
        ? {
            hasCredential: {
              '@type': 'EducationalOccupationalCredential',
              credentialCategory: 'degree',
              name: degree,
            },
          }
        : {}),
    };
  });
}

export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: clinicData.clinic.name,
    url: SITE_URL,
    publisher: { '@id': ORG_ID },
    inLanguage: 'en-IN',
  };
}

export function breadcrumbSchema(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqSchema(faqs: Array<{ q: string; a: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: { '@type': 'Answer', text: faq.a },
    })),
  };
}

export function serviceSchema(service: { name: string; description: string; path: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.name,
    serviceType: service.name,
    description: service.description,
    url: absoluteUrl(service.path),
    areaServed: { '@type': 'Place', name: 'North Goa, India' },
    provider: clinicData.locations.map((location) => ({
      '@type': 'Dentist',
      '@id': dentistId(location.id),
      name: location.name,
    })),
  };
}

export function articleSchema(post: {
  slug: string;
  title: string;
  metaDescription: string;
  publishedAt: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.metaDescription,
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    mainEntityOfPage: absoluteUrl(`/blog/${post.slug}`),
    image: absoluteUrl(DEFAULT_IMAGE),
    author: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    inLanguage: 'en-IN',
  };
}
