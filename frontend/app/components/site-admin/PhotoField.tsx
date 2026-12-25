import { ImageUp } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { compress, preparePhoto, type PhotoPlan } from '../../lib/photo-prep';
import type { SitePhoto, UploadedPhoto } from '../../lib/site';
import { Picture } from '../Picture';
import { Button } from '../ui/Button';
import { Sheet } from '../ui/Sheet';
import { postAdmin } from './editor';

/** Longest sides of the two stored sizes; the small one matches Picture's srcset. */
const LARGE = 1600;
const SMALL = 720;

function Slider({
  label,
  value,
  min = 0,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block font-semibold">
      {label}
      <input
        type="range"
        min={min}
        max={1}
        step={0.01}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 h-11 w-full accent-primary-600"
      />
    </label>
  );
}

/** The current photo with a button to replace it. Patient photos can't skip the privacy step. */
export function PhotoField({
  label,
  value,
  ratio,
  patient = false,
  onChange,
}: {
  label: string;
  value: SitePhoto | null;
  ratio: number | null;
  patient?: boolean;
  onChange: (photo: UploadedPhoto) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const problemId = useId();
  const [photo, setPhoto] = useState<ImageBitmap | null>(null);
  const [position, setPosition] = useState(0.5);
  const [blurTo, setBlurTo] = useState(0.6);
  const [closeUp, setCloseUp] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const plan: PhotoPlan = {
    ratio: patient && closeUp ? 3 / 2 : ratio,
    position,
    blurTo: patient && !closeUp ? blurTo : 0,
  };
  const { ratio: shape, blurTo: line } = plan;

  useEffect(() => {
    if (!photo) return;
    // The sheet mounts its content after this effect is queued.
    const frame = requestAnimationFrame(() => {
      const canvas = preparePhoto(photo, { ratio: shape, position, blurTo: line }, 640);
      canvas.className = 'mx-auto max-h-[42dvh] w-auto max-w-full rounded-2xl';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', 'How the photo will look on the website');
      preview.current?.replaceChildren(canvas);
    });
    return () => cancelAnimationFrame(frame);
  }, [photo, shape, position, line]);

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setAgreed(false);
    setCloseUp(false);
    setPosition(0.5);
    try {
      setPhoto(await createImageBitmap(file, { imageOrientation: 'from-image' }));
    } catch {
      setError('This file can’t be opened. Please use a JPG or PNG photo.');
    }
  };

  const upload = async () => {
    if (!photo) return;
    setBusy(true);
    setError('');
    const large = preparePhoto(photo, plan, LARGE);
    const form = new FormData();
    form.set('large', await compress(large));
    form.set('small', await compress(preparePhoto(photo, plan, SMALL)));
    form.set('width', String(large.width));
    form.set('height', String(large.height));
    const result = await postAdmin<UploadedPhoto>('/admin/upload', form);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onChange(result.value);
    setPhoto(null);
  };

  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      <button
        type="button"
        onClick={() => input.current?.click()}
        aria-label={`${value ? 'Replace' : 'Choose'} photo: ${label}`}
        aria-describedby={error ? problemId : undefined}
        className="group relative mt-1.5 grid min-h-28 w-full place-items-center overflow-hidden rounded-2xl bg-neutral-100 ring-1 ring-neutral-200"
      >
        {value && (
          <Picture
            name={value}
            alt=""
            sizes="220px"
            className="block w-full"
            imgClassName="max-h-64 w-full object-contain"
          />
        )}
        <span
          className={
            value
              ? 'absolute right-2 bottom-2 flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-sm font-semibold shadow'
              : 'flex items-center gap-2 font-semibold text-primary-700'
          }
        >
          <ImageUp size={16} />
          {value ? 'Replace' : 'Choose photo'}
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label={`${label} file`}
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => {
          void choose(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      {error && !photo && (
        <p id={problemId} role="alert" className="mt-1.5 text-sm font-medium text-[#B60411]">
          {error}
        </p>
      )}

      <Sheet
        open={photo !== null}
        onOpenChange={(open) => !open && !busy && setPhoto(null)}
        title={patient ? 'Protect the patient’s privacy' : 'Check the photo'}
        description={
          patient
            ? 'Move the line down until the eyes and nose are fully blurred. Nobody should be able to tell who it is.'
            : 'This is how it will look on the website.'
        }
      >
        <div ref={preview} className="mt-4" />
        <div className="mt-4 space-y-3">
          {patient && !closeUp && (
            <Slider label="Blur down to here" value={blurTo} min={0.3} onChange={setBlurTo} />
          )}
          {plan.ratio !== null && (
            <Slider label="Move the photo in its frame" value={position} onChange={setPosition} />
          )}
          {patient && (
            <>
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  checked={closeUp}
                  onChange={(event) => setCloseUp(event.target.checked)}
                  className="size-5 shrink-0 accent-primary-600"
                />
                This is a close-up of teeth only, with no face in it
              </label>
              <label className="flex min-h-11 items-center gap-3 rounded-2xl bg-surface p-4 font-semibold">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(event) => setAgreed(event.target.checked)}
                  className="size-5 shrink-0 accent-primary-600"
                />
                The patient agreed in writing, and nobody can recognise them here
              </label>
            </>
          )}
        </div>
        {error && (
          <p role="alert" className="mt-3 text-sm font-medium text-[#B60411]">
            {error}
          </p>
        )}
        <Button
          className="mt-5 w-full"
          disabled={busy || (patient && !agreed)}
          onClick={() => void upload()}
        >
          {busy ? 'Uploading…' : 'Use this photo'}
        </Button>
      </Sheet>
    </div>
  );
}
