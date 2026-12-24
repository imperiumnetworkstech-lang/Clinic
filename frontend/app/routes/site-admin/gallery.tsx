import { Plus } from 'lucide-react';
import { useState } from 'react';
import { AdminFrame, adminHeaders, adminMeta } from '../../components/site-admin/AdminFrame';
import { ItemControls, move, SaveBar, useEditor } from '../../components/site-admin/editor';
import { PhotoField } from '../../components/site-admin/PhotoField';
import { Button } from '../../components/ui/Button';
import { Sheet } from '../../components/ui/Sheet';
import { requireAdmin } from '../../lib/admin-auth.server';
import { cn } from '../../lib/cn';
import { galleryGroups, type GalleryGroupId } from '../../lib/gallery';
import { withDefaults, type UploadedPhoto } from '../../lib/site';
import { readEdits } from '../../lib/site-store.server';
import type { Route } from './+types/gallery';

export const meta = () => adminMeta('Gallery');
export const headers = adminHeaders;

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return withDefaults(await readEdits()).gallery;
}

function GroupSelect({
  value,
  onChange,
  label,
}: {
  value: GalleryGroupId;
  onChange: (value: GalleryGroupId) => void;
  label: string;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value as GalleryGroupId)}
      className="min-h-11 w-full rounded-full bg-white px-4 font-medium ring-1 ring-neutral-300"
    >
      {galleryGroups.map((group) => (
        <option key={group.id} value={group.id}>
          {group.title}
        </option>
      ))}
    </select>
  );
}

function AddResult({
  onAdd,
}: {
  onAdd: (group: GalleryGroupId, before: UploadedPhoto, after: UploadedPhoto) => void;
}) {
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState<GalleryGroupId>('smile-makeovers');
  const [before, setBefore] = useState<UploadedPhoto | null>(null);
  const [after, setAfter] = useState<UploadedPhoto | null>(null);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus size={18} />
        Add a result
      </Button>
      <Sheet open={open} onOpenChange={setOpen} title="Add a before and after">
        <div className="mt-5 grid grid-cols-2 gap-3">
          <PhotoField label="Before" value={before} ratio={3 / 4} patient onChange={setBefore} />
          <PhotoField label="After" value={after} ratio={3 / 4} patient onChange={setAfter} />
        </div>
        <p className="mt-5 mb-2 font-semibold">Where should it go?</p>
        <GroupSelect label="Gallery section" value={group} onChange={setGroup} />
        <Button
          className="mt-6 w-full"
          disabled={!before || !after}
          onClick={() => {
            if (!before || !after) return;
            onAdd(group, before, after);
            setBefore(null);
            setAfter(null);
            setOpen(false);
          }}
        >
          Add to the gallery
        </Button>
      </Sheet>
    </>
  );
}

export default function Gallery({ loaderData }: Route.ComponentProps) {
  const { draft, change, bar } = useEditor('gallery', loaderData);
  return (
    <AdminFrame
      title="Gallery"
      intro="Add, replace, hide or reorder before and after photos. The first result in each of the top three sections also shows on the home page."
    >
      <div className="mt-6">
        <AddResult
          onAdd={(group, before, after) =>
            change((list) => [
              { id: crypto.randomUUID(), group, before, after, visible: true },
              ...list,
            ])
          }
        />
      </div>
      {galleryGroups.map((group) => {
        const items = draft.filter((item) => item.group === group.id);
        return (
          <section key={group.id} aria-labelledby={`group-${group.id}`} className="mt-10">
            <h2 id={`group-${group.id}`} className="text-xl font-bold">
              {group.title} <span className="font-normal text-muted">({items.length})</span>
            </h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item, position) => {
                const name = `${group.shortTitle} ${position + 1}`;
                const update = (patch: Partial<typeof item>) =>
                  change((list) =>
                    list.map((entry) => (entry.id === item.id ? { ...entry, ...patch } : entry)),
                  );
                return (
                  <li
                    key={item.id}
                    className={cn(
                      'rounded-3xl bg-white p-4 ring-1 ring-neutral-200',
                      !item.visible && 'bg-neutral-100',
                    )}
                  >
                    {!item.visible && (
                      <p className="mb-2 text-sm font-semibold text-[#B60411]">
                        Hidden from the website
                      </p>
                    )}
                    <div className={cn('grid grid-cols-2 gap-3', !item.visible && 'opacity-50')}>
                      <PhotoField
                        label="Before"
                        value={item.before}
                        ratio={3 / 4}
                        patient
                        onChange={(before) => update({ before })}
                      />
                      <PhotoField
                        label="After"
                        value={item.after}
                        ratio={3 / 4}
                        patient
                        onChange={(after) => update({ after })}
                      />
                    </div>
                    <div className="mt-3">
                      <GroupSelect
                        label={`Section for ${name}`}
                        value={item.group}
                        onChange={(value) => update({ group: value })}
                      />
                    </div>
                    <div className="mt-2">
                      <ItemControls
                        name={name}
                        visible={item.visible}
                        onVisible={() => update({ visible: !item.visible })}
                        onMove={(step) =>
                          change((list) =>
                            move(
                              list,
                              list.findIndex((entry) => entry.id === item.id),
                              step,
                              (entry) => entry.group === item.group,
                            ),
                          )
                        }
                        onRemove={() =>
                          change((list) => list.filter((entry) => entry.id !== item.id))
                        }
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <SaveBar bar={bar} />
    </AdminFrame>
  );
}
