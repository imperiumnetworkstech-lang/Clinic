import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import { createCookie, redirect } from 'react-router';
import { auth, db, firebaseConfigured, identityToolkit, serverSecret } from './firebase.server';
import { clientIp, withinLimit } from './request.server';

/**
 * Sign-in for the single website owner: Firebase password, then a code from an authenticator
 * app. Only ADMIN_EMAIL is ever let in, even if another account exists in Firebase.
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

/* ---------------------------------------------------------------- two-step codes */

interface TwoStep {
  secret?: string;
  pending?: string;
  lastCode?: number;
}
const twoStepRef = () => db().collection('private').doc('two-step');

const key = () =>
  Buffer.from(hkdfSync('sha256', serverSecret(), 'expressions-dental', 'two-step', 32));

export function seal(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64');
}

export function unseal(sealed: string): string {
  const bytes = Buffer.from(sealed, 'base64');
  const decipher = createDecipheriv('aes-256-gcm', key(), bytes.subarray(0, 12));
  decipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8');
}

/** The 30-second window a code belongs to, or null if it is wrong. Allows one step of drift. */
function codeWindow(secret: string, code: string): number | null {
  const drift = authenticator.clone({ window: 1 }).checkDelta(code, secret);
  return drift === null ? null : Math.floor(Date.now() / 30_000) + drift;
}

/** Accepts each code once, and switches a newly scanned app on with its first good code. */
async function acceptCode(code: string): Promise<boolean> {
  return db().runTransaction(async (transaction) => {
    const saved = ((await transaction.get(twoStepRef())).data() ?? {}) as TwoStep;
    const sealed = saved.secret ?? saved.pending;
    if (!sealed) return false;
    const used = codeWindow(unseal(sealed), code);
    if (used === null || used <= (saved.lastCode ?? 0)) return false;
    transaction.set(twoStepRef(), { secret: sealed, lastCode: used });
    return true;
  });
}

async function startSetup(): Promise<{ qr: string; secret: string }> {
  const secret = authenticator.generateSecret(32);
  await twoStepRef().set({ pending: seal(secret) });
  const uri = authenticator.keyuri(adminEmail(), 'Expressions Dental website', secret);
  return { qr: await QRCode.toDataURL(uri, { width: 400, margin: 1 }), secret };
}

/* ---------------------------------------------------------------- sign in and out */

export type LoginResult =
  | { stage: 'password' | 'code'; error?: string }
  | { stage: 'setup'; qr: string; secret: string; error?: string };

const TOO_MANY = 'Too many tries. Please wait 15 minutes and try again.';

export async function login(
  request: Request,
  { email, password, code }: { email: string; password: string; code: string },
): Promise<LoginResult | Response> {
  if (!(await withinLimit(`login:${clientIp(request)}`, 15, 15))) {
    return { stage: 'password', error: TOO_MANY };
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
    return { stage: 'password', error: TOO_MANY };
  }
  // The same words for a wrong email, wrong password or a different account.
  if (!response.ok || !body.idToken || !isOwner(body.email)) {
    return { stage: 'password', error: 'That email or password isn’t right.' };
  }

  if (!code) {
    const saved = (await twoStepRef().get()).data() as TwoStep | undefined;
    return saved?.secret ? { stage: 'code' } : { stage: 'setup', ...(await startSetup()) };
  }
  if (!(await withinLimit('login-code', 10, 15))) return { stage: 'password', error: TOO_MANY };
  if (!/^\d{6}$/.test(code) || !(await acceptCode(code))) {
    return { stage: 'code', error: 'That code isn’t right. Wait for a new one and try again.' };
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
