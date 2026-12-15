import { projectTitle } from '@/project';
import { lazy, Suspense } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useAppStore } from '@/store/useAppStore';
import { FoodNavigation } from '@/features/produce/FoodNavigation';
import { UploadBox } from './components/UploadBox';

const Demo = lazy(() => import('../demo/Demo').then(({Demo})=>({default:Demo})));
const ScanResults = lazy(() => import('./ScanResults').then(({ ScanResults }) => ({ default: ScanResults })));

export function Scan() {
  const practice = new URLSearchParams(useLocation().search).get('practice') === '1';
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
    <div className="min-h-screen bg-white py-8 sm:py-12">
      <Helmet>
        <title>{('Compare Package Labels') + ' | ' + projectTitle}</title>
      </Helmet>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <FoodNavigation />
        <header className="mb-6 rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm sm:mb-8 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800">Farmeasy · Phase II</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-emerald-950 sm:text-4xl">Compare package labels</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-700 sm:text-base">Enter values from your packages to compare the same amount of each food.</p>
          <Link to="?chef=1" className="mt-3 inline-flex min-h-10 items-center font-semibold text-rose-800 underline underline-offset-4">Need help reading a label?</Link>
          {id && <p className="mt-3 text-sm font-medium text-slate-600">{id === 'custom' ? 'This review isn’t saved after you reload. Start a new label review below.' : 'This catalogue product could not be found.'}</p>}
        </header>
        <details open={practice} className="my-4 rounded-xl border border-emerald-200 p-4">
          <summary className="cursor-pointer font-bold text-emerald-900">Practise with a sample label</summary>
          <Demo />
        </details>
        <UploadBox onUploadSuccess={() => navigate('/product/custom')} />
      </div>
    </div>
  );
}
