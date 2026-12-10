import { useMemo, useState } from 'react';
import { Apple, ArrowUpRight, Carrot, Scale, SlidersHorizontal } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { produceFoods } from './foodData';
import { NutrientComparison } from './NutrientComparison';
import { foodSource, getPortionAmount, getProduceFit, goals, type ProduceFood, type ProduceGoal, type ProduceKind } from './produceScore';

const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export function Produce() {
  const [goal, setGoal] = useState<ProduceGoal>('fibre');
  const [kind, setKind] = useState<'All' | ProduceKind>('All');
  const [portion, setPortion] = useState('100');
  const [first, setFirst] = useState(169118);
  const [second, setSecond] = useState(169097);
  const active = goals[goal];
  const selectedFoods = produceFoods.filter(food => food.id === first || food.id === second)
    .sort((a, b) => Number(b.id === first) - Number(a.id === first));
  const rows = useMemo(() => produceFoods.filter(food => kind === 'All' || food.kind === kind)
    .map(food => ({ food, fit: getProduceFit(food, goal) }))
    .sort((left, right) => (right.fit?.amount ?? -1) - (left.fit?.amount ?? -1)), [goal, kind]);

  function comparison(food: ProduceFood) {
    const fit = getProduceFit(food, goal);
    if (!fit) return 'Not scored: source value missing';
    const qty = getPortionAmount(fit.amount, Number(portion));
    if (qty === null) return 'Enter 1–1,000 g';
    return `${number.format(qty)} ${active.unit} ${active.label.toLowerCase()} in ${number.format(Number(portion))} g`;
  }

  function selectFood(label: string, selected: number, other: number, onChange: (id: number) => void) {
    const food = produceFoods.find(item => item.id === selected);
    return (
      <label className="grid gap-1.5 rounded-xl bg-white p-3 text-sm font-semibold text-slate-800">
        {label}
        <select className="min-h-11 w-full rounded-lg border border-slate-300 p-2 text-slate-950 focus-visible:outline-2 focus-visible:outline-emerald-700" value={selected} onChange={event => onChange(Number(event.target.value))}>
          {produceFoods.map(item => <option key={item.id} value={item.id} disabled={item.id === other}>{item.name}</option>)}
        </select>
        <span className="font-normal text-slate-700">{food && comparison(food)}</span>
      </label>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 via-white to-slate-50 pb-14">
      <Helmet><title>Fresh Produce Fit | NutriGuardAI</title></Helmet>
      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">
        <header className="max-w-2xl">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">NutriGuardAI · Phase II</p>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">Fresh Produce Fit</h1>
          <p className="mt-3 leading-relaxed text-slate-700">Compare whole fruits and vegetables by the nutrient you care about. Your choice changes the ranking, not which foods are “healthy.”</p>
        </header>

        <section className="mt-7 grid min-w-0 gap-4 lg:grid-cols-2" aria-label="Preferences and comparison">
          <div className="rounded-2xl border border-emerald-200 bg-white p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-950"><SlidersHorizontal className="size-5 text-emerald-800" aria-hidden="true" /> Choose a nutrient goal</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {(Object.keys(goals) as ProduceGoal[]).map(key => (
                <button type="button" key={key} aria-pressed={goal === key} onClick={() => setGoal(key)} className={`min-h-11 rounded-lg border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-emerald-700 ${goal === key ? 'border-emerald-800 bg-emerald-800 text-white' : 'border-slate-300 bg-white text-slate-800'}`}>{goals[key].label}</button>
              ))}
            </div>
            <p className="mt-3 text-sm text-slate-700">No login or health details. Your selections stay on this page and reset when you leave.</p>
            <details className="mt-3 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
              <summary className="cursor-pointer font-semibold text-slate-950">How the score is calculated</summary>
              <p className="mt-2">Divide the verified {active.label.toLowerCase()} amount per 100 g by the app’s comparison reference ({active.reference} {active.unit}), multiply by 100, round, and cap at 100. A missing value isn’t scored. This reference is for comparison only, not a daily target, dietary recommendation, or medical assessment.</p>
            </details>
          </div>

          <section className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-950"><Scale className="size-5 text-emerald-800" aria-hidden="true" /> Compare an equal portion</h2>
            <label className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700">
              Portion in grams
              <input className="min-h-11 w-24 rounded-lg border border-slate-300 bg-white px-2 focus-visible:outline-2 focus-visible:outline-emerald-700" type="number" inputMode="decimal" min="1" max="1000" step="any" value={portion} onChange={event => setPortion(event.target.value)} />
            </label>
            <div className="mt-3 grid gap-2 sm:grid-cols-2" aria-live="polite">
              {selectFood('First food', first, second, setFirst)}
              {selectFood('Second food', second, first, setSecond)}
            </div>
            <p className="mt-3 text-xs text-slate-600">Portion changes the amounts here. Catalogue scores always use 100 g.</p>
          </section>
        </section>

        <NutrientComparison foods={selectedFoods} portionGrams={Number(portion)} />

        <section className="mt-8" aria-labelledby="produce-heading">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="produce-heading" className="text-2xl font-bold text-slate-950">Whole produce</h2>
              <p className="mt-1 text-sm text-slate-600">Raw edible portion · sorted by {active.label.toLowerCase()} per 100 g</p>
            </div>
            <div className="flex flex-wrap gap-2" aria-label="Food type">
              {(['All', 'Fruit', 'Vegetable'] as const).map(type => (
                <button type="button" key={type} aria-pressed={kind === type} onClick={() => setKind(type)} className={`min-h-11 rounded-full border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-emerald-700 ${kind === type ? 'border-slate-800 bg-slate-800 text-white' : 'border-slate-300 bg-white text-slate-800'}`}>{type === 'All' ? 'All' : `${type}s`}</button>
              ))}
            </div>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map(({ food, fit }) => (
              <li key={food.id} className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center gap-3">
                  <span className="rounded-lg bg-emerald-50 p-2 text-emerald-800">{food.kind === 'Fruit' ? <Apple aria-hidden="true" className="size-5" /> : <Carrot aria-hidden="true" className="size-5" />}</span>
                  <h3 className="font-bold text-slate-950">{food.name}</h3>
                </div>
                {fit ? <p className="mt-3 text-sm text-slate-700"><strong className="text-xl text-slate-950">{fit.score}/100</strong> {active.label} fit · {number.format(fit.amount)} {active.unit}</p>
                  : <p className="mt-3 text-sm font-semibold text-slate-700">Not scored: source value missing</p>}
                <a href={foodSource(food.id)} target="_blank" rel="noreferrer" aria-label={`USDA source for ${food.name}`} className="mt-2 inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-emerald-800 underline underline-offset-2">USDA source <ArrowUpRight className="size-4" aria-hidden="true" /></a>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-slate-600">Source: USDA FoodData Central, SR Legacy. Generic records, not measurements of Indian varieties. Variety and preparation can change nutrient values. This is not a NutriGuard packaged-food grade or guidance for a medical condition.</p>
        </section>
      </div>
    </div>
  );
}
