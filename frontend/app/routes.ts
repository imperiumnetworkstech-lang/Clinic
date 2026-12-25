import { index, route, type RouteConfig } from '@react-router/dev/routes';
import localPages from '../../content/local-pages.json';

const devOnly =
  process.env.NODE_ENV === 'production' ? [] : [route('__ui', 'routes/dev.ui-gallery.tsx')];

export default [
  index('routes/home.tsx'),
  route('book', 'routes/book.tsx'),
  route('book/find-reference', 'routes/find-reference.ts'),
  route('treatments', 'routes/treatments.tsx'),
  route('treatments/:slug', 'routes/treatment.tsx'),
  route('gallery', 'routes/gallery.tsx'),
  route('about', 'routes/about.tsx'),
  route('team', 'routes/team.tsx'),
  route('contact', 'routes/contact.tsx'),
  ...localPages.branches.map(({ slug }) => route(slug, 'routes/branch.tsx', { id: slug })),
  ...localPages.visitorPages.map(({ slug }) => route(slug, 'routes/visitor.tsx', { id: slug })),
  route('faq', 'routes/faq.tsx'),
  route('reviews', 'routes/reviews.tsx'),
  route('international-patients', 'routes/international.tsx'),
  route('symptom-checker', 'routes/symptom-checker.tsx'),
  route('blog', 'routes/blog.tsx'),
  route('blog/:slug', 'routes/blog-post.tsx'),
  route('emergency-dentist-goa', 'routes/emergency.tsx'),
  route('privacy-policy', 'routes/privacy-policy.tsx'),
  route('medical-disclaimer', 'routes/medical-disclaimer.tsx'),
  route('admin/login', 'routes/site-admin/login.tsx'),
  route('admin/logout', 'routes/site-admin/logout.ts'),
  route('admin', 'routes/site-admin/overview.tsx'),
  route('admin/enquiries', 'routes/site-admin/enquiries.tsx'),
  route('admin/gallery', 'routes/site-admin/gallery.tsx'),
  route('admin/team', 'routes/site-admin/team.tsx'),
  route('admin/home', 'routes/site-admin/home.tsx'),
  route('admin/contact', 'routes/site-admin/contact.tsx'),
  route('admin/faqs', 'routes/site-admin/faqs.tsx'),
  route('admin/save/:section', 'routes/site-admin/save.ts'),
  route('admin/upload', 'routes/site-admin/upload.ts'),
  route('media/:name', 'routes/media.ts'),
  route('sitemap.xml', 'routes/sitemap.ts'),
  route('robots.txt', 'routes/robots.ts'),
  ...devOnly,
  route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig;
