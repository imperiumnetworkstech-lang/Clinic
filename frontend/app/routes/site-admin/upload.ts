import { requireAdmin } from '../../lib/admin-auth.server';
import { requireSameOrigin } from '../../lib/request.server';
import { storePhotos } from '../../lib/media-store.server';
import type { UploadedPhoto } from '../../lib/site';
import type { Route } from './+types/upload';

/** Vercel accepts about 4.5 MB per request; prepared photos are far smaller. */
const MAX_BYTES = 2_000_000;

async function jpeg(value: FormDataEntryValue | null): Promise<Buffer | null> {
  if (!(value instanceof File) || value.size > MAX_BYTES) return null;
  const bytes = Buffer.from(await value.arrayBuffer());
  // Goes by what the file is, not by what it claims to be.
  return bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? bytes : null;
}

const side = (value: FormDataEntryValue | null) => {
  const size = Number(value);
  return Number.isInteger(size) && size > 0 && size <= 4000 ? size : null;
};

export async function action({ request }: Route.ActionArgs) {
  requireSameOrigin(request);
  await requireAdmin(request);
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BYTES * 2.2) {
    return Response.json({ error: 'That photo is too large.' }, { status: 413 });
  }
  const form = await request.formData();
  const [large, small] = await Promise.all([jpeg(form.get('large')), jpeg(form.get('small'))]);
  const [width, height] = [side(form.get('width')), side(form.get('height'))];
  if (!large || !small || !width || !height) {
    return Response.json({ error: 'That photo can’t be used. Try another one.' }, { status: 400 });
  }
  try {
    const [src = '', smallSrc = ''] = await storePhotos([large, small]);
    const value: UploadedPhoto = { src, small: smallSrc, width, height };
    return Response.json({ value });
  } catch {
    return Response.json(
      {
        error:
          'The photo couldn’t be saved to the project folder. Check the GitHub settings in the guide.',
      },
      { status: 503 },
    );
  }
}
