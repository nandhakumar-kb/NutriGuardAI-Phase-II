import { useState, useCallback, useEffect, useRef } from 'react';
import { useDropzone, type FileRejection } from 'react-dropzone';
import { Camera, ChevronRight, CircleAlert, LoaderCircle, PencilLine, UploadCloud } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useAppStore } from '@/store/useAppStore';
import { createLabelComparisonSnapshot, createLabelDraft, createVerifiedLabelProduct, type LabelComparisonSnapshot, type LabelDraft } from '../labelReview';
import { LabelReview } from './LabelReview';
import { PackagedComparison } from './PackagedComparison';
import { FoodLog } from './FoodLog';

// Keep the short list of label choices available before catalogue/results load.
const labelCategories = [
  'Biscuits', 'Chips & Snacks', 'Chocolates', 'Cream Biscuits', 'Dairy Drinks', 'Drinks',
  'Health Drinks', 'Ice Cream', 'Milk', 'Milkshakes', 'Muesli & Cereals', 'Protein Bars', 'Seeds', 'Other',
];
const maxPhotoBytes = 5 * 1024 * 1024;

function PhotoPreview({ file }: { file: File }) {
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreview({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!preview || preview.file !== file) return null;

  return (
    <a
      href={preview.url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-4 block rounded-2xl border border-slate-200 bg-slate-50 p-2 text-center text-sm font-semibold text-emerald-800 focus:outline-2 focus:outline-offset-2 focus:outline-emerald-700"
    >
      <img src={preview.url} alt="Your uploaded package label" className="mx-auto max-h-80 w-full rounded-xl object-contain" />
      <span className="mt-2 block">Open full-size photo</span>
    </a>
  );
}

export function UploadBox({ onUploadSuccess }: { onUploadSuccess: (productId: 'custom') => void }) {
  const [comparison, setComparison] = useState<[LabelComparisonSnapshot | null, LabelComparisonSnapshot | null]>([null, null]);
  const [savedSlot, setSavedSlot] = useState<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [draft, setDraft] = useState<LabelDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [triedPhoto, setTriedPhoto] = useState(false);
  const [notice, setNotice] = useState('');
  const requestVersion = useRef(0);
  const readController = useRef<AbortController | null>(null);
  const setDynamicProduct = useAppStore((state) => state.setDynamicProduct);

  useEffect(() => () => { requestVersion.current += 1; readController.current?.abort(); }, []);

  const onDrop = useCallback((accepted: File[], rejected: FileRejection[]) => {
    if (rejected.length) {
      setNotice('Choose one JPG, PNG or WebP photo under 5 MB.');
      return;
    }
    if (!accepted[0]) return;
    requestVersion.current += 1;
    readController.current?.abort();
    setBusy(false);
    setTriedPhoto(false);
    setNotice('');
    setFile(accepted[0]);
    setDraft(createLabelDraft('photo'));
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'] },
    multiple: false,
    maxSize: maxPhotoBytes,
  });

  function startManual() {
    requestVersion.current += 1;
    readController.current?.abort();
    setFile(null);
    setBusy(false);
    setTriedPhoto(false);
    setNotice('');
    setDraft(createLabelDraft('manual'));
  }

  function changeDraft(next: LabelDraft) {
    if (!busy) setDraft(next);
  }

  async function suggestFromPhoto() {
    if (!file || busy || triedPhoto) return;
    const version = ++requestVersion.current;
    const controller = new AbortController();
    readController.current = controller;
    let timeout = 0;
    setBusy(true);
    setTriedPhoto(true);
    setNotice('');
    try {
      const { readLabelPhoto } = await import('../readLabelPhoto');
      const suggestion = await Promise.race([readLabelPhoto(file, controller.signal), new Promise<never>((_,reject) => {
        timeout = window.setTimeout(() => { controller.abort(); reject(new Error('Reader timeout')); }, 30000);
      })]);
      if (requestVersion.current !== version) return;
      setDraft(suggestion);
      setNotice(Object.values(suggestion.nutrients).some(Boolean)
        ? 'Suggestions are ready. Check every field and unit against the photo before scoring.'
        : 'No nutrition values could be read. Replace the photo or type the exact values you can see.');
    } catch {
      if (requestVersion.current === version) setNotice('The photo reader couldn’t finish. You can type the values from the photo or choose a clearer photo.');
    } finally {
      window.clearTimeout(timeout);
      if (requestVersion.current === version) { setBusy(false); readController.current = null; }
    }
  }

  function verify() {
    if (!draft || busy) return;
    const product = createVerifiedLabelProduct(draft);
    if (!product) return;
    setDynamicProduct(product);
    onUploadSuccess('custom');
  }

  function saveComparison() {
    if (!draft || busy) return;
    const item = createLabelComparisonSnapshot(draft);
    const index = comparison.findIndex(slot => slot === null);
    if (!item || index < 0) return;
    setComparison(index === 0 ? [item, comparison[1]] : [comparison[0], item]);
    setSavedSlot(index);
    startManual();
  }

  function removeComparison(index: number) {
    setComparison(index === 0 ? [null, comparison[1]] : [comparison[0], null]);
    setSavedSlot(null);
  }

  const hasCurrentEdits = Boolean(draft && (
    draft.confirmed || draft.name || draft.category || draft.basis || draft.ingredients ||
    draft.allergens || draft.additives || Object.values(draft.nutrients).some(Boolean)
  ));

  return (
    <>
    <div className={draft ? 'grid items-start gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]' : 'mx-auto max-w-2xl'}>
      <section className="rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6" aria-labelledby="label-source-heading">
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-800"><Camera className="size-5" aria-hidden="true" /></span>
          <div>
            <h2 id="label-source-heading" className="text-xl font-bold tracking-tight text-slate-900">1. Add a package label</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">Take a clear photo of the nutrition panel and ingredient list together, or type what’s on the package.</p>
          </div>
        </div>
        <div
          {...getRootProps({ role: 'button', 'aria-label': file ? 'Replace label photo' : 'Choose label photo' })}
          className={`mt-4 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center focus:outline-2 focus:outline-offset-2 focus:outline-emerald-700 ${isDragActive ? 'border-emerald-700 bg-emerald-50' : 'border-slate-300 bg-slate-50 hover:border-emerald-600'}`}
        >
          <input {...getInputProps()} />
          <UploadCloud className="size-7 text-emerald-700" aria-hidden="true" />
          <span className="text-sm font-bold text-slate-900">{file ? 'Replace label photo' : 'Choose or drop a label photo'}</span>
          <span className="text-xs font-medium text-slate-600">JPG, PNG or WebP · Up to 5 MB</span>
        </div>

        {file && <PhotoPreview file={file} />}
        {file && (
          <div className="mt-3">
            <button
              type="button"
              disabled={busy || triedPhoto || hasCurrentEdits}
              onClick={suggestFromPhoto}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-100 px-3 text-sm font-semibold text-emerald-950 hover:bg-emerald-200 focus:outline-2 focus:outline-offset-2 focus:outline-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-600"
            >
              {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              {busy ? 'Reading the label…' : triedPhoto ? 'Photo reading finished' : 'Read values from photo'}
            </button>
            {!triedPhoto && <p className="mt-2 text-xs text-slate-600">{hasCurrentEdits ? 'Suggestions are disabled after you start editing this review.' : 'Reads English text in your browser. The photo is not uploaded. You can enter values yourself instead.'}</p>}
          </div>
        )}

        <div aria-live="polite">
          {notice && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>{notice}</p>
            </div>
          )}
        </div>

        {draft?.source !== 'manual' && (
          <button type="button" onClick={startManual} className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus:outline-2 focus:outline-offset-2 focus:outline-emerald-700">
            <PencilLine className="size-4" aria-hidden="true" /> Enter from package by hand
          </button>
        )}
        {draft?.source === 'manual' && <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">Manual entry selected. Keep the package beside you while you fill in the form.</p>}
        <Link to="/products" className="mt-4 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-emerald-800 underline-offset-4 hover:underline focus:outline-2 focus:outline-offset-2 focus:outline-emerald-700">
          Browse existing catalogue instead <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </section>
      {draft && (
        <fieldset disabled={busy} aria-busy={busy} className="min-w-0">
          <LabelReview draft={draft} categories={labelCategories} onChange={changeDraft} onVerify={verify}
            onSaveComparison={saveComparison} comparisonFull={comparison.every(Boolean)} />
        </fieldset>
      )}
    </div>
    <PackagedComparison slots={comparison} savedSlot={savedSlot} onRemove={removeComparison} />
    <FoodLog slots={comparison} />
    </>
  );
}
