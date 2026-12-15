import { projectTitle } from '@/project';
import type { ReactNode } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';

export function GuidePage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return <div className="min-h-[60vh] bg-gradient-to-b from-emerald-50 to-white">
    <Helmet><title>{(title) + ' | ' + projectTitle}</title></Helmet>
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <p className="text-xs font-extrabold uppercase tracking-[.18em] text-emerald-800">Farmeasy · Project guide</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-emerald-950 sm:text-5xl">{title}</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-slate-700">{intro}</p>
      <div className="my-6 grid gap-3">{children}</div>
      <div className="flex flex-wrap gap-4 text-sm font-semibold text-emerald-900">
        <Link to="/label-compare" className="underline underline-offset-4">Check a label</Link>
        <Link to="?chef=1" className="underline underline-offset-4">Ask the Assistant</Link>
      </div>
    </section>
  </div>;
}
