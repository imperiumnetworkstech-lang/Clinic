import type { GalleryCase } from '../lib/gallery';
import manifest from '../lib/images.generated.json';
import { Picture } from './Picture';

const tag =
  'absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-bold tracking-wide text-white';

/**
 * The full before photo next to the full after photo. Wide close-ups of teeth are stacked instead,
 * so they stay large.
 */
export function BeforeAfter({
  item,
  subject,
  sizes = '(min-width: 1024px) 290px, (min-width: 640px) 23vw, 46vw',
}: {
  item: GalleryCase;
  /** What the photos show, for screen readers, e.g. "Smile makeovers". */
  subject: string;
  /** The `sizes` of one photo. */
  sizes?: string;
}) {
  const { width, height } = manifest[item.after];
  const wide = width > height;
  return (
    <div
      className={`group grid gap-1 overflow-hidden rounded-3xl bg-white shadow-[0_18px_40px_-24px_rgb(31_36_43/0.45)] ring-1 ring-neutral-200/70 ${
        wide ? '' : 'grid-cols-2'
      }`}
    >
      {(['before', 'after'] as const).map((side) => (
        <div key={side} className="relative overflow-hidden">
          <Picture
            name={item[side]}
            alt={`${subject}, case ${item.id}: ${side} treatment`}
            sizes={wide ? '(min-width: 1024px) 380px, (min-width: 640px) 46vw, 92vw' : sizes}
            className="block"
            imgClassName="h-auto w-full transition duration-700 group-hover:scale-[1.03]"
          />
          <span className={`${tag} ${side === 'before' ? 'bg-neutral-950/75' : 'bg-primary-600'}`}>
            {side === 'before' ? 'Before' : 'After'}
          </span>
        </div>
      ))}
    </div>
  );
}
