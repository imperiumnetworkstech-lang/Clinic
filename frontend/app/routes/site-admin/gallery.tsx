import { FolderPlus, Images, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { AdminFrame, adminHeaders, adminMeta } from '../../components/site-admin/AdminFrame';
import {
  FilterTabs,
  HiddenNote,
  ItemControls,
  listCard,
  move,
  SaveBar,
  TextArea,
  useEditor,
} from '../../components/site-admin/editor';
import { PhotoField } from '../../components/site-admin/PhotoField';
import { Button } from '../../components/ui/Button';
import { EmptyState, TextField } from '../../components/ui/primitives';
import { Sheet } from '../../components/ui/Sheet';
import { requireAdmin } from '../../lib/admin-auth.server';
import { cn } from '../../lib/cn';
import {
  withDefaults,
  type GalleryEdits,
  type GallerySection,
  type UploadedPhoto,
} from '../../lib/site';
import { readEdits } from '../../lib/site-store.server';
import type { Route } from './+types/gallery';

export const meta = () => adminMeta('Gallery');
export const headers = adminHeaders;

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return withDefaults(await readEdits()).gallery;
}

function SectionSelect({
  sections,
  value,
  onChange,
  label,
}: {
  sections: GallerySection[];
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="min-h-11 w-full rounded-lg bg-white px-3 text-[0.95rem] font-medium ring-1 ring-neutral-300"
    >
      {sections.map((section) => (
        <option key={section.id} value={section.id}>
          {section.title}
        </option>
      ))}
    </select>
  );
}

/** Mounted only while open, so it always starts empty and in the section being viewed. */
function AddResult({
  sections,
  start,
  onAdd,
  onClose,
}: {
  sections: GallerySection[];
  start: string;
  onAdd: (group: string, before: UploadedPhoto, after: UploadedPhoto) => void;
  onClose: () => void;
}) {
  const [group, setGroup] = useState(start);
  const [before, setBefore] = useState<UploadedPhoto | null>(null);
  const [after, setAfter] = useState<UploadedPhoto | null>(null);
  return (
    <Sheet
      open
      onOpenChange={(open) => !open && onClose()}
      title="Add before and after"
      description="Choose both photos from your computer or phone. You blur the face in the next step."
    >
      <div className="mt-5 grid grid-cols-2 gap-3">
        <PhotoField label="Before" value={before} ratio={3 / 4} patient onChange={setBefore} />
        <PhotoField label="After" value={after} ratio={3 / 4} patient onChange={setAfter} />
      </div>
      <p className="mt-5 mb-2 font-semibold">Gallery section</p>
      <SectionSelect
        sections={sections}
        label="Gallery section"
        value={group}
        onChange={setGroup}
      />
      <Button
        className="mt-6 w-full"
        disabled={!before || !after}
        onClick={() => {
          if (before && after) onAdd(group, before, after);
        }}
      >
        Add to the gallery
      </Button>
    </Sheet>
  );
}

function SectionForm({
  section,
  onSubmit,
  onClose,
}: {
  section: GallerySection | null;
  onSubmit: (title: string, blurb: string) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(section?.title ?? '');
  const [blurb, setBlurb] = useState(section?.blurb ?? '');
  return (
    <Sheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={section ? 'Edit section' : 'New gallery section'}
      description={section ? undefined : 'It shows on the website once it has a photo in it.'}
    >
      <form
        className="mt-5 space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (title.trim()) onSubmit(title.trim(), blurb.trim());
        }}
      >
        <TextField
          label="Section name"
          hint="For example, “Braces and aligners”."
          required
          maxLength={40}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <TextArea
          label="Short description (optional)"
          rows={2}
          maxLength={140}
          value={blurb}
          onChange={(event) => setBlurb(event.target.value)}
        />
        <Button type="submit" className="w-full">
          {section ? 'Update section' : 'Create section'}
        </Button>
      </form>
    </Sheet>
  );
}

