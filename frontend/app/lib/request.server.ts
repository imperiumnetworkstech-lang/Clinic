import { createHmac } from 'node:crypto';
import { data } from 'react-router';
import { db, serverSecret } from './firebase.server';

/** The visitor's address as set by Vercel's proxy. */
export function clientIp(request: Request): string {
  return (
    request.headers.get('x-real-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  );
}

/** Refuses form posts sent from other websites (CSRF), on top of the SameSite cookie. */
export function requireSameOrigin(request: Request): void {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) {
    throw data('Please open this page from the clinic’s website and try again.', { status: 403 });
  }
}

/** Counts attempts per key; addresses and numbers are stored only as keyed hashes. */
export async function withinLimit(key: string, max: number, minutes: number): Promise<boolean> {
  const name = createHmac('sha256', serverSecret()).update(`limit:${key}`).digest('hex');
  const ref = db().collection('limits').doc(name);
  return db().runTransaction(async (transaction) => {
    const now = Date.now();
    const saved = (await transaction.get(ref)).data() as
      { count: number; resetAt: number } | undefined;
    const current = saved && saved.resetAt > now ? saved : null;
    if (current && current.count >= max) return false;
    transaction.set(ref, {
      count: (current?.count ?? 0) + 1,
      resetAt: current?.resetAt ?? now + minutes * 60_000,
    });
    return true;
  });
}
