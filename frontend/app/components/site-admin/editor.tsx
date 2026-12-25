import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
  PencilLine,
  Trash2,
} from 'lucide-react';
import { useEffect, useId, useRef, useState, type TextareaHTMLAttributes } from 'react';
import { useBlocker } from 'react-router';
import type { SectionName } from '../../lib/site-schema';
import { cn } from '../../lib/cn';
import { adminContainer } from './AdminFrame';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';

/** Sends JSON to the admin's own server and always comes back with an answer to show. */
export async function postAdmin<T>(
  path: string,
  body: BodyInit,
): Promise<{ ok: true; value: T } | { ok: false; error: string }> {
  try {
    const response = await fetch(path, {
      method: 'POST',
      body,
      headers: typeof body === 'string' ? { 'content-type': 'application/json' } : undefined,
    });
    if (response.redirected) {
      return { ok: false, error: 'You were signed out. Sign in again in a new tab, then save.' };
    }
    const result = (await response.json()) as { value?: T; error?: string };
    return response.ok
      ? { ok: true, value: result.value as T }
      : { ok: false, error: result.error ?? 'That didn’t work. Please try again.' };
  } catch {
    return { ok: false, error: 'No connection. Check your internet and try again.' };
  }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Two kinds of edit. `change` is for typing: it waits for "Save changes", so a half-written
 * sentence never goes live. `act` is for clicks such as add, remove, hide or move: it saves at
 * once, and leaves any unfinished typing out of what it saves.
 */
export function useEditor<T>(section: SectionName, saved: T) {
  const [draft, setDraft] = useState(saved);
  const [stored, setStored] = useState(saved);
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState('');
  /** What the website should hold; ahead of `stored` while a save is on its way. */
  const wanted = useRef(saved);
  /** The same as `stored`, for callbacks that started before the last save finished. */
  const reached = useRef(saved);
  const sending = useRef(false);
  const dirty = !same(draft, stored);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => {
    if (state !== 'saved') return;
    const timer = setTimeout(() => setState('idle'), 5000);
    return () => clearTimeout(timer);
  }, [state]);

  // Leaving while a save is on its way waits for it, then carries on by itself.
  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (blocker.state === 'blocked' && !dirty) blocker.proceed();
  }, [blocker, dirty]);

  /** One save at a time, in order, so quick clicks can't overtake each other. */
  const send = async (value: T) => {
    wanted.current = value;
    if (sending.current) return;
    sending.current = true;
    setState('saving');
    setError('');
    let problem = '';
    while (!problem && !same(reached.current, wanted.current)) {
      const next = wanted.current;
      const result = await postAdmin(`/admin/save/${section}`, JSON.stringify(next));
      if (result.ok) reached.current = next;
      else problem = result.error;
    }
    // After a problem the edit stays on screen as unsaved, so "Save changes" tries again.
    wanted.current = reached.current;
    sending.current = false;
    setStored(reached.current);
    setError(problem);
    setState(problem ? 'idle' : 'saved');
  };

  const change = (update: (current: T) => T) => {
    setDraft(update);
    setState((now) => (now === 'saved' ? 'idle' : now));
    setError('');
  };
  /** `update` runs twice, on the screen's copy and the saved one, so make new ids outside it. */
  const act = (update: (current: T) => T) => {
    setDraft(update);
    const next = update(wanted.current);
    if (!same(next, wanted.current)) void send(next);
  };
  const leaving = {
    asked: blocker.state === 'blocked' && dirty && state !== 'saving',
    stay: () => blocker.reset?.(),
    leave: () => blocker.proceed?.(),
  };
  return {
    draft,
    change,
    act,
    bar: { dirty, state, error, leaving, save: () => send(draft) },
  };
}

/** Slides up when there is something to save or say, and stays out of the way otherwise. */
export function SaveBar({ bar }: { bar: ReturnType<typeof useEditor>['bar'] }) {
  const shown = bar.dirty || bar.state !== 'idle' || bar.error !== '';
  return (
    <>
      <ConfirmDialog
        open={bar.leaving.asked}
        icon={PencilLine}
        title="Leave without saving?"
        confirmLabel="Leave"
        cancelLabel="Stay here"
        onConfirm={bar.leaving.leave}
        onCancel={bar.leaving.stay}
      >
        You typed something that isn’t saved yet. If you leave, it will be lost.
      </ConfirmDialog>
      <div
        inert={!shown}
        className={cn(
          'fixed inset-x-0 bottom-0 z-20 border-t border-neutral-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_32px_-20px_rgb(31_36_43/0.35)] transition-transform duration-300 lg:left-64',
          !shown && 'translate-y-full',
        )}
      >
        <div className={`${adminContainer} flex min-h-18 items-center justify-between gap-4 py-3`}>
          <p aria-live="polite" className="font-medium">
            {bar.error ? (
              <span className="text-[#B60411]">{bar.error}</span>
            ) : bar.state === 'saved' ? (
              <span className="flex items-center gap-2 text-[#0B5E31]">
                <CheckCircle2 size={18} className="shrink-0" />
                Saved. The website updates within a minute.
              </span>
            ) : bar.state === 'saving' ? (
              <span className="flex items-center gap-2">
                <LoaderCircle size={18} className="shrink-0 motion-safe:animate-spin" />
                Saving…
              </span>
            ) : (
              bar.dirty && 'You have unsaved changes.'
            )}
          </p>
          {bar.dirty && bar.state !== 'saving' && (
            <Button onClick={() => void bar.save()} className="shrink-0">
              {bar.error ? 'Try again' : 'Save changes'}
            </Button>
          )}
        </div>
      </div>
    </>
  );
}

