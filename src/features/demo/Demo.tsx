import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { labelFields, type LabelComparisonSnapshot } from '@/features/scan/labelReview';
import { PackagedComparison } from '@/features/scan/components/PackagedComparison';
import { FoodLog } from '@/features/scan/components/FoodLog';
import { calculateNutriGuardScore, getGradeAndColor } from '@/utils';
import { evaluateDemoLabel, loadDemoLabel, type DemoLabel } from './demoLabels';

const stepOptions = [
  { id: 'a', title: 'Complete label A' },
  { id: 'cropped', title: 'Cropped label A' },
  { id: 'b', title: 'Complete label B' },
] as const;
const checkButton = 'min-h-11 rounded-xl bg-emerald-900 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-600';

export function Demo() {
  const [kind, setKind] = useState<DemoLabel>('a');
  const [checked, setChecked] = useState(false);
  const [labels, setLabels] = useState<[LabelComparisonSnapshot | null, LabelComparisonSnapshot | null]>([null, null]);
  const [resultVisible, setResultVisible] = useState(false);
  const [lastSlot, setLastSlot] = useState<number | null>(null);
  const draft = loadDemoLabel(kind, checked);
  const outcome = evaluateDemoLabel(kind, checked);
  const slot = kind === 'b' ? 1 : 0;
  const score = resultVisible && outcome.product ? calculateNutriGuardScore(outcome.product).overall : null;

  function choose(next: DemoLabel) {
    setKind(next);
    setChecked(false);
    setResultVisible(false);
  }
  function run() {
    setResultVisible(true);
    if (outcome.comparison) {
      const next: typeof labels = [...labels];
      next[slot] = outcome.comparison;
      setLabels(next);
      setLastSlot(slot);
    }
  }
  return <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
    <Helmet><title>Review I demo | NutriGuardAI</title></Helmet>
    <header className="rounded-3xl bg-emerald-950 p-5 text-white sm:p-8">
      <p className="text-xs font-bold uppercase tracking-widest text-emerald-200">Phase II · Review I</p>
      <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Try the label check</h1>
      <p className="mt-3 max-w-prose text-sm leading-relaxed text-emerald-50">Check fictional package A, try its cropped version, then check B. Compare both at 30 g and log those portions. It uses the same label checks as Scan; no camera, account or API key is needed.</p>
    </header>
    <section className="mt-5 rounded-3xl border border-emerald-200 bg-white p-4 sm:p-6" aria-labelledby="practice-heading">
      <h2 id="practice-heading" className="text-xl font-bold text-emerald-950">Choose a practice label</h2>
      <p className="mt-1 text-sm text-slate-700">These training values are made up. This is not an OCR or accuracy test.</p>
      <div className="my-4 flex flex-wrap gap-2">{stepOptions.map(step => <button key={step.id} type="button" onClick={() => choose(step.id)} aria-pressed={kind === step.id}
        className={`min-h-11 rounded-xl border px-3 text-sm font-semibold ${kind === step.id ? 'border-emerald-900 bg-emerald-100 text-emerald-950' : 'border-slate-300 text-slate-800'}`}>{step.title}</button>)}</div>
      <div className="rounded-2xl bg-slate-50 p-4 text-sm">
        <h3 className="text-base font-bold text-slate-950">{draft.name}</h3>
        <p className="my-2 font-semibold text-slate-800">Nutrition panel · per {draft.servingGrams} g</p>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {labelFields.filter(field => field.required || ['carbohydrates', 'fiber'].includes(field.key)).map(({ key, label, unit }) =>
            <div key={key} className="rounded-lg bg-white px-2 py-1.5">
              <dt className="text-xs text-slate-700">{label}</dt>
              <dd className="font-semibold text-slate-950">{draft.nutrients[key] !== '' ? `${draft.nutrients[key]} ${unit}` : 'Not on label'}</dd>
            </div>)}
        </dl>
        <p className="mt-3 text-slate-900"><strong>Ingredients:</strong> {draft.ingredients}{kind === 'cropped' ? ' … [edge cut off]' : '.'}</p>
      </div>
      <label className="my-3 flex min-h-11 items-center gap-2 text-sm font-semibold">
        <input type="checkbox" className="size-5 accent-emerald-700" checked={checked} disabled={kind === 'cropped'} onChange={(e) => {setChecked(e.target.checked); setResultVisible(false);}} />
        I checked the sample values, units, and full ingredient list.
      </label>
      <button type="button" className={checkButton} disabled={!checked && kind !== 'cropped'} onClick={run}>
        {kind === 'cropped' ? 'Show why scoring stops' : 'Check and save sample'}
      </button>
      <div aria-live="polite">{resultVisible && <p className={`mt-3 rounded-xl p-3 text-sm font-semibold ${outcome.product ? 'bg-emerald-50 text-emerald-950' : 'bg-rose-50 text-rose-950'}`}>
        {score !== null ? `Practice score: ${score} / 100 (${getGradeAndColor(score).grade}). Sample ${kind.toUpperCase()} saved for comparison.` : 'Score withheld: the complete ingredient list isn’t visible. This attempt did not save a comparison.'}
      </p>}</div>
    </section>
    <PackagedComparison slots={labels} savedSlot={lastSlot} sampleMode defaultPortion="30" onRemove={(index) => {
      const next: typeof labels = [...labels]; next[index] = null; setLabels(next); setLastSlot(null);
    }} />
    <FoodLog slots={labels} />
    <section className="mt-5 rounded-3xl border border-emerald-200 bg-white p-5">
      <h2 className="text-lg font-bold text-emerald-950">Continue the demo</h2>
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-emerald-900 underline">
        <Link to="/label-compare">Check a real package</Link><Link to="/produce">Compare fresh produce</Link>
        <Link to="/assistant">Ask a question</Link><Link to="/weekly-shop">Plan a weekly shop</Link>
      </div>
    </section>
  </div>;
}
