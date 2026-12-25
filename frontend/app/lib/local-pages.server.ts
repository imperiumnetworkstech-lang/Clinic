import content from '../../../content/local-pages.json';
import type { BranchId } from './site';

/**
 * Branch pages and pages for visitors to Goa. Server only, so the text reaches the browser with
 * the page that needs it and never adds to the shared JavaScript.
 */
export interface PageSection {
  heading: string;
  paragraphs?: string[];
  list?: string[];
  steps?: Array<{ title: string; text: string }>;
  links?: Array<{ label: string; href: string }>;
}

interface LocalPage {
  slug: string;
  name: string;
  metaTitle: string;
  metaDescription: string;
  title: string;
  intro: string;
  /** The message a visitor's WhatsApp opens with. */
  whatsapp: string;
  sections: PageSection[];
  faqs: Array<{ q: string; a: string }>;
}

export interface BranchPage extends LocalPage {
  id: BranchId;
}

export interface VisitorPage extends LocalPage {
  /** The "What is the visit for?" choice on the booking form. */
  bookReason: string;
  /** The treatment this page is about, linking the two pages together. */
  treatment?: string;
  /** Shows the phone number before anything else. */
  urgent?: boolean;
}

export const branchPages = content.branches as BranchPage[];
export const visitorPages = content.visitorPages as VisitorPage[];

const slugOf = (request: Request) => new URL(request.url).pathname.split('/')[1];

export function branchPageFor(request: Request): BranchPage {
  const page = branchPages.find((entry) => entry.slug === slugOf(request));
  if (!page) throw new Response(null, { status: 404 });
  return page;
}

export function visitorPageFor(request: Request): VisitorPage {
  const page = visitorPages.find((entry) => entry.slug === slugOf(request));
  if (!page) throw new Response(null, { status: 404 });
  return page;
}

export function visitorPageForTreatment(treatment: string) {
  const page = visitorPages.find((entry) => entry.treatment === treatment);
  return page ? { name: page.name, href: `/${page.slug}` } : null;
}
