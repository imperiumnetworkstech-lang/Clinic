import { DAYS, dayLabel, formatIntervals } from '../lib/hours';
import type { Site } from '../lib/site';

/** A clinic's weekly opening hours, or a request to call when they aren't confirmed. */
export function HoursTable({ branch }: { branch: Site['branches'][number] }) {
  const { hours } = branch;
  if (!hours) {
    return (
      <p className="mt-3 rounded-2xl bg-surface p-4 text-[0.95rem]">
        Please call or WhatsApp before visiting to confirm today’s hours.
      </p>
    );
  }
  return (
    <table className="mt-3 w-full text-[0.95rem]">
      <caption className="sr-only">Opening hours for {branch.shortName}</caption>
      <tbody>
        {DAYS.map((day) => (
          <tr key={day} className="border-b border-neutral-100 last:border-0">
            <th scope="row" className="py-2 text-left font-medium text-muted">
              {dayLabel(day)}
            </th>
            <td className="py-2 text-right font-semibold">{formatIntervals(hours[day])}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
