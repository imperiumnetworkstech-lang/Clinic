import { Plus } from 'lucide-react';
import { AdminFrame, adminHeaders, adminMeta } from '../../components/site-admin/AdminFrame';
import {
  ItemControls,
  listCard,
  move,
  SaveBar,
  TextArea,
  useEditor,
  useFocusNew,
} from '../../components/site-admin/editor';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/primitives';
import { requireAdmin } from '../../lib/admin-auth.server';
import { defaultFaqs } from '../../lib/content.server';
import type { FaqItem } from '../../lib/site';
import { readEdits } from '../../lib/site-store.server';
import type { Route } from './+types/faqs';

export const meta = () => adminMeta('FAQ');
export const headers = adminHeaders;

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return (await readEdits()).faqs ?? defaultFaqs;
}

export default function Faqs({ loaderData }: Route.ComponentProps) {
  const { draft, change, bar } = useEditor<FaqItem[]>('faqs', loaderData);
  const newId = useFocusNew();
  return (
    <AdminFrame
      title="FAQ"
      intro="Questions and answers on the FAQ page. Please ask a dentist to check any medical answer before saving."
      action={
        <Button
          onClick={() => {
            const id = newId();
            change((list) => [...list, { id, question: '', answer: '' }]);
          }}
        >
          <Plus size={18} />
          Add a question
        </Button>
      }
    >
      <ol className="grid items-start gap-4 xl:grid-cols-2">
        {draft.map((faq, index) => {
          const update = (patch: Partial<FaqItem>) =>
            change((list) =>
              list.map((entry) => (entry.id === faq.id ? { ...entry, ...patch } : entry)),
            );
          return (
            <li key={faq.id} id={`item-${faq.id}`} className={`${listCard} sm:p-5`}>
              <TextField
                label={`Question ${index + 1}`}
                value={faq.question}
                maxLength={200}
                onChange={(event) => update({ question: event.target.value })}
              />
              <TextArea
                className="mt-4"
                label="Answer"
                hint="Leave an empty line to start a new paragraph."
                rows={5}
                value={faq.answer}
                maxLength={2000}
                onChange={(event) => update({ answer: event.target.value })}
              />
              <div className="mt-2">
                <ItemControls
                  name={`question ${index + 1}`}
                  onMove={(step) => change((list) => move(list, index, step, () => true))}
                  onRemove={() => change((list) => list.filter((entry) => entry.id !== faq.id))}
                />
              </div>
            </li>
          );
        })}
      </ol>
      <SaveBar bar={bar} />
    </AdminFrame>
  );
}
