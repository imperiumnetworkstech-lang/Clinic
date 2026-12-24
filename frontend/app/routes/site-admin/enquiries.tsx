import { PATIENT_FOR_LABELS, TIME_OF_DAY_LABELS } from '@edc/shared';
import { Inbox, Phone, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { data, useFetcher } from 'react-router';
import { WhatsAppIcon } from '../../components/icons';
import { AdminFrame, adminHeaders, adminMeta } from '../../components/site-admin/AdminFrame';
import { Badge, EmptyState } from '../../components/ui/primitives';
import { requireAdmin } from '../../lib/admin-auth.server';
import { cn } from '../../lib/cn';
import { ENQUIRY_STATUSES, type Enquiry, type EnquiryStatus } from '../../lib/enquiries';
import { deleteEnquiry, listEnquiries, setEnquiryStatus } from '../../lib/enquiries.server';
import { formatDate } from '../../lib/goa-time';
import { requireSameOrigin } from '../../lib/request.server';
import { displayPhone } from '../../lib/site';
import { reasonLabel } from '../../lib/treatments';
import type { Route } from './+types/enquiries';

export const meta = () => adminMeta('Enquiries');
export const headers = adminHeaders;

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return { enquiries: await listEnquiries() };
}

export async function action({ request }: Route.ActionArgs) {
  requireSameOrigin(request);
  await requireAdmin(request);
  const form = await request.formData();
  const id = String(form.get('id') ?? '');
  const status = ENQUIRY_STATUSES.find((entry) => entry === form.get('status'));
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) throw data(null, { status: 400 });
  if (form.get('intent') === 'delete') await deleteEnquiry(id);
  else if (status) await setEnquiryStatus(id, status);
  return null;
}

const STATUS: Record<
  EnquiryStatus,
  { label: string; tone: 'brand' | 'info' | 'success' | 'neutral' }
> = {
  new: { label: 'New', tone: 'brand' },
  contacted: { label: 'Contacted', tone: 'info' },
  booked: { label: 'Booked', tone: 'success' },
  closed: { label: 'Closed', tone: 'neutral' },
};
const BRANCH = { mapusa: 'Duler, Mapusa', candolim: 'Candolim' };

const received = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(iso));

function replyLink({ name, phone, reference }: Enquiry) {
  const text = `Hello ${name}, this is Expressions Dental Clinic about your appointment request ${reference}.`;
  return `https://wa.me/${phone.replace('+', '')}?text=${encodeURIComponent(text)}`;
}

function EnquiryCard({ enquiry }: { enquiry: Enquiry }) {
  const fetcher = useFetcher();
  if (fetcher.formData?.get('intent') === 'delete') return null;
  const status = (fetcher.formData?.get('status') as EnquiryStatus | null) ?? enquiry.status;
  return (
    <article className="flex flex-col rounded-3xl bg-white p-5 ring-1 ring-neutral-200 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted">
            {enquiry.reference} · {received(enquiry.createdAt)}
          </p>
          <h2 className="mt-1 text-lg font-bold [overflow-wrap:anywhere]">{enquiry.name}</h2>
        </div>
        <Badge tone={STATUS[status].tone}>{STATUS[status].label}</Badge>
      </div>
      <dl className="mt-4 grid gap-2 text-[0.95rem]">
        {[
          ['Visit for', reasonLabel(enquiry.reason)],
          ['Clinic', BRANCH[enquiry.branch]],
          [
            'Preferred',
            `${formatDate(enquiry.preferredDate)} · ${TIME_OF_DAY_LABELS[enquiry.timeOfDay]}`,
          ],
          ['Patient', PATIENT_FOR_LABELS[enquiry.patientFor]],
        ].map(([term, value]) => (
          <div key={term} className="flex gap-2">
            <dt className="w-24 shrink-0 text-muted">{term}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      {enquiry.notes && (
        <p className="mt-3 rounded-2xl bg-surface p-3 text-[0.95rem] [overflow-wrap:anywhere]">
          “{enquiry.notes}”
        </p>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
        <a
          href={`tel:${enquiry.phone}`}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary-50 px-4 font-semibold text-primary-700"
        >
          <Phone size={16} />
          {displayPhone(enquiry.phone)}
        </a>
        <a
          href={replyLink(enquiry)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#E8F7EE] px-4 font-semibold text-[#0B5E31]"
        >
          <WhatsAppIcon size={18} />
          Reply on WhatsApp
        </a>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-neutral-100 pt-3">
        <label className="flex items-center gap-2 text-sm font-semibold">
          Status
          <select
            value={status}
            onChange={(event) =>
              void fetcher.submit(
                { id: enquiry.id, status: event.target.value },
                { method: 'post' },
              )
            }
            className="min-h-11 rounded-full bg-white px-4 ring-1 ring-neutral-300"
          >
            {ENQUIRY_STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS[value].label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          aria-label={`Delete the enquiry from ${enquiry.name}`}
          onClick={() => {
            if (window.confirm(`Delete the enquiry from ${enquiry.name}? This can’t be undone.`)) {
              void fetcher.submit({ id: enquiry.id, intent: 'delete' }, { method: 'post' });
            }
          }}
          className="grid size-11 place-items-center rounded-full text-neutral-600 hover:bg-[#FEF4F3] hover:text-[#B60411]"
        >
          <Trash2 size={18} />
        </button>
      </div>
    </article>
  );
}

export default function Enquiries({ loaderData }: Route.ComponentProps) {
  const { enquiries } = loaderData;
  const [filter, setFilter] = useState<EnquiryStatus | 'all'>('all');
  const shown = enquiries.filter((entry) => filter === 'all' || entry.status === filter);
  return (
    <AdminFrame
      title="Enquiries"
      intro="Appointment requests from the website, newest first. Delete the ones you no longer need."
    >
      <div className="mt-6 flex gap-2 overflow-x-auto p-0.5" role="group" aria-label="Show">
        {(['all', ...ENQUIRY_STATUSES] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={cn(
              'min-h-11 shrink-0 rounded-full px-4 font-semibold ring-1 transition',
              filter === value
                ? 'bg-neutral-950 text-white ring-neutral-950'
                : 'bg-white ring-neutral-200 hover:bg-neutral-50',
            )}
          >
            {value === 'all' ? 'All' : STATUS[value].label}
          </button>
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {shown.map((enquiry) => (
          <EnquiryCard key={enquiry.id} enquiry={enquiry} />
        ))}
      </div>
      {shown.length === 0 && (
        <EmptyState icon={Inbox} title="Nothing here yet">
          New appointment requests from the website will appear here.
        </EmptyState>
      )}
    </AdminFrame>
  );
}
