import { explainLogNutrient } from '../labelAnswers';
import { useState } from 'react';
import { ClipboardList, Leaf, Package, Wheat } from 'lucide-react';
import { makeFoodLogEntry, summarizeFoodLog, useFoodDiary, maxDiaryEntries, type FoodLogEntry } from '../foodLog';
import { formatComparisonGrams, readComparisonPortion, type LabelComparisonSnapshot } from '../labelReview';

const MAX_ENTRIES = maxDiaryEntries;
const nutrientCards = [Wheat, Package, Leaf];

export function FoodLog({ slots, shared=false, showEmpty=false }: { slots: readonly (LabelComparisonSnapshot | null)[]; shared?:boolean; showEmpty?:boolean; }) {
  const [portion, setPortion] = useState('');
  const [localEntries, setEntries] = useState<FoodLogEntry[]>([]);
  const diary=useFoodDiary();
  const entries=shared?diary.entries:localEntries;
  const [whyFibre, setWhyFibre] = useState(false);
  const [status, setStatus] = useState('');
  const grams = readComparisonPortion(portion);
  const hasSource = slots.some(Boolean);
  if (!hasSource && entries.length === 0 && !showEmpty) return null;

  function add(label: LabelComparisonSnapshot) {
    const entry = makeFoodLogEntry(label, portion);
    if (!entry || entries.length >= MAX_ENTRIES) return;
    if(shared)diary.add(entry); else setEntries(previous => previous.length < MAX_ENTRIES ? [...previous, entry] : previous);
    setPortion('');
    setStatus(`Added ${entry.name}, ${formatComparisonGrams(entry.grams)} g.`);
  }

  return (
    <section aria-labelledby="food-log-heading" className="mt-5 rounded-3xl border border-blue-200 bg-white p-4 sm:p-6">
      <h2 id="food-log-heading" className="flex items-center gap-2 text-xl font-bold text-slate-950"><ClipboardList size={20} aria-hidden="true"/> {shared ? "Your logged portions" : "Sample food log"}</h2>
      <p className="mt-2 text-sm text-slate-700">
        {shared ? "Fresh produce or checked labels · This browser tab only" : "Checked practice labels · Doesn’t change your log"}
      </p>
      {hasSource && (
        <div className="mt-4">
          <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">
            Amount eaten (g)
            <input value={portion} onChange={event => setPortion(event.target.value)} type="text" inputMode="decimal"
              className="min-h-11 w-24 rounded-lg border border-slate-300 px-2" />
          </label>
          <p className="mt-1 text-xs text-slate-600">Enter 1 to 1,000 g, then choose the label you ate from.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {slots.map((slot, index) => slot && <button type="button" key={index} onClick={() => add(slot)}
              disabled={grams === null || entries.length >= MAX_ENTRIES}
              className="min-h-11 max-w-full break-words rounded-xl border border-blue-800 px-3 text-sm font-semibold text-blue-900 disabled:border-slate-300 disabled:text-slate-600">
              Log label {index + 1}: {slot.name}
            </button>)}
          </div>
        </div>
      )}
      <p role="status" className="mt-2 text-sm text-slate-700">{status}</p>
      {entries.length === 0 && showEmpty && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-950">Nothing logged yet. Choose a fruit or enter a package label above to add your first portion.</p>}
      {entries.length > 0 && <>
        <h3 className="mt-3 font-semibold text-slate-900">Amounts from logged portions</h3>
        <dl className="mt-2 grid gap-2 sm:grid-cols-3">
          {summarizeFoodLog(entries).map((row,index) => {const Icon=nutrientCards[index]; return <div key={row.key} className={`rounded-xl border p-3 text-sm ${index===1?'border-rose-100 bg-rose-50':'border-emerald-100 bg-emerald-50'}`}>
            <dt className="flex items-center gap-2 font-semibold text-slate-900"><Icon className="size-4 shrink-0" aria-hidden="true"/>{row.label}</dt>
            <dd className="mt-1 text-slate-900">{row.total === null ? 'Not available' : `${formatComparisonGrams(row.total)} g${row.partial ? ' (partial)' : ''}`}</dd>
            <dd className="mt-1 text-xs text-slate-600">{row.knownCount} of {row.entryCount} portions with data</dd>
          </div>;})}
        </dl>
        <p className="mt-2 text-xs text-slate-700">Missing values aren’t counted as zero.</p>
        <button type="button" onClick={() => setWhyFibre(open => !open)} aria-expanded={whyFibre}
          className="mt-1 min-h-11 text-sm font-semibold text-blue-900 underline">How was my logged fibre counted?</button>
        {whyFibre && <p className="text-sm text-slate-800" aria-live="polite">{explainLogNutrient(entries, 'fiber').text}</p>}
        <ul className="mt-3 divide-y divide-slate-200">
          {entries.map((entry, index) => <li key={index} className="flex items-center justify-between gap-2 py-1 text-sm">
            <span className="min-w-0 break-words">{entry.name} · {formatComparisonGrams(entry.grams)} g <small className="text-slate-600">· {entry.source==='produce'?'USDA raw produce':'Checked label'}</small></span>
            <button type="button" aria-label={`Remove portion ${index + 1}: ${entry.name}`}
              onClick={() => { if(shared)diary.remove(index);else setEntries(previous => previous.filter((_, i) => index !== i)); setStatus('Portion removed.'); }}
              className="min-h-11 shrink-0 px-2 text-blue-900 underline">Remove</button>
          </li>)}
        </ul>
        <button type="button" onClick={() => { if(shared)diary.clear();else setEntries([]); setPortion(''); setWhyFibre(false); setStatus('Food log cleared.'); }}
          className="min-h-11 text-sm font-semibold text-blue-900 underline">Clear food log</button>
      </>}
      {entries.length >= MAX_ENTRIES && <p className="text-sm text-slate-700">Remove a portion to add another. This session holds up to {MAX_ENTRIES} portions.</p>}
    </section>
  );
}
