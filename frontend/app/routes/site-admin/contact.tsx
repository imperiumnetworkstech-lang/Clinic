import { AdminFrame, adminHeaders, adminMeta } from '../../components/site-admin/AdminFrame';
import { SaveBar, TextArea, useEditor } from '../../components/site-admin/editor';
import { Card, TextField } from '../../components/ui/primitives';
import { requireAdmin } from '../../lib/admin-auth.server';
import { DAYS, dayLabel, type Day, type WeeklyHours } from '../../lib/hours';
import { withDefaults, type BranchId, type ContactEdits } from '../../lib/site';
import { readEdits } from '../../lib/site-store.server';
import type { Route } from './+types/contact';

export const meta = () => adminMeta('Contact & hours');
export const headers = adminHeaders;

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return withDefaults(await readEdits()).contact;
}

const OPEN_DAY = { open: '10:00', close: '20:00' };
const FIRST_HOURS = Object.fromEntries(
  DAYS.map((day) => [day, day === 'sunday' ? [] : [OPEN_DAY]]),
) as unknown as WeeklyHours;

const timeInput = 'min-h-11 min-w-0 rounded-xl bg-white px-2 ring-1 ring-neutral-300';

function HoursEditor({
  clinic,
  hours,
  onChange,
}: {
  clinic: string;
  hours: WeeklyHours | null;
  onChange: (hours: WeeklyHours | null) => void;
}) {
  const setDay = (day: Day, value: WeeklyHours[Day]) =>
    hours && onChange({ ...hours, [day]: value });
  return (
    <fieldset>
      <legend className="font-semibold">Opening hours</legend>
      <label className="mt-2 flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          checked={hours !== null}
          onChange={(event) => onChange(event.target.checked ? FIRST_HOURS : null)}
          className="size-5 accent-primary-600"
        />
        Show opening hours for this clinic
      </label>
      {hours &&
        DAYS.map((day) => (
          <div key={day} className="border-t border-neutral-100 py-2">
            <label className="flex min-h-11 items-center gap-3 font-medium">
              <input
                type="checkbox"
                aria-label={`${clinic} is open on ${dayLabel(day)}`}
                checked={hours[day].length > 0}
                onChange={(event) => setDay(day, event.target.checked ? [OPEN_DAY] : [])}
                className="size-5 accent-primary-600"
              />
              {dayLabel(day)}
              {hours[day].length === 0 && <span className="font-normal text-muted">Closed</span>}
            </label>
            {hours[day].map((slot, index) => {
              const update = (patch: Partial<typeof slot>) =>
                setDay(
                  day,
                  hours[day].map((entry, at) => (at === index ? { ...entry, ...patch } : entry)),
                );
              const place = `${clinic}, ${dayLabel(day)}`;
              return (
                <div key={index} className="mb-2 ml-8 flex flex-wrap items-center gap-2">
                  <input
                    type="time"
                    aria-label={`${place}, opens`}
                    value={slot.open}
                    onChange={(event) => update({ open: event.target.value })}
                    className={timeInput}
                  />
                  to
                  <input
                    type="time"
                    aria-label={`${place}, closes`}
                    value={slot.close}
                    onChange={(event) => update({ close: event.target.value })}
                    className={timeInput}
                  />
                  <button
                    type="button"
                    className="min-h-11 px-2 text-sm font-semibold text-link hover:underline"
                    onClick={() =>
                      setDay(
                        day,
                        hours[day].length === 1
                          ? [
                              { open: slot.open, close: '13:00' },
                              { open: '16:00', close: slot.close },
                            ]
                          : hours[day].filter((_, at) => at !== index),
                      )
                    }
                  >
                    {hours[day].length === 1 ? 'Add a break' : 'Remove'}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
    </fieldset>
  );
}

const CLINICS: Array<{ id: BranchId; name: string }> = [
  { id: 'mapusa', name: 'Duler, Mapusa' },
  { id: 'candolim', name: 'Candolim' },
];

export default function Contact({ loaderData }: Route.ComponentProps) {
  const { draft, change, bar } = useEditor<ContactEdits>('contact', loaderData);
  const field = (
    key: Exclude<keyof ContactEdits, 'branches'>,
    label: string,
    type: 'tel' | 'email' | 'url',
    hint?: string,
  ) => (
    <TextField
      label={label}
      type={type}
      hint={hint}
      value={draft[key]}
      onChange={(event) => change((current) => ({ ...current, [key]: event.target.value }))}
    />
  );
  return (
    <AdminFrame
      title="Contact & hours"
      intro="Changes here update every page, including the call and WhatsApp buttons."
    >
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <Card className="space-y-5">
          <h2 className="text-xl font-bold">Phone and email</h2>
          {field('mainPhone', 'Main phone', 'tel', 'Used by every “Call” button.')}
          {field('otherPhone', 'Second phone (optional)', 'tel')}
          {field('whatsapp', 'WhatsApp number', 'tel')}
          {field('email', 'Email', 'email')}
        </Card>
        <Card className="space-y-5">
          <h2 className="text-xl font-bold">Social media links</h2>
          <p className="text-muted">Leave a box empty to hide that icon.</p>
          {field('instagram', 'Instagram', 'url')}
          {field('facebook', 'Facebook', 'url')}
          {field('youtube', 'YouTube', 'url')}
          {field('twitter', 'X (Twitter)', 'url')}
        </Card>
        {CLINICS.map(({ id, name }) => {
          const update = (patch: Partial<ContactEdits['branches'][BranchId]>) =>
            change((current) => ({
              ...current,
              branches: { ...current.branches, [id]: { ...current.branches[id], ...patch } },
            }));
          return (
            <Card key={id} className="space-y-5">
              <h2 className="text-xl font-bold">{name}</h2>
              <TextArea
                label="Address"
                value={draft.branches[id].address}
                maxLength={300}
                onChange={(event) => update({ address: event.target.value })}
              />
              <HoursEditor
                clinic={name}
                hours={draft.branches[id].hours}
                onChange={(hours) => update({ hours })}
              />
            </Card>
          );
        })}
      </div>
      <SaveBar bar={bar} />
    </AdminFrame>
  );
}