/** One item in an editable list. */
export const listCard =
  'rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgb(31_36_43/0.05)] ring-1 ring-neutral-200';

export const HiddenNote = () => (
  <p className="mb-2 text-sm font-semibold text-[#B60411]">Hidden from the website</p>
);

/** Remembers the item just added, then scrolls to it and starts typing in its first box. */
export function useFocusNew() {
  const [added, setAdded] = useState('');
  useEffect(() => {
    if (!added) return;
    document.querySelector<HTMLInputElement>(`#item-${added} input:not([type=file])`)?.focus();
  }, [added]);
  return () => {
    const id = crypto.randomUUID();
    setAdded(id);
    return id;
  };
}

export function FilterTabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
}: {
  label: string;
  tabs: Array<{ value: T; label: string; count: number }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="-mx-1 flex gap-2 overflow-x-auto p-1 lg:flex-wrap"
    >
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          aria-pressed={tab.value === value}
          onClick={() => onChange(tab.value)}
          className={cn(
            'flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-4 font-semibold ring-1 transition',
            tab.value === value
              ? 'bg-neutral-950 text-white ring-neutral-950'
              : 'bg-white text-neutral-700 ring-neutral-200 hover:text-neutral-950 hover:ring-neutral-300',
          )}
        >
          {tab.label}
          <span
            className={cn(
              'rounded-md px-1.5 text-sm tabular-nums',
              tab.value === value ? 'bg-white/20' : 'bg-neutral-100 text-neutral-700',
            )}
          >
            {tab.count}
          </span>
        </button>
      ))}
    </div>
  );
}

export function TextArea({
  label,
  hint,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
      <textarea
        id={id}
        rows={3}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-2 block w-full rounded-2xl bg-white px-4 py-3 text-base ring-1 ring-neutral-300 outline-none focus:ring-2 focus:ring-secondary-500"
        {...props}
      />
    </div>
  );
}

/** Moves the item with this id one place up or down among the items that match `peers`. */
export function move<T extends { id: string }>(
  list: T[],
  id: string,
  step: 1 | -1,
  peers: (item: T) => boolean = () => true,
): T[] {
  const index = list.findIndex((item) => item.id === id);
  if (index < 0) return list;
  let target = index + step;
  while (list[target] !== undefined && !peers(list[target] as T)) target += step;
  const [from, to] = [list[index], list[target]];
  if (from === undefined || to === undefined) return list;
  return list.map((item, at) => (at === index ? to : at === target ? from : item));
}

const iconButton =
  'grid size-11 place-items-center rounded-lg text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-30';

/** Up, down, show/hide and remove, the same on every list. */
export function ItemControls({
  name,
  visible,
  onMove,
  onVisible,
  onRemove,
}: {
  name: string;
  visible?: boolean;
  onMove: (step: 1 | -1) => void;
  onVisible?: () => void;
  /** Left out when the item can't be removed. */
  onRemove?: () => void;
}) {
  const [asking, setAsking] = useState(false);
  return (
    <div className="flex items-center">
      <button
        type="button"
        className={iconButton}
        aria-label={`Move ${name} up`}
        onClick={() => onMove(-1)}
      >
        <ArrowUp size={18} />
      </button>
      <button
        type="button"
        className={iconButton}
        aria-label={`Move ${name} down`}
        onClick={() => onMove(1)}
      >
        <ArrowDown size={18} />
      </button>
      {onVisible && (
        <button
          type="button"
          className={cn(iconButton, !visible && 'text-[#B60411]')}
          aria-label={visible ? `Hide ${name} from the website` : `Show ${name} on the website`}
          onClick={onVisible}
        >
          {visible ? <Eye size={18} /> : <EyeOff size={18} />}
        </button>
      )}
      {onRemove && (
        <button
          type="button"
          className={cn(iconButton, 'ml-auto hover:bg-[#FEF4F3] hover:text-[#B60411]')}
          aria-label={`Remove ${name}`}
          onClick={() => setAsking(true)}
        >
          <Trash2 size={18} />
        </button>
      )}
      <ConfirmDialog
        open={asking}
        icon={Trash2}
        title={`Delete ${name}?`}
        confirmLabel="Delete"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          onRemove?.();
        }}
      >
        It comes off the website straight away. This can’t be undone.
      </ConfirmDialog>
    </div>
  );
}
