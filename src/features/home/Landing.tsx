import { Apple, ArrowRight, CheckCircle2, MessageCircle, ScanLine, ShieldCheck } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';

const actions = [
  { icon: ScanLine, title: 'Check a package label', description: 'Read the ingredients and nutrition panel, verify the values, and see what contributes to the score.', to:'/scan', label:'Check a label' },
  { icon: Apple, title: 'Compare fruit and vegetables', description: 'Pick two foods and the same portion weight. See which has more fibre or vitamin C, with sources.', to:'/produce', label:'Compare produce' },
  { icon: MessageCircle, title: 'Ask the label assistant', description: 'Get plain-language explanations of serving sizes, sugars and what a missing value means.', to:'/assistant', label:'Open Assistant' },
];

export function Landing() {
  return (
    <div className="bg-[#f8fbf8]">
      <Helmet><title>NutriGuardAI Phase II | Check and compare food labels</title><meta name="description" content="Check a package label, compare equal portions, and understand the numbers before choosing." /></Helmet>
      <section className="mx-auto grid max-w-6xl items-center gap-7 px-4 pb-9 pt-8 sm:px-6 sm:pb-14 sm:pt-14 lg:grid-cols-[1.18fr_0.82fr] lg:gap-14">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[.18em] text-emerald-800">NutriGuardAI · Phase II</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight text-emerald-950 sm:text-6xl">Check the label. <span className="text-rose-800">Compare like for like.</span></h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-700 sm:text-lg">Two snacks can look similar until you notice their labels use different serving sizes. Verify the label first, then compare the same weight.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/weekly-shop" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-emerald-900 px-5 font-bold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2">Plan a weekly shop <ArrowRight className="size-4" aria-hidden="true" /></Link>
            <Link to="/demo" className="inline-flex min-h-12 items-center rounded-xl border border-emerald-900 px-5 font-bold text-emerald-950 hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2">Try the guided demo</Link>
          </div>
        </div>
        <div className="rounded-[2rem] border border-emerald-200 bg-emerald-950 p-5 text-emerald-50 sm:p-7">
          <div className="flex items-center gap-3"><ShieldCheck className="size-7 text-emerald-200" aria-hidden="true" /><h2 className="text-xl font-bold">What changes after verification?</h2></div>
          <dl className="mt-4 grid gap-3">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
              <dt className="flex items-center gap-2 font-bold"><CheckCircle2 className="size-4 text-emerald-200" aria-hidden="true" /> Complete, checked label</dt>
              <dd className="mt-1 pl-6 text-sm text-emerald-50">The score shows its inputs and calculation.</dd>
            </div>
            <div className="rounded-2xl bg-rose-50 p-4 text-rose-950">
              <dt className="font-bold">Missing or cropped information</dt>
              <dd className="mt-1 text-sm">No score until the required details are checked.</dd>
            </div>
          </dl>
        </div>
      </section>
      <section className="border-t border-emerald-100 bg-white" aria-labelledby="choose-a-task">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <h2 id="choose-a-task" className="text-2xl font-bold tracking-tight text-emerald-950">What do you want to do?</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {actions.map(({ icon: Icon, title, description, to, label }) => (
              <article key={to} className="flex h-full flex-col rounded-2xl border border-emerald-100 bg-emerald-50/45 p-5">
                <span className="grid size-10 place-items-center rounded-xl bg-emerald-100 text-emerald-900"><Icon className="size-5" aria-hidden="true" /></span>
                <h3 className="mt-3 text-lg font-bold text-emerald-950">{title}</h3><p className="mb-3 mt-2 flex-1 text-sm leading-relaxed text-slate-700">{description}</p>
                <Link to={to} className="inline-flex min-h-10 items-center gap-1.5 font-bold text-emerald-900 underline-offset-4 hover:underline focus-visible:outline-2">{label} <ArrowRight className="size-4" aria-hidden="true" /></Link>
              </article>
            ))}
          </div>
          <p className="mt-5 text-sm text-slate-700">Already know the product? <Link to="/products" className="font-semibold text-emerald-900 underline">Browse the packaged-food catalogue.</Link></p>
        </div>
      </section>
    </div>
  );
}
