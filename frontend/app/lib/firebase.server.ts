import { existsSync, readFileSync } from 'node:fs';
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { initializeFirestore, type Firestore } from 'firebase-admin/firestore';

/**
 * The only door to Firebase. Runs on the website's server, never in a browser, so the service
 * account key stays private and firebase/*.rules can refuse everyone else.
 *
 * FIREBASE_SERVICE_ACCOUNT  the key file's contents (Vercel), or a path to the file (local)
 * FIREBASE_WEB_API_KEY      used to check the owner's password
 * ADMIN_EMAIL               the one account that may open /admin
 */
interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

const emulated = Boolean(process.env.FIRESTORE_EMULATOR_HOST);

export function firebaseConfigured(): boolean {
  return emulated || Boolean(process.env.FIREBASE_SERVICE_ACCOUNT);
}

/**
 * Reads the key from however a hosting panel stored it: plain, base64, in quotes, with escaped
 * quotes, or with the key's line breaks turned into real ones.
 */
export function readServiceAccount(raw: string): ServiceAccount | null {
  const value = raw.trim().replace(/^(['"])([^]*)\1$/, '$2');
  const text = value.startsWith('{') ? value : Buffer.from(value, 'base64').toString('utf8');
  const oneLine = text.replace(/\r?\n/g, '\\n');
  const tries = [text, oneLine.replace(/([{,])\\n\s*|\\n\s*(})/g, '$1$2')];
  for (const attempt of [...tries, ...tries.map((entry) => entry.replaceAll('\\"', '"'))]) {
    try {
      const { project_id, client_email, private_key } = JSON.parse(
        attempt,
      ) as Partial<ServiceAccount>;
      if (project_id && client_email && private_key) {
        return { project_id, client_email, private_key: private_key.replaceAll('\\n', '\n') };
      }
    } catch {
      // Try the next way of reading it.
    }
  }
  return null;
}

/** The setting itself is wrong, so trying again won't help. */
export class FirebaseKeyError extends Error {}

function serviceAccount(): ServiceAccount {
  const value = (process.env.FIREBASE_SERVICE_ACCOUNT ?? '').trim();
  const isFile = !value.startsWith('{') && value.length < 1000 && existsSync(value);
  const account = readServiceAccount(isFile ? readFileSync(value, 'utf8') : value);
  if (account) return account;
  // The value itself must never appear in an error or a log.
  throw new FirebaseKeyError(
    value.endsWith('.json')
      ? 'FIREBASE_SERVICE_ACCOUNT holds the location of the key file, not its contents'
      : 'FIREBASE_SERVICE_ACCOUNT is not a complete Firebase service account key',
  );
}

function app(): App {
  const [existing] = getApps();
  if (existing) return existing;
  if (emulated) {
    const projectId = process.env.GCLOUD_PROJECT ?? 'demo-expressions';
    return initializeApp({ projectId });
  }
  const account = serviceAccount();
  return initializeApp({
    credential: cert({
      projectId: account.project_id,
      clientEmail: account.client_email,
      privateKey: account.private_key,
    }),
  });
}

/**
 * Plain HTTPS starts faster than gRPC on short-lived serverless functions. Asking again with the same
 * settings returns the same connection, so a code reload while developing doesn't break it.
 */
export const db = (): Firestore => initializeFirestore(app(), { preferRest: !emulated });

export const auth = () => getAuth(app());

/** Seed for keys derived on the server (rate limits); changes with the key file. */
export const serverSecret = () => (emulated ? 'emulator-only' : serviceAccount().private_key);

/** Calls Firebase's sign-in service, which slows down and blocks password guessing itself. */
export async function identityToolkit(method: string, body: object): Promise<Response> {
  const host = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const base = host
    ? `http://${host}/identitytoolkit.googleapis.com`
    : 'https://identitytoolkit.googleapis.com';
  return fetch(`${base}/v1/accounts:${method}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-goog-api-key': process.env.FIREBASE_WEB_API_KEY ?? 'emulator',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
}
