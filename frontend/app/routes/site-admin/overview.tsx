import {
  ArrowRight,
  Clock,
  HelpCircle,
  ImageUp,
  Images,
  Inbox,
  Megaphone,
  Users,
} from 'lucide-react';
import { Link } from 'react-router';
import { AdminFrame, adminHeaders, adminMeta } from '../../components/site-admin/AdminFrame';
import { listCard } from '../../components/site-admin/editor';
import { Badge, IconTile } from '../../components/ui/primitives';
import { requireAdmin } from '../../lib/admin-auth.server';
import { cn } from '../../lib/cn';
import { defaultFaqs } from '../../lib/content.server';
import { received, STATUS } from '../../lib/enquiries';
import { countNew, listEnquiries } from '../../lib/enquiries.server';
import { buildSite } from '../../lib/site';
import { readEdits } from '../../lib/site-store.server';
import { reasonLabel } from '../../lib/treatments';
import type { Route } from './+types/overview';

export const meta = () => adminMeta('Overview');
export const headers = adminHeaders;

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const [newEnquiries, latest, edits] = await Promise.all([
    countNew(),
    listEnquiries(5),
    readEdits(),
  ]);
  const site = buildSite(edits);
  return {
    newEnquiries,
    latest: latest.map(({ id, name, reason, status, createdAt }) => ({
      id,
      name,
      reason,
      status,
      createdAt,
    })),
    results: site.galleryCount,
    team: site.team.length,
    questions: (edits.faqs ?? defaultFaqs).length,
    notice: site.home.notice,
  };
}

const SHORTCUTS = [
  { to: '/admin/gallery?add', icon: Images, label: 'Add before and after photos' },
  { to: '/admin/home', icon: ImageUp, label: 'Change the hero images' },
  { to: '/admin/home', icon: Megaphone, label: 'Show a notice to visitors' },
  { to: '/admin/contact', icon: Clock, label: 'Update opening hours' },
  { to: '/admin/team', icon: Users, label: 'Add or edit a dentist' },
];

export default function Overview({ loaderData }: Route.ComponentProps) {
  const { newEnquiries, latest, results, team, questions, notice } = loaderData;
  const stats = [
    { to: '/admin/enquiries', icon: Inbox, value: newEnquiries, label: 'New enquiries' },
    { to: '/admin/gallery', icon: Images, value: results, label: 'Before and after results' },
    { to: '/admin/team', icon: Users, value: team, label: 'Dentists on the website' },
    { to: '/admin/faqs', icon: HelpCircle, value: questions, label: 'Questions answered' },
  ];
  return (
    <AdminFrame title="Overview" intro="What’s new, and what’s showing on your website.">
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map((stat) => (
          <li key={stat.to}>
            <Link
              to={stat.to}
              className={`${listCard} flex h-full flex-col gap-3 transition hover:ring-primary-300 sm:flex-row sm:items-center sm:gap-4 sm:p-5`}
            >
              <IconTile icon={stat.icon} />
              <span>
                <span className="block font-display text-3xl leading-none font-bold tabular-nums">
                  {stat.value}
                </span>
                <span className="mt-1.5 block text-sm text-muted">{stat.label}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {notice && (
        <p className="mt-4 flex items-start gap-3 rounded-2xl bg-[#FFF5EA] px-5 py-4 text-[#6A4100]">
          <Megaphone size={20} className="mt-0.5 shrink-0" />
          <span>
            <strong>Notice showing on every page:</strong> {notice}
          </span>
        </p>
      )}

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="latest" className={cn(listCard, 'p-0')}>
          <div className="flex min-h-16 items-center justify-between gap-4 border-b border-neutral-200 px-5">
            <h2 id="latest" className="text-lg font-bold">
              Latest enquiries
            </h2>
            <Link
              to="/admin/enquiries"
              className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-link hover:underline"
            >
              See all
              <ArrowRight size={16} />
            </Link>
          </div>
          {latest.length ? (
            <ul className="divide-y divide-neutral-200">
              {latest.map((enquiry) => (
                <li
                  key={enquiry.id}
                  className="flex items-center justify-between gap-4 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{enquiry.name}</p>
                    <p className="text-sm text-muted">
                      {reasonLabel(enquiry.reason)} · {received(enquiry.createdAt)}
                    </p>
                  </div>
                  <Badge tone={STATUS[enquiry.status].tone}>{STATUS[enquiry.status].label}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-muted">
              No enquiries yet. Appointment requests from the website will appear here.
            </p>
          )}
        </section>

        <section aria-labelledby="shortcuts" className={cn(listCard, 'p-0')}>
          <h2
            id="shortcuts"
            className="flex min-h-16 items-center border-b border-neutral-200 px-5 text-lg font-bold"
          >
            Quick actions
          </h2>
          <ul className="p-2">
            {SHORTCUTS.map(({ to, icon: Icon, label }) => (
              <li key={label}>
                <Link
                  to={to}
                  className="group flex min-h-12 items-center gap-3 rounded-lg px-3 font-medium transition hover:bg-neutral-100"
                >
                  <Icon size={20} className="shrink-0 text-primary-600" />
                  <span className="flex-1">{label}</span>
                  <ArrowRight
                    size={16}
                    className="text-neutral-500 transition group-hover:translate-x-1"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AdminFrame>
  );
}
