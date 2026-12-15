import { projectTitle } from '@/project';
import { useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, Leaf, Search } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { FoodNavigation } from './FoodNavigation';
import { produceFoods } from './foodData';
import { NutrientComparison } from './NutrientComparison';
import { ProduceArt } from './ProduceArt';
import { foodSource, getComparisonAmounts, getPortionAmount, getProduceFit, goals, type ProduceFood, type ProduceGoal, type ProduceKind } from './produceScore';

const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800';
const controls = 'min-h-11 min-w-0 rounded-xl border border-green-950/20 bg-white px-3 text-sm text-green-950';
const fruitPhotos: Record<number, string> = {
  171688: 'apple', 173944: 'banana', 169097: 'orange', 173044: 'guava', 169910: 'mango', 169118: 'pear',
};
const vegetablePhotos: Record<number, string> = {
  170393: 'carrot', 170379: 'broccoli', 168462: 'spinach', 170457: 'tomato', 168409: 'cucumber',
};
function photoFor(id:number) {
  return fruitPhotos[id] ? `/phase-ii/fruits/${fruitPhotos[id]}.webp`
    : vegetablePhotos[id] ? `/phase-ii/vegetables/${vegetablePhotos[id]}.webp` : undefined;
}
function nutritionFor(food:ProduceFood) {
  return [
    {label:'Fibre', unit:'g', value:getProduceFit(food,'fibre')?.amount},
    {label:'Vitamin C', unit:'mg', value:getProduceFit(food,'vitaminC')?.amount},
    {label:'Sugars', unit:'g', value:getComparisonAmounts(food,'totalSugars',100).per100g},
    {label:'Carbs', unit:'g', value:getComparisonAmounts(food,'carbohydrates',100).per100g},
  ];
}
const category = { Fruit: 'bg-red-50 text-red-800', Vegetable: 'bg-green-50 text-green-800' };