export default function Gallery({ loaderData }: Route.ComponentProps) {
  const { draft, change, bar } = useEditor<GalleryEdits>('gallery', loaderData);
  const [params] = useSearchParams();
  const [adding, setAdding] = useState(params.has('add'));
  const [editing, setEditing] = useState<GallerySection | 'new' | null>(null);
  const [filter, setFilter] = useState('all');
  const { sections, items } = draft;
  const changeItems = (update: (items: GalleryEdits['items']) => GalleryEdits['items']) =>
    change((current) => ({ ...current, items: update(current.items) }));
  const changeSections = (update: (sections: GallerySection[]) => GallerySection[]) =>
    change((current) => ({ ...current, sections: update(current.sections) }));
  const shown = sections.filter((section) => filter === 'all' || section.id === filter);
  const first = shown[0]?.id ?? '';

  return (
    <AdminFrame
      title="Gallery"
      intro="Before and after photos. The first result in each of the top three sections also shows on the home page."
      action={
        <>
          <Button variant="secondary" onClick={() => setEditing('new')}>
            <FolderPlus size={18} />
            New section
          </Button>
          <Button onClick={() => setAdding(true)} disabled={!sections.length}>
            <Plus size={18} />
            Add before and after
          </Button>
        </>
      }
    >
      <FilterTabs
        label="Gallery sections"
        value={filter}
        onChange={setFilter}
        tabs={[
          { value: 'all', label: 'All', count: items.length },
          ...sections.map((section) => ({
            value: section.id,
            label: section.title,
            count: items.filter((item) => item.group === section.id).length,
          })),
        ]}
      />
      {shown.map((section) => {
        const results = items.filter((item) => item.group === section.id);
        const at = sections.indexOf(section);
        return (
          <section key={section.id} aria-labelledby={`section-${section.id}`} className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <div className="min-w-0">
                <h2 id={`section-${section.id}`} className="text-xl font-bold">
                  {section.title}
                </h2>
                {section.blurb && <p className="text-muted">{section.blurb}</p>}
              </div>
              <div className="-ml-3 flex items-center sm:ml-0">
                <Button variant="ghost" size="sm" onClick={() => setEditing(section)}>
                  <Pencil size={16} />
                  Edit section
                </Button>
                <ItemControls
                  name={`the section ${section.title}`}
                  onMove={(step) => changeSections((list) => move(list, at, step, () => true))}
                  onRemove={
                    results.length
                      ? undefined
                      : () => {
                          changeSections((list) => list.filter(({ id }) => id !== section.id));
                          setFilter('all');
                        }
                  }
                />
              </div>
            </div>
            {results.length === 0 && (
              <div className="mt-4">
                <EmptyState
                  icon={Images}
                  title="No photos here yet"
                  action={
                    <Button
                      onClick={() => {
                        setFilter(section.id);
                        setAdding(true);
                      }}
                    >
                      <Plus size={18} />
                      Add the first one
                    </Button>
                  }
                >
                  Visitors see this section once it has a before and after.
                </EmptyState>
              </div>
            )}
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {results.map((item, position) => {
                const name = `${section.title} ${position + 1}`;
                const update = (patch: Partial<typeof item>) =>
                  changeItems((list) =>
                    list.map((entry) => (entry.id === item.id ? { ...entry, ...patch } : entry)),
                  );
                return (
                  <li key={item.id} className={cn(listCard, !item.visible && 'bg-neutral-100')}>
                    {!item.visible && <HiddenNote />}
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
                      <SectionSelect
                        sections={sections}
                        label={`Section for ${name}`}
                        value={item.group}
                        onChange={(group) => update({ group })}
                      />
                    </div>
                    <div className="mt-1">
                      <ItemControls
                        name={name}
                        visible={item.visible}
                        onVisible={() => update({ visible: !item.visible })}
                        onMove={(step) =>
                          changeItems((list) =>
                            move(
                              list,
                              list.findIndex((entry) => entry.id === item.id),
                              step,
                              (entry) => entry.group === item.group,
                            ),
                          )
                        }
                        onRemove={() =>
                          changeItems((list) => list.filter((entry) => entry.id !== item.id))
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

      {adding && (
        <AddResult
          sections={sections}
          start={first}
          onClose={() => setAdding(false)}
          onAdd={(group, before, after) => {
            changeItems((list) => [
              { id: crypto.randomUUID(), group, before, after, visible: true },
              ...list,
            ]);
            if (filter !== 'all') setFilter(group);
            setAdding(false);
          }}
        />
      )}
      {editing && (
        <SectionForm
          section={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSubmit={(title, blurb) => {
            if (editing === 'new') {
              const id = crypto.randomUUID();
              changeSections((list) => [...list, { id, title, blurb }]);
              setFilter(id);
            } else {
              changeSections((list) =>
                list.map((entry) => (entry.id === editing.id ? { ...entry, title, blurb } : entry)),
              );
            }
            setEditing(null);
          }}
        />
      )}
      <SaveBar bar={bar} />
    </AdminFrame>
  );
}
