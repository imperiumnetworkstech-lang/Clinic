import { ArrowRight, Clock, HelpCircle, House, Images, Inbox, Users } from 'lucide-react';
import { Link } from 'react-router';
import { AdminFrame, adminHeaders, adminMeta } from '../../components/site-admin/AdminFrame';
import { Badge, IconTile } from '../../components/ui/primitives';
import { requireAdmin } from '../../lib/admin-auth.server';
import { countNew } from '../../lib/enquiries.server';
import { buildSite } from '../../lib/site';
import { readEdits } from '../../lib/site-store.server';
import type { Route } from './+types/overview';

export const meta = () => adminMeta('Overview');
export const headers = adminHeaders;

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const [newEnquiries, edits] = await Promise.all([countNew(), readEdits()]);
  const site = buildSite(edits);
  return {
    newEnquiries,
    results: site.galleryCount,
    team: site.team.length,
    notice: site.home.notice,
  };
}

export default function Overview({ loaderData }: Route.ComponentProps) {
  const { newEnquiries, results, team, notice } = loaderData;
  const cards = [
    {
      to: '/admin/enquiries',
      icon: Inbox,
      title: 'Enquiries',
      text: newEnquiries ? `${newEnquiries} waiting for a reply` : 'All answered',
      badge: newEnquiries > 0,
    },
    {
      to: '/admin/gallery',
      icon: Images,
      title: 'Gallery',
      text: `${results} before and after results showing`,
    },
    { to: '/admin/team', icon: Users, title: 'Team', text: `${team} dentists showing` },
    {
      to: '/admin/home',
      icon: House,
      title: 'Home page',
      text: notice ? `Notice showing: “${notice}”` : 'Cover photo, heading and notice bar',
    },
    {
      to: '/admin/contact',
      icon: Clock,
      title: 'Contact & hours',
      text: 'Phone, WhatsApp, email, addresses and timings',
    },
    { to: '/admin/faqs', icon: HelpCircle, title: 'FAQ', text: 'Questions and answers' },
  ];
  return (
    <AdminFrame title="Overview" intro="Choose what you’d like to update on the website.">
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <li key={card.to}>
            <Link
              to={card.to}
              className="group flex h-full items-start gap-4 rounded-3xl bg-white p-6 ring-1 ring-neutral-200 transition hover:ring-primary-300"
            >
              <IconTile icon={card.icon} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-lg font-bold">
                  {card.title}
                  {card.badge && <Badge>New</Badge>}
                </span>
                <span className="mt-1 block text-muted">{card.text}</span>
              </span>
              <ArrowRight
                size={18}
                className="mt-1 shrink-0 text-neutral-400 transition group-hover:translate-x-1 group-hover:text-primary-600"
              />
            </Link>
          </li>
        ))}
      </ul>
    </AdminFrame>
  );
}
