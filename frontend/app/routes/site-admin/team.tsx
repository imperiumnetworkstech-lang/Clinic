import { Plus } from 'lucide-react';
import { AdminFrame, adminHeaders, adminMeta } from '../../components/site-admin/AdminFrame';
import {
  HiddenNote,
  ItemControls,
  listCard,
  move,
  SaveBar,
  useEditor,
  useFocusNew,
} from '../../components/site-admin/editor';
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
  const { draft, change, act, bar } = useEditor<Draft[]>('team', loaderData);
  const newId = useFocusNew();
  return (
    <AdminFrame
      title="Team"
      intro="The dentists on the home page and the Our team page. Use the exact qualifications each dentist gives you."
      action={
        <Button
          onClick={() => {
            const id = newId();
            change((list) => [
              ...list,
              { id, name: '', role: '', detail: '', photo: null, visible: true },
            ]);
          }}
        >
          <Plus size={18} />
          Add a dentist
        </Button>
      }
    >
      <ul className="grid gap-4 xl:grid-cols-2 2xl:grid-cols-3">
        {draft.map((member) => {
          const patched = (patch: Partial<Draft>) => (list: Draft[]) =>
            list.map((entry) => (entry.id === member.id ? { ...entry, ...patch } : entry));
          const update = (patch: Partial<Draft>) => change(patched(patch));
          const name = member.name || 'this person';
          return (
            <li
              key={member.id}
              id={`item-${member.id}`}
              className={cn(listCard, 'sm:p-5', !member.visible && 'bg-neutral-100')}
            >
              {!member.visible && <HiddenNote />}
              <div className="grid grid-cols-[7.5rem_1fr] gap-4 sm:grid-cols-[10rem_1fr]">
                <PhotoField
                  label="Photo"
                  value={member.photo}
                  ratio={3 / 4}
                  onChange={(photo) => act(patched({ photo }))}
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
                  onVisible={() => act(patched({ visible: !member.visible }))}
                  onMove={(step) => act((list) => move(list, member.id, step))}
                  onRemove={() => act((list) => list.filter((entry) => entry.id !== member.id))}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <SaveBar bar={bar} />
    </AdminFrame>
  );
}
