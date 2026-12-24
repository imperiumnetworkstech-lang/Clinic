import type { AppointmentRequestBody } from '@edc/shared';

export const ENQUIRY_STATUSES = ['new', 'contacted', 'booked', 'closed'] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export interface Enquiry extends Omit<AppointmentRequestBody, 'consent'> {
  id: string;
  reference: string;
  status: EnquiryStatus;
  createdAt: string;
}
