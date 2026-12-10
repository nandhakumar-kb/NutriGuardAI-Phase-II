import { ArrowRight, BookOpen, CircleHelp, ScanLine, Sprout } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { LabelHelp } from '@/features/scan/components/LabelHelp';

const labelSlots = [] as const;

export function Assistant() {
  return (
    <div className="min-h-screen bg-[#fffdf8] pb-16">
      <Helmet><title>Food Label Assistant | NutriGuardAI</title></Helmet>
      <div className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">
        <header className="relative isolate overflow-hidden rounded-3xl border border-emerald-900 bg-emerald-950 p-6 text-white sm:p-10">
          <div className="pointer-events-none absolute -right-12 -top-20 -z-10 size-60 rounded-full bg-emerald-800/55" aria-hidden="true" />
          <p className="flex items-center gap-2 text-sm font-semibold text-emerald-100">
            <CircleHelp className="size-4" aria-hidden="true" /> NutriGuardAI · Guided help
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl font-extrabold tracking-tight sm:text-5xl">Understand what’s on your food label</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-emerald-50">Get a plain-language answer about serving sizes, carbohydrates and sugars. Tap a question to start. No login, free-text chat, or health profile needed.</p>
        </header>

        <div className="mt-6 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.85fr)]">
          <section className="min-w-0 rounded-3xl border border-emerald-200 bg-white p-4 sm:p-6" aria-labelledby="assistant-questions">
            <h2 id="assistant-questions" className="flex items-center gap-2 text-xl font-bold text-emerald-950">
              <BookOpen className="size-5" aria-hidden="true" /> Pick a question
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">General label questions work here. Questions about your actual products need two checked labels on the Scan page.</p>
            <LabelHelp slots={labelSlots} grams={null} />
            <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm leading-relaxed text-rose-950"><strong>What this can’t do:</strong> It doesn’t diagnose a condition, suggest treatment or tell you what to eat for diabetes.</p>
          </section>

          <section className="min-w-0 rounded-3xl border border-emerald-200 bg-white p-4 sm:p-6" aria-labelledby="assistant-next">
            <h2 id="assistant-next" className="text-xl font-bold text-emerald-950">Compare your own foods</h2>
            <div className="mt-4 space-y-3">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                <h3 className="flex items-center gap-2 font-bold text-emerald-950"><ScanLine className="size-5" aria-hidden="true" /> Two packaged foods</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">Check and save both labels on the Scan page, then open the questions under <strong>Compare two package labels</strong> to compare equal portions. The comparison resets if you leave or refresh.</p>
                <Link to="/scan" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-800 px-3 text-sm font-bold text-white hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800">
                  Open label check <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-white p-4">
                <h3 className="flex items-center gap-2 font-bold text-emerald-950"><Sprout className="size-5" aria-hidden="true" /> Fruits and vegetables</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">Compare equal weights for fibre or vitamin C, with the original data linked.</p>
                <Link to="/produce" className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-emerald-900 underline decoration-emerald-700 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800">
                  Compare fresh produce <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
