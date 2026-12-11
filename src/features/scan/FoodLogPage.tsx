import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { FoodLog } from './components/FoodLog';
import { evaluateDemoLabel } from '@/features/demo/demoLabels';
import { useState } from 'react';

export function FoodLogPage() {
  const [tryExample, setTryExample] = useState(false);
  const slots = tryExample ? [evaluateDemoLabel('a',true).comparison,evaluateDemoLabel('b',true).comparison] : [];
  return <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-7 sm:px-8">
    <Helmet><title>Food log | NutriGuardAI</title></Helmet>
    <h1 className="text-4xl font-extrabold tracking-tight">Food log</h1>
    <p className="mt-2 text-sm text-slate-700">Log a portion using a checked label.</p>
    <div className="mt-4 flex flex-wrap gap-3">
      <Link to="/label-compare" className="inline-flex min-h-11 items-center rounded-full bg-emerald-800 px-4 font-semibold text-white">Check and log a real label</Link>
      <button type="button" onClick={()=>setTryExample(!tryExample)} className="min-h-11 rounded-full border border-emerald-700 px-4 font-semibold text-emerald-900">{tryExample?'Clear sample':'Try sample portions'}</button>
    </div>
    {tryExample && <><p className="mt-3 text-sm font-semibold text-rose-800">Fictional labels · Session only</p><FoodLog key="sample" slots={slots}/></>}
  </div>;
}
