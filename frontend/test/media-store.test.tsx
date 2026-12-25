import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { photoType, readPhoto, removePhotos, storePhotos } from '../app/lib/media-store.server';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('photos on a computer', () => {
  it('names a photo by what it really is', () => {
    expect(photoType(Buffer.from('RIFF\0\0\0\0WEBPVP8 '))).toBe('webp');
    expect(photoType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpg');
    expect(photoType(Buffer.from('<svg onload="x">'))).toBeNull();
  });

  it('writes to the folder, reads back and removes', async () => {
    const folder = await mkdtemp(path.join(tmpdir(), 'media-'));
    vi.stubEnv('MEDIA_DIR', folder);
    vi.stubEnv('GITHUB_TOKEN', '');
    const links = await storePhotos([Buffer.from('large'), Buffer.from('small')]);
    expect(links[0]).toMatch(/^\/media\/[a-f0-9]{32}\.jpg$/);
    const name = links[0]?.replace('/media/', '') ?? '';
    expect((await readPhoto(name))?.toString()).toBe('large');
    await removePhotos(links);
    expect(await readdir(folder)).toEqual([]);
    expect(await readPhoto(name)).toBeNull();
    await rm(folder, { recursive: true });
  });
});

describe('photos on the live site', () => {
  /** A stand-in for GitHub that can refuse the first branch updates, as after a parallel push. */
  function github(refusals = 0) {
    const calls: Array<{ method: string; route: string; body: Record<string, unknown> }> = [];
    vi.stubEnv('GITHUB_TOKEN', 'test');
    vi.stubEnv('GITHUB_REPO', 'demo/site');
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      const route = url.replace('https://api.github.com/repos/demo/site/', '');
      const method = init.method ?? 'GET';
      calls.push({ method, route, body: init.body ? JSON.parse(String(init.body)) : {} });
      if (method === 'PATCH' && refusals-- > 0) return Response.json({}, { status: 422 });
      return Response.json({ sha: 'new', object: { sha: 'head' }, tree: { sha: 'tree' } });
    });
    return calls;
  }

  it('saves both sizes in one commit inside the media folder, never forced', async () => {
    const calls = github(1);
    await storePhotos([Buffer.from('large'), Buffer.from('small')]);
    const tree = calls.find((call) => call.route === 'git/trees')?.body.tree as { path: string }[];
    expect(tree).toHaveLength(2);
    expect(tree.every((file) => file.path.startsWith('frontend/public/media/'))).toBe(true);
    const moves = calls.filter((call) => call.method === 'PATCH');
    expect(moves).toHaveLength(2);
    expect(moves.every((call) => !('force' in call.body))).toBe(true);
  });

  it('removes a photo by deleting its file', async () => {
    const calls = github();
    await removePhotos(['/media/a.jpg']);
    expect(calls.find((call) => call.route === 'git/trees')?.body.tree).toEqual([
      { path: 'frontend/public/media/a.jpg', mode: '100644', type: 'blob', sha: null },
    ]);
  });

  it('refuses to pretend a photo was saved when Vercel has no GitHub settings', async () => {
    vi.stubEnv('GITHUB_TOKEN', '');
    vi.stubEnv('VERCEL', '1');
    await expect(storePhotos([Buffer.from('x')])).rejects.toThrow('GITHUB_TOKEN');
  });
});
