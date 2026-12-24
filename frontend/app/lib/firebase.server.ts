import { existsSync, readFileSync } from 'node:fs';
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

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

function serviceAccount(): ServiceAccount {
  const value = (process.env.FIREBASE_SERVICE_ACCOUNT ?? '').trim();
  const json = value.startsWith('{')
    ? value
    : existsSync(value)
      ? readFileSync(value, 'utf8')
      : Buffer.from(value, 'base64').toString('utf8');
  try {
    const parsed = JSON.parse(json) as Partial<ServiceAccount>;
    if (parsed.project_id && parsed.client_email && parsed.private_key) {
      return parsed as ServiceAccount;
    }
  } catch {
    // Falls through: the value itself must never appear in an error or a log.
  }
  throw new Error('FIREBASE_SERVICE_ACCOUNT is not a valid Firebase service account key');
}

let firestore: Firestore | undefined;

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

export function db(): Firestore {
  if (!firestore) {
    firestore = getFirestore(app());
    // Plain HTTPS starts faster than gRPC on short-lived serverless functions.
    if (!emulated) firestore.settings({ preferRest: true });
  }
  return firestore;
}
export const auth = () => getAuth(app());

/** Seed for keys derived on the server (two-step codes, rate limits); changes with the key file. */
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
