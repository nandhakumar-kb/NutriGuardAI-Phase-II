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
  const [portion, setPortion] = useState(defaultPortion);
  const grams = readComparisonPortion(portion);
  const ready = slots.every(Boolean);
  return <section aria-labelledby="package-compare-heading" className="mt-5 rounded-3xl border border-emerald-200 bg-white p-4 sm:p-6">
    <h2 id="package-compare-heading" className="text-xl font-bold text-slate-950">Compare two package labels</h2>
    <p className="mt-2 text-sm text-slate-700">{sampleMode ? 'Save complete samples A and B above. Compare at the same weight; your practice data clears when you leave or reload.' : 'Check one package, save it below the review form, then enter the second. The comparison stays on this page and clears when you leave or reload.'}</p>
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
      <p className="mt-3 text-xs text-slate-700">Blank values aren’t zero. Millilitres aren’t converted to grams. This compares label numbers, not which food is right for you.</p>
    </>}
    <LabelHelp slots={slots} grams={grams} />
  </section>;
}
