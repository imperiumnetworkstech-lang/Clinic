import { MapPin } from 'lucide-react';
import { useState } from 'react';
import type { Site } from '../lib/site';
import { Button } from './ui/Button';

/**
 * Google Map of one clinic. It loads when asked for: the map brings Google's cookies and a lot of
 * script, which would slow the page down on a phone and skip the visitor's consent.
 */
export function BranchMap({ branch }: { branch: Site['branches'][number] }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="grid h-80 place-items-center overflow-hidden rounded-2xl bg-surface ring-1 ring-neutral-200">
      {shown ? (
        <iframe
          title={`Map of ${branch.name}`}
          src={`https://www.google.com/maps?q=${branch.geo.lat},${branch.geo.lng}&z=16&output=embed`}
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
          className="size-full border-0"
        />
      ) : (
        <div className="p-6 text-center">
          <MapPin size={32} className="mx-auto text-primary-600" />
          <p className="mx-auto mt-3 max-w-xs">{branch.address}</p>
          <Button variant="secondary" className="mt-4" onClick={() => setShown(true)}>
            Show the map
          </Button>
          <p className="mt-2 text-sm text-muted">The map is loaded from Google.</p>
        </div>
      )}
    </div>
  );
}
