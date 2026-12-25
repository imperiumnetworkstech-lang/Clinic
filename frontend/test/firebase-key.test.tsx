import { describe, expect, it } from 'vitest';
import { readServiceAccount } from '../app/lib/firebase.server';

const key = {
  type: 'service_account',
  project_id: 'demo-site',
  private_key: '-----BEGIN PRIVATE KEY-----\nZmFrZQ==\nZGVtbw==\n-----END PRIVATE KEY-----\n',
  client_email: 'demo@demo-site.iam.gserviceaccount.com',
};
const file = JSON.stringify(key, null, 2);
const line = JSON.stringify(key);

describe('the Firebase key, however the host stored it', () => {
  it.each([
    ['the file as it is', file],
    ['Windows line endings', file.replaceAll('\n', '\r\n')],
    ['one line', line],
    ['in quotes', `'${line}'`],
    ['escaped quotes', line.replaceAll('"', '\\"')],
    ['base64', Buffer.from(file).toString('base64')],
    ['real line breaks inside the key', line.replaceAll('\\n', '\n')],
    ['real line breaks everywhere', file.replaceAll('\\n', '\n')],
    ['doubled backslashes', line.replaceAll('\\n', '\\\\n')],
  ])('%s', (_, value) => {
    const { project_id, private_key, client_email } = key;
    expect(readServiceAccount(value)).toEqual({ project_id, private_key, client_email });
  });

  it.each(['', './.secrets/firebase-key.json', '{"project_id":"demo"}', line.slice(0, 80)])(
    'refuses %s',
    (value) => expect(readServiceAccount(value)).toBeNull(),
  );
});
