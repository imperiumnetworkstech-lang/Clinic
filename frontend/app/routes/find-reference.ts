import { normalisePhone } from '@edc/shared';
import { findReferences, type FoundReference } from '../lib/enquiries.server';
import { requireSameOrigin } from '../lib/request.server';
import type { Route } from './+types/find-reference';

export interface FindReferenceResult {
  found?: FoundReference[];
  error?: string;
}

/**
 * Lets a patient look up a forgotten reference. It needs the phone number as well as the name, so
 * nobody can check by name alone whether someone has a dental appointment.
 */
export async function action({ request }: Route.ActionArgs): Promise<FindReferenceResult> {
  requireSameOrigin(request);
  const form = await request.formData();
  const name = String(form.get('findName') ?? '').trim();
  const phone = normalisePhone(String(form.get('findPhone') ?? '').trim());
  if (name.length < 2 || name.length > 120 || !/^\+[1-9]\d{7,14}$/.test(phone)) {
    return { error: 'Enter the patient’s full name and the mobile number you booked with.' };
  }
  try {
    const found = await findReferences(request, name, phone);
    return found
      ? { found }
      : { error: 'Too many tries. Please wait an hour, or call us and we’ll find it for you.' };
  } catch {
    return { error: 'We couldn’t check just now. Please call or WhatsApp us instead.' };
  }
}
