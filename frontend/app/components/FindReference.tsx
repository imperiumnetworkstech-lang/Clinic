import { Search } from 'lucide-react';
import { useFetcher } from 'react-router';
import { formatDate } from '../lib/goa-time';
import type { FindReferenceResult } from '../routes/find-reference';
import { Button } from './ui/Button';
import { TextField } from './ui/primitives';

/** For patients who booked earlier and didn't note their reference. */
export function FindReference() {
  const fetcher = useFetcher<FindReferenceResult>();
  const busy = fetcher.state !== 'idle';
  const result = busy ? undefined : fetcher.data;
  return (
    <section
      aria-labelledby="find-reference"
      className="mx-auto mt-14 max-w-4xl rounded-2xl bg-surface p-5 sm:p-8"
    >
      <h2 id="find-reference" className="text-xl font-bold sm:text-2xl">
        Already booked? Find your reference ID
      </h2>
      <p className="mt-1.5 text-muted">
        Use the same name and mobile number you booked with. It works until your appointment date.
      </p>
      <fetcher.Form
        method="post"
        action="/book/find-reference"
        className="mt-5 grid items-end gap-4 md:grid-cols-[1fr_1fr_auto]"
      >
        <TextField
          label="Patient’s full name"
          name="findName"
          autoComplete="name"
          minLength={2}
          maxLength={120}
          required
        />
        <TextField
          label="Mobile number"
          name="findPhone"
          type="tel"
          autoComplete="tel"
          maxLength={20}
          required
        />
        <Button type="submit" variant="secondary" disabled={busy}>
          <Search size={18} />
          {busy ? 'Checking…' : 'Find my ID'}
        </Button>
      </fetcher.Form>
      <div aria-live="polite">
        {result?.error && <p className="mt-4 font-medium text-[#B60411]">{result.error}</p>}
        {result?.found?.length === 0 && (
          <p className="mt-4 font-medium">
            We couldn’t find an upcoming request with that name and number. Please check both, or
            call us and we’ll help.
          </p>
        )}
        {result?.found && result.found.length > 0 && (
          <ul className="mt-5 grid gap-2">
            {result.found.map((entry) => (
              <li
                key={entry.reference}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-lg bg-white px-4 py-3 ring-1 ring-neutral-200"
              >
                <strong className="font-display text-lg select-all">{entry.reference}</strong>
                <span className="text-muted">Requested for {formatDate(entry.preferredDate)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
