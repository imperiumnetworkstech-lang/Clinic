import { createCookie, redirect } from 'react-router';
import { auth, firebaseConfigured, identityToolkit } from './firebase.server';
import { clientIp, withinLimit } from './request.server';

/**
 * Sign-in for the single website owner with a Firebase password only (client decision
 * 2026-12-25: no phone code). Only ADMIN_EMAIL is ever let in, even if another account exists.
 */
const SESSION_HOURS = 24;
const secure = process.env.NODE_ENV === 'production';
const sessionCookie = createCookie(secure ? '__Host-edc_admin' : 'edc_admin', {
  httpOnly: true,
  secure,
  sameSite: 'lax',
  path: '/',
  maxAge: SESSION_HOURS * 3600,
});

const adminEmail = () => process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? '';

export const adminReady = () => firebaseConfigured() && adminEmail() !== '';

const isOwner = (email: string | undefined) =>
  adminEmail() !== '' && email?.toLowerCase() === adminEmail();

/** Every admin loader and action starts here. */
export async function requireAdmin(request: Request): Promise<{ email: string }> {
  const token = (await sessionCookie.parse(request.headers.get('cookie'))) as string | null;
  if (token && adminReady()) {
    try {
      const session = await auth().verifySessionCookie(token, true);
      if (isOwner(session.email)) return { email: session.email ?? '' };
    } catch {
      // Expired, signed out elsewhere or tampered with: sign in again.
    }
  }
  throw redirect('/admin/login', {
    headers: { 'set-cookie': await sessionCookie.serialize('', { maxAge: 0 }) },
  });
}

/* ---------------------------------------------------------------- sign in and out */

export interface LoginResult {
  error?: string;
  reset?: boolean;
}

const TOO_MANY = 'Too many tries. Please wait 15 minutes and try again.';

export async function login(
  request: Request,
  { email, password }: { email: string; password: string },
): Promise<LoginResult | Response> {
  if (!(await withinLimit(`login:${clientIp(request)}`, 15, 15))) {
    return { error: TOO_MANY };
  }
  const response = await identityToolkit('signInWithPassword', {
    email,
    password,
    returnSecureToken: true,
  });
  const body = (await response.json()) as {
    idToken?: string;
    email?: string;
    error?: { message?: string };
  };
  if (body.error?.message?.startsWith('TOO_MANY_ATTEMPTS')) {
    return { error: TOO_MANY };
  }
  // The same words for a wrong email, wrong password or a different account.
  if (!response.ok || !body.idToken || !isOwner(body.email)) {
    return { error: 'That email or password isn’t right.' };
  }

  const token = await auth().createSessionCookie(body.idToken, {
    expiresIn: SESSION_HOURS * 3_600_000,
  });
  return redirect('/admin', {
    headers: { 'set-cookie': await sessionCookie.serialize(token) },
  });
}

/** Signs the owner out on every device. */
export async function logout(request: Request): Promise<Response> {
  const token = (await sessionCookie.parse(request.headers.get('cookie'))) as string | null;
  if (token && adminReady()) {
    try {
      const session = await auth().verifySessionCookie(token);
      await auth().revokeRefreshTokens(session.uid);
    } catch {
      // Already invalid; clearing the cookie is enough.
    }
  }
  return redirect('/admin/login', {
    headers: { 'set-cookie': await sessionCookie.serialize('', { maxAge: 0 }) },
  });
}

/** Firebase emails its own reset link. The answer never reveals whether the address is right. */
export async function sendPasswordReset(request: Request, email: string): Promise<void> {
  if (!isOwner(email.trim())) return;
  if (!(await withinLimit(`reset:${clientIp(request)}`, 3, 60))) return;
  await identityToolkit('sendOobCode', { requestType: 'PASSWORD_RESET', email: adminEmail() });
}
