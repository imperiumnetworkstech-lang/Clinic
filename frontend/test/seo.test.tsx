import { describe, expect, it } from 'vitest';
import { branchOf } from '../app/lib/analytics';
import { posts } from '../app/lib/blog';
import { branchPages, visitorPages } from '../app/lib/local-pages.server';
import { withoutTrailingSlash } from '../app/lib/redirects';
import { dentistSchema, personSchemas } from '../app/lib/seo';
import { buildSite } from '../app/lib/site';
import { getTreatment, treatments } from '../app/lib/treatments';

const site = buildSite({});
const pages = [...branchPages, ...visitorPages];
const textOf = (page: (typeof pages)[number]) => [
  page.intro,
  ...page.sections.flatMap((section) => [
    ...(section.paragraphs ?? []),
    ...(section.list ?? []),
    ...(section.steps ?? []).map((step) => step.text),
  ]),
  ...page.faqs.flatMap((faq) => [faq.q, faq.a]),
];

describe('page titles and descriptions', () => {
  const all = [...pages, ...posts, ...treatments];
  it.each(all.map((page) => [page.slug, page] as const))('%s fits in Google', (_, page) => {
    expect(page.metaTitle.length).toBeLessThanOrEqual(60);
    expect(page.metaDescription.length).toBeLessThanOrEqual(155);
  });

  it('are all different', () => {
    expect(new Set(all.map((page) => page.metaTitle)).size).toBe(all.length);
    expect(new Set(all.map((page) => page.metaDescription)).size).toBe(all.length);
  });
});

describe('branch and visitor pages', () => {
  it.each(branchPages.map((page) => [page.slug, page] as const))('%s has 500+ words', (_, page) => {
    expect(textOf(page).join(' ').split(/\s+/).length).toBeGreaterThanOrEqual(500);
  });

  it('never repeat a sentence of text on another page', () => {
    const all = pages.flatMap(textOf).filter((text) => text.split(' ').length > 6);
    expect(all.filter((text, index) => all.indexOf(text) !== index)).toEqual([]);
  });

  it('avoid superlatives, guarantees and unanswered placeholders', () => {
    const text = JSON.stringify([...pages, ...posts.slice(3)]);
    expect(text).not.toMatch(/painless|pain-free|guarantee|world.class|100%|\[\[|PLACEHOLDER/i);
    expect(text).not.toMatch(/\bbest (dentist|clinic|dental)/i);
  });

  it('link only to treatments that exist', () => {
    for (const page of visitorPages) {
      if (page.treatment) expect(getTreatment(page.treatment)).toBeDefined();
    }
    for (const post of posts) {
      expect(post.relatedTreatments.every((slug) => getTreatment(slug))).toBe(true);
    }
  });
});

describe('structured data', () => {
  it('describes each clinic from confirmed facts only', () => {
    const candolim = JSON.stringify(dentistSchema(site, 'candolim'));
    expect(candolim).toContain('/dentist-candolim');
    // Candolim's hours aren't confirmed, and prices and ratings are never published.
    expect(candolim).not.toMatch(/openingHours|priceRange|aggregateRating|\[\[/i);
    expect(JSON.stringify(dentistSchema(site, 'mapusa'))).toContain('"opens":"10:00"');
  });

  it('gives a dentist a degree only when the page shows one', () => {
    const people = personSchemas(site);
    const degree = (name: string) => people.find((person) => person.name.includes(name));
    expect(degree('Santosh')).toHaveProperty('hasCredential.name', 'MDS');
    expect(degree('Sravani')).not.toHaveProperty('hasCredential');
  });
});

describe('one address per page', () => {
  it.each([
    ['/faq/', '/faq'],
    ['/treatments/dental-implants//', '/treatments/dental-implants'],
    ['//example.com/', '/example.com'],
  ])('%s → %s', (from, to) => {
    expect(withoutTrailingSlash(from)).toBe(to);
  });
});

describe('tracking by clinic', () => {
  it('reads the clinic around the link', () => {
    document.body.innerHTML =
      '<div data-branch="candolim"><a href="tel:1">a</a></div><a id="shared" href="tel:1">b</a>';
    expect(branchOf(document.querySelector('a') as Element)).toBe('candolim');
    expect(branchOf(document.querySelector('#shared') as Element)).toBe('both');
  });
});
