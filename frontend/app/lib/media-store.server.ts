import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Uploaded photos are files in the project folder, `frontend/public/media`. The database only
 * ever holds their links.
 *
 * On a computer they are written straight into that folder. The live site can't write to its own
 * folder (Vercel's is read-only), so there each change is saved to the same folder on GitHub:
 *
 * GITHUB_TOKEN   fine-grained token for this one repository, "Contents: read and write" only
 * GITHUB_REPO    owner/name
 * GITHUB_BRANCH  optional; defaults to main
 */
const FOLDER = 'frontend/public/media';
const localFolder = () => process.env.MEDIA_DIR ?? path.resolve('public/media');
const fileName = (link: string) => link.replace('/media/', '');

interface Repo {
  url: string;
  token: string;
  branch: string;
}

function repository(): Repo | null {
  const { GITHUB_TOKEN: token, GITHUB_REPO: repo, GITHUB_BRANCH: branch } = process.env;
  if (token && repo && /^[\w.-]+\/[\w.-]+$/.test(repo)) {
    return { url: `https://api.github.com/repos/${repo}`, token, branch: branch ?? 'main' };
  }
  if (process.env.VERCEL) throw new Error('GITHUB_TOKEN and GITHUB_REPO are not set');
  return null;
}

const call = ({ url, token }: Repo, method: string, route: string, body?: object) =>
  fetch(`${url}/${route}`, {
    method,
    headers: {
      accept: method === 'GET' ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      authorization: `Bearer ${token}`,
      'user-agent': 'website-admin',
      'x-github-api-version': '2022-11-28',
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });

async function json<T>(repo: Repo, method: string, route: string, body?: object): Promise<T> {
  const response = await call(repo, method, route, body);
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  return (await response.json()) as T;
}

type Sha = { sha: string };

/** Adds or removes files in one commit; a null sha removes the file. */
async function commit(
  repo: Repo,
  message: string,
  files: Array<{ name: string; sha: string | null }>,
): Promise<void> {
  const tree = files.map(({ name, sha }) => ({
    path: `${FOLDER}/${name}`,
    mode: '100644',
    type: 'blob',
    sha,
  }));
  for (let attempt = 1; ; attempt += 1) {
    const { object } = await json<{ object: Sha }>(repo, 'GET', `git/ref/heads/${repo.branch}`);
    const parent = await json<{ tree: Sha }>(repo, 'GET', `git/commits/${object.sha}`);
    const next = await json<Sha>(repo, 'POST', 'git/trees', { base_tree: parent.tree.sha, tree });
    const made = await json<Sha>(repo, 'POST', 'git/commits', {
      message,
      tree: next.sha,
      parents: [object.sha],
    });
    // Never forced: if someone pushed in the meantime, start again from their version.
    const moved = await call(repo, 'PATCH', `git/refs/heads/${repo.branch}`, { sha: made.sha });
    if (moved.ok) return;
    if (attempt === 3) throw new Error(`GitHub answered ${moved.status}`);
  }
}

/** What a photo file really is, going by its first bytes and not by what it claims to be. */
export function photoType(bytes: Buffer): 'webp' | 'jpg' | null {
  if (bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') {
    return 'webp';
  }
  return bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? 'jpg' : null;
}

/** Saves the sizes of one photo together and returns their links, in the same order. */
export async function storePhotos(photos: Buffer[]): Promise<string[]> {
  const names = photos.map(
    (bytes) => `${randomBytes(16).toString('hex')}.${photoType(bytes) ?? 'jpg'}`,
  );
  const repo = repository();
  if (repo) {
    const files = await Promise.all(
      photos.map(async (bytes, index) => {
        const content = bytes.toString('base64');
        const blob = await json<Sha>(repo, 'POST', 'git/blobs', { content, encoding: 'base64' });
        return { name: names[index] ?? '', sha: blob.sha };
      }),
    );
    await commit(repo, 'Add website photo', files);
  } else {
    await mkdir(localFolder(), { recursive: true });
    await Promise.all(
      photos.map((bytes, index) => writeFile(path.join(localFolder(), names[index] ?? ''), bytes)),
    );
  }
  return names.map((name) => `/media/${name}`);
}

export async function removePhotos(links: string[]): Promise<void> {
  if (!links.length) return;
  const repo = repository();
  if (repo) {
    const files = links.map((link) => ({ name: fileName(link), sha: null }));
    await commit(repo, 'Remove website photo', files);
  } else {
    await Promise.all(
      links.map((link) => rm(path.join(localFolder(), fileName(link)), { force: true })),
    );
  }
}

/**
 * Reads a photo that isn't part of the published site yet. A new upload shows at once this way,
 * without waiting for the site to be rebuilt.
 */
export async function readPhoto(name: string): Promise<Buffer | null> {
  const repo = repository();
  if (repo) {
    const response = await call(repo, 'GET', `contents/${FOLDER}/${name}?ref=${repo.branch}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  }
  try {
    return await readFile(path.join(localFolder(), name));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}
