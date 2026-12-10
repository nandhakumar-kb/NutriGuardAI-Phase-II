import { lazy, Suspense } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useAppStore } from '@/store/useAppStore';
import { UploadBox } from './components/UploadBox';

const ScanResults = lazy(() => import('./ScanResults').then(({ ScanResults }) => ({ default: ScanResults })));

export function Scan() {
  const { id } = useParams();
  const navigate = useNavigate();
  const hasReviewedLabel = useAppStore((state) => Boolean(state.dynamicProduct));
  const activeId = id === 'custom' && hasReviewedLabel
    ? 'custom'
    : id && /^\d+$/.test(id) ? Number(id) : null;

  if (activeId !== null) {
    return (
      <Suspense fallback={<p role="status" className="mx-auto py-12 text-sm text-slate-700">Preparing your result…</p>}>
        <ScanResults activeId={activeId} />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 via-white to-slate-50 py-8 sm:py-12">
      <Helmet>
        <title>Review a Label - NutriGuardAI</title>
      </Helmet>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <header className="mb-7 text-center sm:mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800">NutriGuardAI · Phase II</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Check the label before you score</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-700 sm:text-base">Add a package label, review the numbers and ingredients, then see the NutriGuard score.</p>
          {id && <p className="mt-3 text-sm font-medium text-slate-600">{id === 'custom' ? 'This review isn’t saved after you reload. Start a new label review below.' : 'This catalogue product could not be found.'}</p>}
        </header>
        <UploadBox onUploadSuccess={() => navigate('/product/custom')} />
      </div>
    </div>
  );
}
