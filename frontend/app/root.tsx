import '@fontsource-variable/plus-jakarta-sans';
import jakartaLatin from '@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2?url';
import { useEffect, type ReactNode } from 'react';
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  redirect,
  Scripts,
  ScrollRestoration,
  useLocation,
  useRouteLoaderData,
} from 'react-router';
import type { Route } from './+types/root';
import './app.css';
import { BottomTabBar } from './components/BottomTabBar';
import { ConsentBanner } from './components/ConsentBanner';
import { InstallPrompt } from './components/InstallPrompt';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { ACCESSIBILITY_BOOT_SCRIPT } from './lib/accessibility';
import { buildSite, SiteProvider, useSite, type SiteEdits } from './lib/site';
import { loadEdits } from './lib/site-store.server';
import { useAnalytics } from './lib/analytics';
import { withoutTrailingSlash } from './lib/redirects';
import { registerServiceWorker } from './lib/pwa';
import { button, container } from './lib/ui';

/**
 * Preload the heading font so it downloads alongside the stylesheet instead of after it:
 * the page heading is the largest paint and waits on it. Body text uses the device's own
 * system font, which needs no download at all.
 */
export const links: Route.LinksFunction = () => [
  {
    rel: 'preload',
    as: 'font',
    type: 'font/woff2',
    href: jakartaLatin,
    crossOrigin: 'anonymous' as const,
  },
];

/** The owner's edits. An unedited site sends nothing extra to the browser. */
export async function loader({ request }: Route.LoaderArgs) {
  const { pathname, search } = new URL(request.url);
  if (pathname !== '/' && pathname.endsWith('/')) {
    throw redirect(`${withoutTrailingSlash(pathname)}${search}`, 301);
  }
  const { contact, gallery, home, team } = await loadEdits();
  return { contact, gallery, home, team };
}

/** Loaded once per visit: moving between pages doesn't ask the server again. */
export const shouldRevalidate = () => false;

function Notice() {
  const { notice } = useSite().home;
  if (!notice) return null;
  return (
    <p className="bg-primary-700 px-4 py-2.5 text-center text-[0.95rem] font-semibold text-white">
      {notice}
    </p>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#ffffff" />
        <link rel="icon" href="/images/brand/favicon-48.png" sizes="48x48" />
        <link rel="apple-touch-icon" href="/images/brand/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Expressions" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        {/* Applies saved text-size / contrast before first paint (no flash). */}
        <script dangerouslySetInnerHTML={{ __html: ACCESSIBILITY_BOOT_SCRIPT }} />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App({ loaderData }: Route.ComponentProps) {
  useEffect(registerServiceWorker, []);
  useAnalytics();
  const { pathname } = useLocation();

  // The admin area has its own minimal layout: no public header, tab bar or prompts.
  if (pathname.startsWith('/admin')) return <Outlet />;

  return (
    <SiteProvider edits={loaderData}>
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-white px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Notice />
      <SiteHeader />
      <main id="main" className="overflow-x-clip">
        <Outlet />
      </main>
      <SiteFooter />
      <BottomTabBar />
      <InstallPrompt />
      <ConsentBanner />
    </SiteProvider>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  // Undefined when the site's own data is what failed to load.
  const { primaryPhone } = buildSite((useRouteLoaderData('root') as SiteEdits | undefined) ?? {});
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main className={`${container} py-24 text-center`}>
      <title>{notFound ? 'Page not found | Expressions Dental Clinic' : 'Error'}</title>
      <meta name="robots" content="noindex" />
      <h1 className="text-4xl font-bold">{notFound ? 'Page not found' : 'Something went wrong'}</h1>
      <p className="mx-auto mt-4 max-w-md text-muted">
        {notFound
          ? 'The page you were looking for has moved or no longer exists.'
          : 'Please try again in a moment.'}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <a href="/" className={button.primary}>
          Go to the home page
        </a>
        <a href={primaryPhone.href} className={button.secondary}>
          Call {primaryPhone.display}
        </a>
      </div>
    </main>
  );
}
