import { ExternalLink, LogOut } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { Form, NavLink } from 'react-router';
import { cn } from '../../lib/cn';
import { container } from '../../lib/ui';
import { Button, buttonVariants } from '../ui/Button';

const SECTIONS = [
  { to: '/admin', label: 'Overview' },
  { to: '/admin/enquiries', label: 'Enquiries' },
  { to: '/admin/gallery', label: 'Gallery' },
  { to: '/admin/team', label: 'Team' },
  { to: '/admin/home', label: 'Home page' },
  { to: '/admin/contact', label: 'Contact & hours' },
  { to: '/admin/faqs', label: 'FAQ' },
];

export const adminMeta = (title: string) => [
  { title: `${title} | Website admin` },
  { name: 'robots', content: 'noindex, nofollow' },
];

/** Admin pages hold private data: no browser or CDN may keep a copy. */
export const adminHeaders = () => ({ 'cache-control': 'no-store' });

export function AdminFrame({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  const tabs = useRef<HTMLElement>(null);
  // On a phone the later tabs start off-screen; bring the open one into view.
  useEffect(() => {
    const current = tabs.current?.querySelector<HTMLElement>('[aria-current=page]');
    if (current) tabs.current?.scrollTo({ left: current.offsetLeft - 48 });
  }, []);
  return (
    <div className="min-h-dvh bg-surface">
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white">
        <div className={`${container} flex h-16 items-center justify-between gap-3`}>
          <div className="flex items-center gap-3">
            <img
              src="/images/brand/mark-192.png"
              alt=""
              width={36}
              height={36}
              className="rounded-lg"
            />
            <span className="font-display font-bold">Website admin</span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noopener"
              className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'hidden sm:flex')}
            >
              <ExternalLink size={16} />
              View website
            </a>
            <Form method="post" action="/admin/logout">
              <Button type="submit" variant="secondary" size="sm">
                <LogOut size={16} />
                Sign out
              </Button>
            </Form>
          </div>
        </div>
        <nav
          ref={tabs}
          aria-label="Admin sections"
          className={`${container} -mb-px flex relative overflow-x-auto`}
        >
          {SECTIONS.map((section) => (
            <NavLink
              key={section.to}
              to={section.to}
              end={section.to === '/admin'}
              className={({ isActive }) =>
                cn(
                  'flex min-h-12 shrink-0 items-center border-b-2 px-3 font-semibold transition',
                  isActive
                    ? 'border-primary-600 text-primary-700'
                    : 'border-transparent text-neutral-600 hover:text-neutral-950',
                )
              }
            >
              {section.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className={`${container} py-8 pb-32`}>
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        <p className="mt-1 max-w-2xl text-muted">{intro}</p>
        {children}
      </main>
    </div>
  );
}