export function Produce() {
  const [goal, setGoal] = useState<ProduceGoal>('fibre');
  const [kind, setKind] = useState<'All' | ProduceKind>('All');
  const [highFruit, setHighFruit] = useState(false);
  const [query, setQuery] = useState('');
  const [portion, setPortion] = useState('100');
  const [first, setFirst] = useState(169118);
  const [second, setSecond] = useState(169097);
  const compareHeading = useRef<HTMLHeadingElement>(null);
  const active = goals[goal];
  const portionValid = getPortionAmount(1, Number(portion)) !== null;
  const selectedFoods = produceFoods.filter(food => food.id === first || food.id === second)
    .sort((a, b) => Number(b.id === first) - Number(a.id === first));
  const rows = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('en-IN');
    return produceFoods.filter(food => (kind === 'All' || food.kind === kind) && food.name.toLocaleLowerCase('en-IN').includes(term))
      .map(food => ({ food, fit: getProduceFit(food, goal) }))
      .filter(({ food, fit }) => !highFruit || (food.kind === 'Fruit' && (fit?.score ?? 0) > 80))
      .sort((left, right) => (right.fit?.amount ?? -1) - (left.fit?.amount ?? -1));
  }, [goal, kind, query, highFruit]);

  function amountFor(food: ProduceFood) {
    const fit = getProduceFit(food, goal);
    return fit ? getPortionAmount(fit.amount, Number(portion)) : null;
  }

  function selectFood(label: string, selected: number, other: number, onChange: (id: number) => void) {
    const food = produceFoods.find(item => item.id === selected);
    return (
      <div className="grid min-w-0 justify-items-center gap-2">
        {food && (photoFor(food.id) ? <img src={photoFor(food.id)} width="96" height="96" alt="" className="size-12 rounded-lg border border-slate-200 object-cover sm:size-24" /> : <ProduceArt id={food.id} className="size-12 sm:size-24" />)}
        <p className="break-words text-sm font-extrabold leading-snug text-slate-950">{food?.name}</p>
        <label className="block w-full min-w-0 max-w-52">
          <span className="sr-only">{label}</span>
          <select className={controls + ' w-full font-semibold ' + focus} value={selected} onChange={event => onChange(Number(event.target.value))}>
            {produceFoods.map(item => <option key={item.id} value={item.id} disabled={item.id === other}>{item.name}</option>)}
          </select>
        </label>
      </div>
    );
  }

  function portionSummary(food: ProduceFood) {
    const amount = amountFor(food);
    return amount === null ? null : `${number.format(amount)} ${active.unit} in ${number.format(Number(portion))} g`;
  }

  function compareThis(id: number) {
    setSecond(id);
    compareHeading.current?.focus();
  }

  return (
    <div className="min-h-screen bg-white pb-14">
      <Helmet><title>{('Compare Fresh Produce') + ' | ' + projectTitle}</title></Helmet>
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
        <FoodNavigation />
        <header className="relative grid items-center gap-2 overflow-hidden rounded-2xl border border-rose-100 border-l-4 border-l-rose-700 bg-linear-to-r from-rose-50 to-white px-5 py-4 text-slate-950 sm:px-7 md:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.15em] text-rose-800"><Leaf className="size-3.5" aria-hidden="true" /> FRESH PRODUCE</p>
            <h1 className="mt-2 max-w-xl text-3xl font-extrabold tracking-tight sm:text-4xl">Fruits & vegetables</h1>
            <p className="mt-1 text-sm text-slate-700">Nutrient scores · Equal portions</p>
          </div>
          <div aria-hidden="true" className="pointer-events-none hidden items-center justify-center md:flex">
            <ProduceArt id={169097} className="size-20 -rotate-12 drop-shadow-md" />
            <ProduceArt id={170379} className="-ml-5 size-24 rotate-6 drop-shadow-lg" />
            <ProduceArt id={170457} className="-ml-7 mt-8 size-16 rotate-12 drop-shadow-md" />
          </div>
        </header>

        <section className="mt-5" aria-labelledby="produce-heading">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-red-800">01 · Explore</p>
              <h2 id="produce-heading" className="mt-1 text-2xl font-extrabold tracking-tight text-green-950 sm:text-3xl">Find a fruit or vegetable</h2>
              <p className="mt-1 text-sm text-slate-600">Raw foods · {active.label} per 100 g · <a href="#produce-compare-heading" className="font-semibold underline">Change goal or compare</a></p>
            </div>
            <label className="flex w-full items-center gap-2 rounded-xl border border-green-950/20 bg-white pl-3 sm:w-64">
              <Search className="size-4 shrink-0 text-green-900" aria-hidden="true" />
              <span className="sr-only">Search produce</span>
              <input type="search" className={'min-h-11 min-w-0 flex-1 rounded-xl px-2 text-sm text-green-950 ' + focus} placeholder="Search produce" value={query} onChange={event => setQuery(event.target.value)} />
            </label>
          </div>
          <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Food type">
            {(['All', 'Fruit', 'Vegetable'] as const).map(type => (
              <button type="button" key={type} aria-pressed={!highFruit && kind === type} onClick={() => { setHighFruit(false); setKind(type); }} className={focus + ' min-h-11 rounded-full border px-4 text-sm font-semibold ' + (!highFruit && kind === type ? 'border-red-800 bg-red-800 text-white' : 'border-green-950/20 bg-white text-green-950')}>{type === 'All' ? 'All' : `${type}s`}</button>
            ))}
            <button type="button" aria-pressed={highFruit} onClick={() => { setHighFruit(!highFruit); setKind('All'); setQuery(''); }}
              className={focus + ' min-h-11 rounded-full border px-4 text-sm font-semibold ' + (highFruit ? 'border-green-900 bg-green-900 text-white' : 'border-green-950/20 text-green-950')}>
              Fruits above 80 · {active.label}
            </button>
          </div>
          <p className="mb-4 text-sm text-slate-700">Scores compare {active.label.toLowerCase()} in 100 g against the app’s {active.reference} {active.unit} reference. This is a single nutrient score, not a health grade.</p>
          <p aria-live="polite" className="sr-only">{rows.length} foods found</p>
          {rows.length === 0 ? <p className="rounded-2xl border border-green-950/15 bg-white p-5 text-sm text-slate-700">No foods match. Try a different name or select All.</p> :
            <ul className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {rows.map(({ food, fit }) => (
                <li key={food.id} className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                  <div className="relative flex h-36 w-full items-center justify-center overflow-hidden border-b border-gray-100 bg-white sm:h-56">
                    {photoFor(food.id) ? <img src={photoFor(food.id)} alt="" loading="lazy" decoding="async" width="510" height="510" className="size-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"/> : <ProduceArt id={food.id} className="size-24 sm:size-28" />}
                  </div>
                  <div className="flex flex-1 flex-col px-3 pt-3 pb-3 sm:px-5 sm:pt-4 sm:pb-5">
                    <div className="mb-3 flex min-h-17 flex-col items-start sm:mb-4">
                      <h3 className="text-sm font-semibold leading-snug text-gray-900 group-hover:text-emerald-800">{food.name}</h3>
                      <p className="mt-0.5 text-xs text-slate-600">Raw · USDA FoodData Central</p>
                      <span className={'mt-2 inline-block rounded border border-gray-200 px-1.5 py-0.5 text-[10px] font-semibold ' + category[food.kind]}>{food.kind}</span>
                    </div>
                    <div className="mb-3 flex flex-wrap items-end justify-between gap-1 border-b border-gray-100 pb-3">
                      <div>
                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600">{active.label} score</p>
                        {fit ? <p className="text-2xl font-bold leading-none text-gray-900" aria-label={`${active.label} ${fit.score} out of 100`}>{fit.score}<span className="ml-1 text-xs font-medium text-slate-600">/ 100</span></p> : <p className="font-semibold text-slate-600">Not available</p>}
                      </div>
                      <span className="rounded bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-900">One nutrient only</span>
                    </div>
                    {fit && <p className="mb-3 text-xs leading-5 text-slate-700">{number.format(fit.amount)} {active.unit} ÷ {fit.reference} {active.unit} × 100 {fit.amount > fit.reference ? '→ capped at 100' : '≈ ' + fit.score}</p>}
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-600">Per 100 g</p>
                    <dl className="mb-3 grid grid-cols-2 gap-1 rounded-lg border border-gray-100 bg-slate-50 p-1.5 min-[500px]:grid-cols-4">
                      {nutritionFor(food).map(({label,unit,value})=><div className="min-w-0 text-center" key={label}>
                        <dt className="text-[10px] font-medium text-slate-600">{label}</dt>
                        <dd className="text-xs font-semibold leading-tight text-slate-900">{value==null ? <span className="text-[10px] font-normal text-slate-600">Not listed</span> : `${number.format(value)} ${unit}`}</dd>
                      </div>)}
                    </dl>
                    {portionValid && Number(portion) !== 100 && portionSummary(food) && <p className="mb-2 text-xs font-semibold text-green-900">{portionSummary(food)}</p>}
                    <div className="mt-auto flex flex-wrap items-center gap-1.5">
                      {food.id === first || food.id === second ? <span className="inline-flex min-h-11 items-center rounded-xl bg-green-50 px-2 text-xs font-semibold text-green-900">In comparison</span> :
                        <button type="button" onClick={() => compareThis(food.id)} aria-label={`Compare ${food.name} as second food`} className={focus + ' inline-flex min-h-11 items-center justify-center gap-1 rounded-xl border border-green-900/30 px-2 text-xs font-bold text-green-950 hover:bg-green-50'}>Compare <ArrowDown className="size-3 rotate-180" aria-hidden="true" /></button>}
                      <a href={foodSource(food.id)} target="_blank" rel="noreferrer" aria-label={`USDA source for ${food.name}`} className={focus + ' inline-flex min-h-11 items-center gap-1 px-1 text-xs font-semibold text-green-900 underline underline-offset-2'}>USDA source <ArrowUpRight className="size-3.5" aria-hidden="true" /></a>
                    </div>
                  </div>
                </li>
              ))}
            </ul>}
          <p className="mt-5 text-sm leading-relaxed text-slate-600">USDA SR Legacy · Raw foods · One nutrient, not a health grade.</p>
        </section>

        <section className="mt-5 min-w-0 rounded-[1.65rem] border border-green-950/15 bg-white p-4 shadow-sm sm:p-6" aria-labelledby="produce-compare-heading">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-red-800">02 · Compare</p>
          <h2 ref={compareHeading} tabIndex={-1} id="produce-compare-heading" className="mt-1 scroll-mt-28 text-2xl font-extrabold tracking-tight text-green-950 sm:text-3xl">Compare an equal portion</h2>
          <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-3">
            <fieldset className="min-w-0">
              <legend className="mb-2 text-sm font-bold text-green-950">Nutrient goal</legend>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(goals) as ProduceGoal[]).map(key => (
                  <button type="button" key={key} aria-pressed={goal === key} onClick={() => setGoal(key)} className={focus + ' min-h-11 rounded-full border px-4 text-sm font-semibold ' + (goal === key ? 'border-green-900 bg-green-900 text-white' : 'border-green-900/25 bg-white text-green-950')}>{goals[key].label}</button>
                ))}
              </div>
            </fieldset>
            <label className="grid gap-2 text-sm font-bold text-green-950">
              Portion in grams
              <input className={controls + ' w-32 ' + focus} type="number" inputMode="decimal" min="1" max="1000" step="any" value={portion} aria-invalid={!portionValid} aria-describedby="produce-portion-note" onChange={event => setPortion(event.target.value)} />
            </label>
          </div>
          <p id="produce-portion-note" className={'mt-2 text-xs ' + (portionValid ? 'text-slate-600' : 'font-bold text-red-800')} aria-live="polite">{portionValid ? 'The chosen weight applies to both foods. Catalogue scores always use 100 g.' : 'Enter an equal portion between 1 and 1,000 grams.'}</p>
          <NutrientComparison foods={selectedFoods} portionGrams={Number(portion)} goal={goal}
            renderFood={(food) => food.id === first ? selectFood('First food', first, second, setFirst) : selectFood('Second food', second, first, setSecond)} />
          <details className="mt-4 rounded-xl border border-green-950/10 px-3 py-2.5 text-sm text-slate-700">
            <summary className={'cursor-pointer font-semibold text-green-950 ' + focus}>Why this score?</summary>
            <p className="mt-2">The app divides {active.label.toLowerCase()} per 100 g by its comparison reference ({active.reference} {active.unit}), multiplies by 100, rounds, and caps the result at 100. A missing value isn’t scored. This compares one nutrient, not the overall healthiness of a food, and is not a medical assessment.</p>
          </details>
        </section>

      </div>
    </div>
  );
}
