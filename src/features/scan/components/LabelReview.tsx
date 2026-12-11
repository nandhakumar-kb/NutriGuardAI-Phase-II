import { useId } from 'react';
import { ArrowRight, BadgeCheck, ClipboardList, TriangleAlert } from 'lucide-react';
import {
  labelFields, validateLabelDraft,
  type IngredientCoverage, type LabelBasis, type LabelDraft, type LabelNutrient,
} from '../labelReview';

interface LabelReviewProps {
  draft: LabelDraft;
  categories: readonly string[];
  onChange: (draft: LabelDraft) => void;
  onVerify: () => void;
  onSaveComparison: () => void;
  comparisonFull: boolean;
}

const inputClass = 'mt-2 w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-2 focus:outline-offset-2 focus:outline-emerald-700';

export function LabelReview({ draft, categories, onChange, onVerify, onSaveComparison, comparisonFull }: LabelReviewProps) {
  const id = useId();
  const { issues, invalidNutrients, nutrientConflicts } = validateLabelDraft(draft);
  const missing = issues.length > 0;
  function update<K extends keyof LabelDraft>(key: K, value: LabelDraft[K]) {
    onChange({ ...draft, [key]: value, confirmed: false });
  }
  function updateNutrient(key: LabelNutrient, value: string) {
    update('nutrients', { ...draft.nutrients, [key]: value });
  }
  function nutrientField({ key, label, unit, required }: (typeof labelFields)[number]) {
    const invalid = invalidNutrients.has(key) && !!draft.nutrients[key].trim();
    const conflict = nutrientConflicts.get(key);
    return (
      <label key={key} htmlFor={`${id}-${key}`} className="block text-sm font-medium text-slate-700">
        {label} <span className="font-normal text-slate-600">({unit})</span>
        <input
          id={`${id}-${key}`}
          inputMode="decimal"
          className={`${inputClass} ${invalid ? 'border-red-600' : ''}`}
          value={draft.nutrients[key]}
          placeholder={required ? 'Required' : 'Not declared'}
          aria-invalid={invalid || !!conflict}
          aria-describedby={conflict ? `${id}-${key}-conflict` : undefined}
          autoComplete="off"
          onChange={(event) => updateNutrient(key, event.target.value)}
        />
        {conflict && <span id={`${id}-${key}-conflict`} className="mt-1 block text-xs text-red-700">{conflict}.</span>}
        {invalid && <span className="mt-1 block text-xs text-red-700">Enter an exact amount in {unit}.</span>}
      </label>
    );
  }

  return (
    <form
      className="space-y-6"
      aria-labelledby={`${id}-review`}
      onSubmit={(event) => {
        event.preventDefault();
        if (!missing && draft.confirmed) onVerify();
      }}
    >
      <section className="rounded-3xl border border-slate-200 bg-white px-4 py-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700"><ClipboardList className="size-5" aria-hidden="true" /></div>
          <div>
            <h2 id={`${id}-review`} className="text-xl font-bold tracking-tight text-slate-900">2. Review the label</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Use the nutrition panel and complete ingredient list, not the front of the pack.
              {draft.source === 'photo' && ' Any values read from the image are suggestions. Check them against the photo, or replace the photo if any required detail is unreadable.'}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-slate-800">
            Product name
            <input className={inputClass} value={draft.name} maxLength={160} autoComplete="off" onChange={(e) => update('name', e.target.value)} />
          </label>
          <label className="block text-sm font-semibold text-slate-800">
            Product category
            <select className={inputClass} value={draft.category} onChange={(e) => update('category', e.target.value)}>
              <option value="">Choose a category</option>
              {categories.map((category) => <option key={category}>{category}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold text-slate-800">
            Column on the label
            <select className={inputClass} value={draft.basis} onChange={(e) => onChange({ ...draft, basis: e.target.value as LabelBasis, servingGrams: '', confirmed: false })}>
              <option value="">Choose the column you used</option>
              <option value="100g">Per 100 g</option>
              <option value="serving">Per serving (weight shown in grams)</option>
              <option value="unsupported">Per 100 mL, or another basis</option>
            </select>
          </label>
          {draft.basis === 'serving' && (
            <label className="block text-sm font-semibold text-slate-800">
              Serving weight (g)
              <input inputMode="decimal" className={inputClass} value={draft.servingGrams} onChange={(e) => update('servingGrams', e.target.value)} />
            </label>
          )}
        </div>

        {draft.basis === 'unsupported' && (
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-rose-950">
            No score for this column. If the label also lists values per 100 g, use that column. We don’t treat millilitres as grams.
          </p>
        )}

        <fieldset className="mt-6">
          <legend className="text-base font-semibold text-slate-900">Required nutrition values</legend>
          <p className="mt-1 text-sm text-slate-600">
            Use the units shown beside each input. Enter 0 only when the label declares zero. If a required value is missing, the app won’t score this label.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-3">{labelFields.filter((field) => field.required).map(nutrientField)}</div>
        </fieldset>

        <label className="mt-6 block text-sm font-semibold text-slate-800">
          Complete ingredient list
          <textarea
            className={inputClass}
            value={draft.ingredients}
            onChange={(e) => onChange({ ...draft, ingredients: e.target.value, ingredientCoverage: '', confirmed: false })}
            placeholder="Copy ingredients in the order printed on the pack"
            rows={4}
            maxLength={8000}
          />
        </label>

        <label className="mt-4 block text-sm font-semibold text-slate-800">
          Can you read the entire ingredient list?
          <select className={inputClass} value={draft.ingredientCoverage} onChange={(e) => update('ingredientCoverage', e.target.value as IngredientCoverage)}>
            <option value="">Choose after checking the label</option>
            <option value="complete">Yes, the whole list is readable and entered above</option>
            <option value="incomplete">No, part or all of the list is missing or unreadable</option>
          </select>
        </label>
        {draft.ingredientCoverage === 'incomplete' && (
          <p className="mt-2 text-sm text-rose-950">No score or comparison yet. Use a clearer photo or enter the full list from the package.</p>
        )}

        <details className="mt-5 rounded-xl border border-slate-200 p-4">
          <summary className="min-h-7 cursor-pointer text-sm font-semibold text-slate-800">Additional label details</summary>
          <p className="mt-2 text-sm text-slate-600">Leave details blank if they’re not declared. A blank allergen field does not mean the product is allergen-free.</p>
          <div className="mt-3 grid grid-cols-2 gap-3">{labelFields.filter((field) => !field.required).map(nutrientField)}</div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-800">
              Declared allergens
              <input className={inputClass} value={draft.allergens} maxLength={1000} onChange={(e) => update('allergens', e.target.value)} placeholder="e.g. Milk, Wheat" />
            </label>
            <label className="block text-sm font-semibold text-slate-800">
              Declared additives
              <input className={inputClass} value={draft.additives} maxLength={1000} onChange={(e) => update('additives', e.target.value)} placeholder="e.g. INS 322" />
            </label>
          </div>
        </details>
      </section>

      <section className="rounded-3xl border border-emerald-200 bg-emerald-50/70 px-4 py-5 sm:p-6">
        <div className="flex items-start gap-3">
          <BadgeCheck className="mt-0.5 size-5 shrink-0 text-emerald-700" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">3. Verify and score</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">
              The same Phase I formula will use the label you checked. Processing level is a model estimate from the ingredient list, not a value read from the package. This is not medical advice.
            </p>
          </div>
        </div>
        <div aria-live="polite">
          {missing && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-950">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p><strong>Score unavailable:</strong> check {issues.join(', ')}.</p>
            </div>
          )}
        </div>
        <label className="mt-4 flex min-h-11 items-start gap-3 text-sm font-medium leading-relaxed text-slate-800">
          <input
            type="checkbox"
            className="mt-0.5 size-5 shrink-0 accent-emerald-700"
            checked={draft.confirmed}
            disabled={missing}
            onChange={(e) => onChange({ ...draft, confirmed: e.target.checked })}
          />
          I checked the values, units, and complete ingredient list against {draft.source === 'photo' ? 'the photo' : 'the package label'}.
        </label>
        <button
          type="submit"
          disabled={missing || !draft.confirmed}
          className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-900 focus:outline-2 focus:outline-offset-2 focus:outline-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600 sm:w-auto"
        >
          Show NutriGuard score <ArrowRight className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onSaveComparison}
          disabled={missing || !draft.confirmed || comparisonFull}
          className="mt-2 min-h-11 rounded-xl border border-emerald-800 px-3 text-sm font-semibold text-emerald-900 disabled:border-slate-300 disabled:text-slate-600"
        >Save checked label for comparison</button>
        {comparisonFull && <p className="mt-2 text-xs text-slate-700">Both slots are filled. Remove a label below to compare another.</p>}
      </section>
    </form>
  );
}
