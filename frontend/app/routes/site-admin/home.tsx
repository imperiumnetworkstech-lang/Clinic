import { AdminFrame, adminHeaders, adminMeta } from '../../components/site-admin/AdminFrame';
import { SaveBar, TextArea, useEditor } from '../../components/site-admin/editor';
import { PhotoField } from '../../components/site-admin/PhotoField';
import { Card, TextField } from '../../components/ui/primitives';
import { requireAdmin } from '../../lib/admin-auth.server';
import { withDefaults, type HomeEdits } from '../../lib/site';
import { readEdits } from '../../lib/site-store.server';
import type { Route } from './+types/home';

export const meta = () => adminMeta('Home page');
export const headers = adminHeaders;

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return withDefaults(await readEdits()).home;
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { draft, change, bar } = useEditor<HomeEdits>('home', loaderData);
  const set = (patch: Partial<HomeEdits>) => change((current) => ({ ...current, ...patch }));
  return (
    <AdminFrame title="Home page" intro="The first things visitors see.">
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <TextField
            label="Notice bar"
            hint="Shows at the top of every page, e.g. “Closed on 25 December. Open again on the 26th.” Leave empty to hide it."
            value={draft.notice}
            maxLength={160}
            onChange={(event) => set({ notice: event.target.value })}
          />
        </Card>
        <Card className="space-y-5">
          <h2 className="text-xl font-bold">Words</h2>
          <TextField
            label="Heading"
            value={draft.heading}
            maxLength={60}
            onChange={(event) => set({ heading: event.target.value })}
          />
          <TextField
            label="Heading, pink part"
            value={draft.headingAccent}
            maxLength={40}
            onChange={(event) => set({ headingAccent: event.target.value })}
          />
          <TextArea
            label="Introduction"
            hint="Avoid words like “best”, “painless” or “guaranteed”: dental advertising rules don’t allow them."
            value={draft.intro}
            maxLength={260}
            rows={4}
            onChange={(event) => set({ intro: event.target.value })}
          />
          <TextField
            label="Treated cases"
            hint="Use only a number the clinic can prove."
            value={draft.treatedCases}
            maxLength={20}
            onChange={(event) => set({ treatedCases: event.target.value })}
          />
        </Card>
        <Card className="space-y-5">
          <h2 className="text-xl font-bold">Cover photo</h2>
          <PhotoField
            label="On computers (wide photo)"
            value={draft.coverPhoto}
            ratio={16 / 9}
            onChange={(coverPhoto) => set({ coverPhoto })}
          />
          <PhotoField
            label="On phones (faces near the top)"
            value={draft.coverPhonePhoto}
            ratio={3 / 4}
            onChange={(coverPhonePhoto) => set({ coverPhonePhoto })}
          />
          <TextField
            label="What the photo shows"
            hint="Read aloud to visitors who can’t see it."
            value={draft.coverAlt}
            maxLength={160}
            onChange={(event) => set({ coverAlt: event.target.value })}
          />
          <TextField
            label="Caption"
            value={draft.coverCaption}
            maxLength={60}
            onChange={(event) => set({ coverCaption: event.target.value })}
          />
        </Card>
      </div>
      <SaveBar bar={bar} />
    </AdminFrame>
  );
}
