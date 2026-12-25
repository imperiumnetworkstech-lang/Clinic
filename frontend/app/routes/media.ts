import { readPhoto } from '../lib/media-store.server';
import type { Route } from './+types/media';

/**
 * Photos in public/media are normally served as plain files. This answers only for one that was
 * uploaded after the site was last built.
 */
export async function loader({ params }: Route.LoaderArgs) {
  const { name } = params;
  const photo = /^[a-f0-9]{32}\.(webp|jpg)$/.test(name)
    ? await readPhoto(name).catch(() => null)
    : null;
  if (!photo) {
    return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
  }
  return new Response(new Uint8Array(photo), {
    headers: {
      'content-type': name.endsWith('.webp') ? 'image/webp' : 'image/jpeg',
      'cache-control': 'public, max-age=600, s-maxage=3600',
      'x-content-type-options': 'nosniff',
    },
  });
}
