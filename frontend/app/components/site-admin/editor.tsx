import { ArrowDown, ArrowUp, CheckCircle2, Eye, EyeOff, Trash2 } from 'lucide-react';
import { useEffect, useId, useState, type TextareaHTMLAttributes } from 'react';
import { useBlocker } from 'react-router';
import type { SectionName } from '../../lib/site-schema';
import { cn } from '../../lib/cn';
import { adminContainer } from './AdminFrame';
import { Button } from '../ui/Button';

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

/** Holds the changes on screen until "Save", and warns before they are lost. */
export function useEditor<T>(section: SectionName, saved: T) {
  const [draft, setDraft] = useState(saved);
  const [dirty, setDirty] = useState(false);
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm('Leave without saving your changes?')) blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  const change = (update: (current: T) => T) => {
    setDraft(update);
    setDirty(true);
    setState('idle');
  };
  const save = async () => {
    setState('saving');
    setError('');
    const result = await postAdmin(`/admin/save/${section}`, JSON.stringify(draft));
    if (result.ok) setDirty(false);
    else setError(result.error);
    setState(result.ok ? 'saved' : 'idle');
  };
  return { draft, change, bar: { dirty, state, error, save } };
}

/** Slides up when there is something to save or say, and stays out of the way otherwise. */
export function SaveBar({ bar }: { bar: ReturnType<typeof useEditor>['bar'] }) {
  const shown = bar.dirty || bar.state !== 'idle' || bar.error !== '';
  return (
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
          ) : (
            bar.dirty && 'You have unsaved changes.'
          )}
        </p>
        {(bar.dirty || bar.state === 'saving') && (
          <Button
            onClick={() => void bar.save()}
            disabled={bar.state === 'saving'}
            className="shrink-0"
          >
            {bar.state === 'saving' ? 'Saving…' : 'Save changes'}
          </Button>
        )}
      </div>
    </div>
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

/** Moves an item one place up or down among the items that match `peers`. */
export function move<T>(list: T[], index: number, step: 1 | -1, peers: (item: T) => boolean): T[] {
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
          onClick={() => {
            if (window.confirm(`Remove ${name}? This takes effect when you save.`)) onRemove();
          }}
        >
          <Trash2 size={18} />
        </button>
      )}
    </div>
  );
}
