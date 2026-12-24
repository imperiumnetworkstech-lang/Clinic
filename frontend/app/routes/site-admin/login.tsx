import { LockKeyhole } from 'lucide-react';
import { useState } from 'react';
import { Form, useNavigation } from 'react-router';
import { adminHeaders, adminMeta } from '../../components/site-admin/AdminFrame';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/primitives';
import {
  adminReady,
  login,
  sendPasswordReset,
  type LoginResult,
} from '../../lib/admin-auth.server';
import { requireSameOrigin } from '../../lib/request.server';
import type { Route } from './+types/login';

export const meta = () => adminMeta('Sign in');
export const headers = adminHeaders;

export const loader = () => ({ ready: adminReady() });

export async function action({ request }: Route.ActionArgs) {
  requireSameOrigin(request);
  const form = await request.formData();
  const value = (name: string) => String(form.get(name) ?? '');
  if (!adminReady()) {
    return { stage: 'password', error: 'Firebase isn’t connected yet.' } satisfies LoginResult;
  }
  try {
    if (form.get('intent') === 'reset') {
      await sendPasswordReset(request, value('email'));
      return { stage: 'password' as const, reset: true };
    }
    return await login(request, {
      email: value('email').trim(),
      password: value('password'),
      code: value('code').replace(/\s/g, ''),
    });
  } catch {
    return {
      stage: 'password',
      error: 'Couldn’t reach Firebase. Please try again in a minute.',
    } satisfies LoginResult;
  }
}

export default function Login({ loaderData, actionData }: Route.ComponentProps) {
  const busy = useNavigation().state !== 'idle';
  // Kept only on screen, so the second step can send the password again with the code.
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const result = actionData as (LoginResult & { reset?: boolean }) | undefined;
  const stage = result?.stage ?? 'password';

  return (
    <main className="grid min-h-dvh place-items-center bg-[radial-gradient(50rem_30rem_at_90%_-10%,var(--color-primary-50),transparent_60%),radial-gradient(40rem_30rem_at_-10%_110%,var(--color-secondary-50),transparent_60%)] px-4 py-10">
      <div className="w-full max-w-md rounded-[2rem] bg-white p-7 shadow-[0_24px_60px_-28px_rgb(31_36_43/0.4)] ring-1 ring-neutral-200 sm:p-9">
        <img
          src="/images/brand/logo.png"
          alt="Expressions Dental Clinic"
          width={458}
          height={152}
          className="h-11 w-auto"
        />
        <p className="mt-6 flex items-center gap-2 text-sm font-semibold tracking-wide text-primary-600 uppercase">
          <LockKeyhole size={16} />
          Website admin
        </p>
        <h1 className="mt-2 text-2xl font-bold">
          {stage === 'password'
            ? 'Sign in'
            : stage === 'setup'
              ? 'Protect your account'
              : 'Enter your code'}
        </h1>

        {!loaderData.ready && (
          <p role="alert" className="mt-4 rounded-2xl bg-[#FFF5EA] p-4 text-[#6A4100]">
            Firebase isn’t connected yet. Follow docs/FIREBASE_SETUP.md, then come back here.
          </p>
        )}

        <Form method="post" className="mt-6 space-y-5">
          <div hidden={stage !== 'password'} className="space-y-5">
            <TextField
              label="Email"
              name="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <TextField
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>

          {result?.stage === 'setup' && (
            <div className="space-y-3">
              <p className="text-muted">
                Scan this once with Google Authenticator or Microsoft Authenticator on your phone.
                From then on, signing in needs your password and a code from that app.
              </p>
              <img
                src={result.qr}
                alt="QR code for your authenticator app"
                width={200}
                height={200}
                className="mx-auto rounded-2xl ring-1 ring-neutral-200"
              />
              <p className="text-center text-sm text-muted">
                Can’t scan? Type this key into the app:
                <code className="mt-1 block font-mono text-base font-semibold break-all text-neutral-950 select-all">
                  {result.secret}
                </code>
              </p>
            </div>
          )}
          {stage !== 'password' && (
            <TextField
              label="6-digit code from the app"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              required
              autoFocus
            />
          )}

          {result?.error && (
            <p role="alert" className="font-medium text-[#B60411]">
              {result.error}
            </p>
          )}
          {result?.reset && (
            <p role="status" className="rounded-2xl bg-[#E8F7EE] p-4 font-medium text-[#0B5E31]">
              If that is the admin email, a link to set a new password is on its way.
            </p>
          )}
          <Button type="submit" className="w-full" disabled={busy || !loaderData.ready}>
            {busy ? 'Checking…' : stage === 'password' ? 'Continue' : 'Sign in'}
          </Button>
        </Form>
        {stage === 'password' && (
          <Form method="post" className="mt-3 text-center">
            <input type="hidden" name="intent" value="reset" />
            <input type="hidden" name="email" value={email} />
            <Button type="submit" variant="ghost" size="sm" disabled={busy || !email}>
              Forgot password?
            </Button>
          </Form>
        )}
      </div>
    </main>
  );
}
