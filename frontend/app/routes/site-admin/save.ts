import { requireAdmin } from '../../lib/admin-auth.server';
import { requireSameOrigin } from '../../lib/request.server';
import { isSection, sectionSchemas } from '../../lib/site-schema';
import { saveSection } from '../../lib/site-store.server';
import type { Route } from './+types/save';

/** "Result 3: …" for lists, otherwise just the message. */
function explain(issue: { path: PropertyKey[]; message: string } | undefined): string {
  if (!issue) return 'Something isn’t filled in correctly.';
  const [first] = issue.path;
  return typeof first === 'number' ? `Item ${first + 1}: ${issue.message}` : issue.message;
}

/** One door for every edit screen: signed in, sent from this site, and checked before saving. */
export async function action({ request, params }: Route.ActionArgs) {
  requireSameOrigin(request);
  await requireAdmin(request);
  if (!isSection(params.section)) return Response.json({ error: 'Unknown page' }, { status: 404 });
  const body: unknown = await request.json().catch(() => null);
  const parsed = sectionSchemas[params.section].safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: explain(parsed.error.issues[0]) }, { status: 400 });
  }
  try {
    await saveSection(params.section, parsed.data);
    return Response.json({ value: null });
  } catch {
    return Response.json(
      { error: 'Couldn’t reach Firebase. Nothing was changed; please try again.' },
      { status: 503 },
    );
  }
}
