import { Plus } from 'lucide-react';
import { AdminFrame, adminHeaders, adminMeta } from '../../components/site-admin/AdminFrame';
import { ItemControls, move, SaveBar, useEditor } from '../../components/site-admin/editor';
import { PhotoField } from '../../components/site-admin/PhotoField';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/primitives';
import { requireAdmin } from '../../lib/admin-auth.server';
import { cn } from '../../lib/cn';
import { withDefaults, type TeamMember } from '../../lib/site';
import { readEdits } from '../../lib/site-store.server';
import type { Route } from './+types/team';

export const meta = () => adminMeta('Team');
export const headers = adminHeaders;

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return withDefaults(await readEdits()).team;
}

/** A new dentist has no photo until one is uploaded; saving asks for it. */
type Draft = Omit<TeamMember, 'photo'> & { photo: TeamMember['photo'] | null };

export default function Team({ loaderData }: Route.ComponentProps) {
  const { draft, change, bar } = useEditor<Draft[]>('team', loaderData);
  return (
    <AdminFrame
      title="Team"
      intro="The dentists on the home page and the Our team page. Use the exact qualifications each dentist gives you."
    >
      <ul className="mt-8 grid gap-4 lg:grid-cols-2">
        {draft.map((member, index) => {
          const update = (patch: Partial<Draft>) =>
            change((list) =>
              list.map((entry) => (entry.id === member.id ? { ...entry, ...patch } : entry)),
            );
          const name = member.name || 'this person';
          return (
            <li
              key={member.id}
              className={cn(
                'rounded-3xl bg-white p-5 ring-1 ring-neutral-200',
                !member.visible && 'bg-neutral-100',
              )}
            >
              {!member.visible && (
                <p className="mb-2 text-sm font-semibold text-[#B60411]">Hidden from the website</p>
              )}
              <div className="grid grid-cols-[7.5rem_1fr] gap-4 sm:grid-cols-[10rem_1fr]">
                <PhotoField
                  label="Photo"
                  value={member.photo}
                  ratio={3 / 4}
                  onChange={(photo) => update({ photo })}
                />
                <div className="space-y-3">
                  <TextField
                    label="Name"
                    value={member.name}
                    maxLength={80}
                    onChange={(event) => update({ name: event.target.value })}
                  />
                  <TextField
                    label="Role"
                    value={member.role}
                    maxLength={100}
                    onChange={(event) => update({ role: event.target.value })}
                  />
                  <TextField
                    label="Extra line (optional)"
                    value={member.detail}
                    maxLength={100}
                    onChange={(event) => update({ detail: event.target.value })}
                  />
                </div>
              </div>
              <div className="mt-2">
                <ItemControls
                  name={name}
                  visible={member.visible}
                  onVisible={() => update({ visible: !member.visible })}
                  onMove={(step) => change((list) => move(list, index, step, () => true))}
                  onRemove={() => change((list) => list.filter((entry) => entry.id !== member.id))}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <Button
        variant="secondary"
        className="mt-6"
        onClick={() =>
          change((list) => [
            ...list,
            {
              id: crypto.randomUUID(),
              name: '',
              role: '',
              detail: '',
              photo: null,
              visible: true,
            },
          ])
        }
      >
        <Plus size={18} />
        Add a dentist
      </Button>
      <SaveBar bar={bar} />
    </AdminFrame>
  );
}
