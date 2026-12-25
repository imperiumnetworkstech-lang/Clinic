import type { AppointmentRequestBody } from '@edc/shared';

export const ENQUIRY_STATUSES = ['new', 'contacted', 'booked', 'closed'] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const STATUS: Record<
  EnquiryStatus,
  { label: string; tone: 'brand' | 'info' | 'success' | 'neutral' }
> = {
  new: { label: 'New', tone: 'brand' },
  contacted: { label: 'Contacted', tone: 'info' },
  booked: { label: 'Booked', tone: 'success' },
  closed: { label: 'Closed', tone: 'neutral' },
};

export const received = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(iso));

export interface Enquiry extends Omit<AppointmentRequestBody, 'consent'> {
  id: string;
  reference: string;
  status: EnquiryStatus;
  createdAt: string;
}
