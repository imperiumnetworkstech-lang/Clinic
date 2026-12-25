import * as Dialog from '@radix-ui/react-dialog';
import {
  Clock,
  ExternalLink,
  HelpCircle,
  House,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Form, NavLink } from 'react-router';
import { cn } from '../../lib/cn';

const GROUPS = [
  {
    label: 'Clinic',
    links: [
      { to: '/admin', label: 'Overview', icon: LayoutDashboard },
      { to: '/admin/enquiries', label: 'Enquiries', icon: Inbox },
    ],
  },
  {
    label: 'Website',
    links: [
      { to: '/admin/home', label: 'Home page', icon: House },
      { to: '/admin/gallery', label: 'Gallery', icon: Images },
      { to: '/admin/team', label: 'Team', icon: Users },
      { to: '/admin/contact', label: 'Contact & hours', icon: Clock },
      { to: '/admin/faqs', label: 'FAQ', icon: HelpCircle },
    ],
  },
];

const item =
  'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 font-medium transition-colors';
const itemIdle = 'text-white/75 hover:bg-white/10 hover:text-white';

/** Page width beside the sidebar; the save bar lines up with it. */
export const adminContainer = 'w-full max-w-[1800px] px-4 sm:px-6 lg:px-10';

export const adminMeta = (title: string) => [
  { title: `${title} | Website admin` },
  { name: 'robots', content: 'noindex, nofollow' },
];

/** Admin pages hold private data: no browser or CDN may keep a copy. */
export const adminHeaders = () => ({ 'cache-control': 'no-store' });

/** The menu itself: always open beside the page on a computer, inside a drawer on a phone. */
function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex min-h-full flex-col px-4 pt-5 pb-[calc(1rem+env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-3 px-3">
        <img
          src="/images/brand/mark-192.png"
          alt=""
          width={40}
          height={40}
          className="rounded-lg"
        />
        <p className="leading-tight">
          <span className="block font-display font-bold">Expressions Dental</span>
          <span className="text-sm text-white/70">Website admin</span>
        </p>
      </div>
      <nav aria-label="Admin sections" className="mt-7 space-y-6">
        {GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 text-sm font-semibold text-white/60">{group.label}</p>
            <ul className="mt-1.5 space-y-1">
              {group.links.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={to === '/admin'}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(item, isActive ? 'bg-primary-600 font-semibold text-white' : itemIdle)
                    }
                  >
                    <Icon size={20} className="shrink-0" />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-auto pt-6">
        <div className="space-y-1 border-t border-white/15 pt-4">
          <a href="/" target="_blank" rel="noopener" className={cn(item, itemIdle)}>
            <ExternalLink size={20} className="shrink-0" />
            View website
          </a>
          <Form method="post" action="/admin/logout">
            <button type="submit" className={cn(item, itemIdle, 'cursor-pointer')}>
              <LogOut size={20} className="shrink-0" />
              Sign out
            </button>
          </Form>
        </div>
      </div>
    </div>
  );
}

/** Phones and tablets: a slim bar with a button that slides the menu in. */
function MobileBar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-neutral-200 bg-white px-2 sm:px-4 lg:hidden">
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger
          aria-label="Open menu"
          className="grid size-11 place-items-center rounded-lg hover:bg-neutral-100"
        >
          <Menu size={24} />
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="sheet-overlay fixed inset-0 z-50 bg-neutral-950/55" />
          <Dialog.Content
            aria-describedby={undefined}
            className="drawer-content fixed inset-y-0 left-0 z-50 w-[min(18rem,85vw)] overflow-y-auto bg-neutral-950 text-white shadow-2xl outline-none"
          >
            <Dialog.Title className="sr-only">Admin menu</Dialog.Title>
            <Dialog.Close
              aria-label="Close menu"
              className="absolute top-4 right-3 grid size-11 place-items-center rounded-lg text-white/75 hover:bg-white/10"
            >
              <X size={22} />
            </Dialog.Close>
            <Sidebar onNavigate={() => setOpen(false)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <span className="font-display font-bold">Website admin</span>
    </header>
  );
}

export function AdminFrame({
  title,
  intro,
  action,
  children,
}: {
  title: string;
  intro: string;
  /** The page's main buttons, such as "Add a dentist". */
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="admin-compact min-h-dvh bg-surface lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 overflow-y-auto bg-neutral-950 text-white lg:block">
        <Sidebar />
      </aside>
      <MobileBar />
      <main>
        <div className="border-b border-neutral-200 bg-white">
          <div
            className={`${adminContainer} flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between md:gap-8`}
          >
            <div>
              <h1 className="text-2xl font-bold">{title}</h1>
              <p className="mt-1 max-w-2xl text-muted">{intro}</p>
            </div>
            {action && (
              <div className="grid shrink-0 gap-2 min-[480px]:flex min-[480px]:flex-wrap">
                {action}
              </div>
            )}
          </div>
        </div>
        <div className={`${adminContainer} pt-6 pb-32 lg:pt-8`}>{children}</div>
      </main>
    </div>
  );
}
