import { LabelHelp } from './LabelHelp';
import { useState } from 'react';
import { formatComparisonGrams, labelComparisonFields, readComparisonPortion, type LabelComparisonSnapshot } from '../labelReview';

const format = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export function PackagedComparison({ slots, savedSlot, onRemove, sampleMode = false, defaultPortion = '100' }: {
  slots: [LabelComparisonSnapshot | null, LabelComparisonSnapshot | null];
  savedSlot: number | null;
  sampleMode?: boolean;
  defaultPortion?: string;
  onRemove: (index: number) => void;
}) {
  const [confirmSolids, setConfirmSolids] = useState(false);
  const [portion, setPortion] = useState(defaultPortion);
  const grams = readComparisonPortion(portion);
  const ready = slots.every(Boolean);
  return <section aria-labelledby="package-compare-heading" className="mt-5 rounded-3xl border border-emerald-200 bg-white p-4 sm:p-6">
    <h2 id="package-compare-heading" className="text-xl font-bold text-slate-950">Compare two package labels</h2>
    <p className="mt-2 text-sm text-slate-700">{sampleMode ? 'Save both samples to compare at the same weight.' : 'Save two checked labels · Session only.'}</p>
    <p className="mt-2 text-sm text-slate-700" aria-live="polite">{savedSlot !== null ? `Label ${savedSlot + 1} saved for comparison.` : ''}</p>
    <div className="mt-3 grid grid-cols-2 gap-2">
      {slots.map((slot, i) => <div key={i} className="min-w-0 rounded-lg bg-slate-50 p-2 text-sm">
        <h3 className="break-words font-bold text-slate-950">Label {i + 1}: {slot?.name ?? 'Not saved'}</h3>
        {slot && <>
          <p className="mt-1 text-xs text-slate-700">{sampleMode ? 'Fictional practice label' : slot.source === 'photo' ? 'Checked by you against the photo' : 'Checked by you against the package'} · original column per {format.format(slot.originalGrams)} g</p>
          <button type="button" onClick={() => onRemove(i)} className="mt-1 min-h-11 text-emerald-800 underline" aria-label={`Remove label ${i + 1}`}>Remove</button>
        </>}
      </div>)}
    </div>
    {ready && <>
      <label className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">
        Equal portion (g)
        <input type="text" inputMode="decimal" className="min-h-11 w-24 rounded-lg border border-slate-300 px-2" value={portion} onChange={event => setPortion(event.target.value)} />
      </label>
      {grams === null && <p className="mt-2 text-sm text-amber-900">Enter a portion from 1 to 1,000 g. The per-100 g values still show.</p>}
      <table aria-label="Packaged nutrition comparison" className="mt-3 w-full table-fixed text-left text-xs text-slate-800 sm:text-sm">
        <thead><tr>
          <th scope="col" className="w-[30%] py-2 pr-1">Nutrient</th>
          <th scope="col" className="px-1">Label 1</th>
          <th scope="col" className="px-1">Label 2</th>
        </tr></thead>
        <tbody>{labelComparisonFields.map((field, n) => <tr key={field.key} className="border-t border-slate-200">
          <th scope="row" className="break-words py-2 pr-1 align-top">{field.label}</th>
          {slots.map((slot, i) => {
            const row = slot?.rows[n];
            return <td key={i} className="px-1 py-2 align-top">{!row || row.per100g === null || row.declared === null || !slot
              ? 'Not available' : <>
                <span className="block font-bold">{formatComparisonGrams(row.per100g)} g / 100 g</span>
                {grams !== null && <span className="block">{formatComparisonGrams(row.per100g * grams / 100)} g / {format.format(grams)} g</span>}
                <span className="mt-1 block text-slate-600">Label: {formatComparisonGrams(row.declared)} g / {format.format(slot.originalGrams)} g</span>
              </>}</td>;
          })}
        </tr>)}</tbody>
      </table>
      <p className="mt-3 text-xs text-slate-700">Missing values aren’t zero. Grams only.</p>
      <details className="mt-3 rounded-xl bg-rose-50 p-3 text-sm">
        <summary className="min-h-11 cursor-pointer content-center font-bold text-rose-900">Sugar-free label check</summary>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={confirmSolids} onChange={e=>setConfirmSolids(e.target.checked)} /> Both labels are for solid foods</label>
        {confirmSolids && <ul className="grid gap-1 text-sm">{slots.map((slot,i)=>{
          const grams100 = slot?.rows.find(row=>row.key==='totalSugars')?.per100g;
          return <li key={i}>Label {i+1}: {grams100 == null ? 'Unverified' : grams100 > 0.5 ? 'Above the 0.5 g / 100 g cutoff' : 'At or below the numeric cutoff; not a verified claim'}</li>;
        })}</ul>}
        <a className="inline-flex min-h-11 items-center font-semibold text-rose-900 underline" href="https://www.fssai.gov.in/upload/uploadfiles/files/Compendium_Advertising_Claims_Regulations_04_10_2022.pdf#page=10" target="_blank" rel="noreferrer">FSSAI: sugar-free vs no added sugar</a>
      </details>
    </>}
    <LabelHelp slots={slots} grams={grams} />
  </section>;
}
