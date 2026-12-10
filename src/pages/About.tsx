import { GuidePage } from './GuidePage';

export function About() {
  return <GuidePage title="About NutriGuardAI" intro="A final-year project that makes food labels easier to check, compare and explain.">
    <article className="rounded-2xl border border-emerald-200 bg-white p-5"><h2 className="text-lg font-bold text-emerald-950">The problem</h2><p className="mt-1 leading-relaxed text-slate-700">Shoppers see numbers per serving on one pack and per 100 g on another. A cropped photo may also hide ingredients or values. Comparing the numbers as printed or treating missing data as zero can mislead.</p></article>
    <article className="rounded-2xl border border-emerald-200 bg-white p-5"><h2 className="text-lg font-bold text-emerald-950">What Phase II adds</h2><p className="mt-1 leading-relaxed text-slate-700">Review label evidence before scoring, compare compatible labels on the same weight, and ask a guided assistant what the numbers mean. The two-food produce comparison uses published USDA values for raw edible portions.</p></article>
    <article className="rounded-2xl border border-rose-200 bg-rose-50 p-5"><h2 className="text-lg font-bold text-rose-950">What it does not do</h2><p className="mt-1 leading-relaxed text-rose-950">The tool does not diagnose, prescribe food for a medical condition, or guarantee a product is safe for an allergy. Always check the original package.</p></article>
  </GuidePage>;
}
