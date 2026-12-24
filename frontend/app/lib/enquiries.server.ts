import { randomInt } from 'node:crypto';
import { BOOKING_CONSENT_VERSION, type AppointmentRequestBody } from '@edc/shared';
import { db, firebaseConfigured } from './firebase.server';
import type { Enquiry, EnquiryStatus } from './enquiries';
import { clientIp, withinLimit } from './request.server';

const collection = () => db().collection('enquiries');

/** No look-alike characters (0/O, 1/I), so a reference is easy to read out on the phone. */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newReference = () =>
  `EDC-${Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join('')}`;

/** Saves a request from the booking form. Null means "not saved": the visitor uses WhatsApp. */
export async function saveEnquiry(
  request: Request,
  body: AppointmentRequestBody,
): Promise<string | null> {
  if (!firebaseConfigured()) return null;
  try {
    const allowed =
      (await withinLimit(`enquiry:${clientIp(request)}`, 8, 60)) &&
      (await withinLimit(`enquiry:${body.phone}`, 4, 60));
    if (!allowed) return null;
    const reference = newReference();
    await collection().add({
      name: body.name,
      phone: body.phone,
      patientFor: body.patientFor,
      branch: body.branch,
      reason: body.reason,
      preferredDate: body.preferredDate,
      timeOfDay: body.timeOfDay,
      notes: body.notes ?? '',
      reference,
      status: 'new',
      consentVersion: BOOKING_CONSENT_VERSION,
      createdAt: new Date().toISOString(),
    });
    return reference;
  } catch {
    return null;
  }
}

export async function listEnquiries(): Promise<Enquiry[]> {
  const result = await collection().orderBy('createdAt', 'desc').limit(300).get();
  return result.docs.map((document) => ({ ...(document.data() as Enquiry), id: document.id }));
}

export async function countNew(): Promise<number> {
  const result = await collection().where('status', '==', 'new').count().get();
  return result.data().count;
}

export const setEnquiryStatus = (id: string, status: EnquiryStatus) =>
  collection().doc(id).update({ status });
export const deleteEnquiry = (id: string) => collection().doc(id).delete();
