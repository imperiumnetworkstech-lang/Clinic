import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const getAll = vi.fn();
vi.mock('../app/lib/firebase.server', () => ({
  firebaseConfigured: () => true,
  db: () => ({ getAll, collection: () => ({ doc: () => ({ set: () => Promise.resolve() }) }) }),
}));
vi.mock('../app/lib/media-store.server', () => ({ removePhotos: () => Promise.resolve() }));

const empty = () => Promise.resolve([]);
const never = () => new Promise(() => undefined);

describe('what visitors see while the database is slow', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetModules();
    getAll.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it('shows the last copy at once and refreshes it behind the scenes', async () => {
    const { loadEdits } = await import('../app/lib/site-store.server');
    getAll.mockImplementation(empty);
    await loadEdits();
    vi.advanceTimersByTime(40_000);
    getAll.mockImplementation(never);
    await expect(loadEdits()).resolves.toEqual({});
    expect(getAll).toHaveBeenCalledTimes(2);
  });

  it('waits once when there is no copy, hides the gallery, then stops waiting', async () => {
    const { loadEdits } = await import('../app/lib/site-store.server');
    getAll.mockImplementation(never);
    const hidden = { gallery: { sections: [], items: [] } };
    const first = loadEdits();
    await vi.advanceTimersByTimeAsync(3000);
    await expect(first).resolves.toEqual(hidden);
    await expect(loadEdits()).resolves.toEqual(hidden);
    expect(getAll).toHaveBeenCalledTimes(1);
  });

  it('reads again straight after a save', async () => {
    const { loadEdits, saveSection } = await import('../app/lib/site-store.server');
    getAll.mockImplementation(empty);
    await loadEdits();
    await saveSection('faqs', []);
    await loadEdits();
    expect(getAll).toHaveBeenCalledTimes(3);
  });
});
