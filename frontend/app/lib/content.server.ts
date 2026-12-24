import clinicData from '../../../content/clinic.json';
import { posts, type BlogPost } from './blog';
import type { FaqItem } from './site';
import { loadEdits } from './site-store.server';

/** Blog articles, newest first. */
export function loadPosts(): BlogPost[] {
  return [...posts].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export const defaultFaqs: FaqItem[] = clinicData.faqs.map((faq, index) => ({
  id: `faq-${index + 1}`,
  question: faq.question,
  answer: faq.answerParagraphs.join('\n\n'),
}));

/** The owner's questions from /admin, or the ones bundled with the site. */
export async function loadFaqs(): Promise<FaqItem[]> {
  return (await loadEdits()).faqs ?? defaultFaqs;
}
