import { projectTitle } from '@/project';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Apple, ArrowRight, PackageCheck, PlayCircle } from 'lucide-react';
import { FoodLog } from './components/FoodLog';
import { evaluateDemoLabel } from '@/features/demo/demoLabels';
import { produceFoods } from '@/features/produce/foodData';
import { foodSource } from '@/features/produce/produceScore';
import { makeProduceLogEntry, maxDiaryEntries, useFoodDiary } from './foodLog';
import { useState, type FormEvent } from 'react';

const fruitImages:Record<number,string>={171688:'apple',173944:'banana',169097:'orange',173044:'guava',169910:'mango',169118:'pear'};
const fruit=produceFoods.filter(food=>food.kind==='Fruit');
const demoSlots=[evaluateDemoLabel('a',true).comparison,evaluateDemoLabel('b',true).comparison];

export function FoodLogPage() {
  const [tryExample,setTryExample]=useState(false);
  const [id,setId]=useState<number|null>(null);
  const [portion,setPortion]=useState('');
  const [status,setStatus]=useState('');
  const diary=useFoodDiary();
  const selected=fruit.find(food=>food.id===id);
  const entry=selected?makeProduceLogEntry(selected,portion):null;
  function add(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!entry || diary.entries.length>=maxDiaryEntries)return;
    diary.add(entry);
    setStatus(`Added ${entry.grams} g of ${entry.name}.`);
    setPortion('');
  }
  return <div className="mx-auto w-full max-w-6xl px-4 pb-28 pt-7 sm:px-8">
    <Helmet><title>{('Food log') + ' | ' + projectTitle}</title></Helmet>
    <header className="grid gap-4 overflow-hidden rounded-3xl border border-emerald-100 bg-linear-to-r from-emerald-50 to-white p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-7">
      <div><p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-emerald-800">FOOD DIARY</p><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">What did you eat?</h1>
      <p className="mt-2 text-sm text-slate-700">Choose a food, enter how much you ate, and see your totals.</p>
      <a href="#log-fruit" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-800 px-4 font-semibold text-white">Log a food <ArrowRight size={16} aria-hidden="true"/></a></div>
      <img src="/phase-ii/fruits/guava.webp" width="160" height="115" alt="" className="hidden h-28 w-42 rounded-2xl object-cover sm:block" />
    </header>
    <div className="mt-5 grid gap-3 sm:grid-cols-2">
      <Link to="/label-compare" className="flex items-center gap-3 rounded-2xl border border-rose-100 bg-rose-50 p-4 text-rose-950 hover:border-rose-300 focus-visible:outline-2 focus-visible:outline-rose-800">
        <PackageCheck className="size-6 shrink-0" aria-hidden="true"/><span><strong className="block">Log a packaged food</strong><small className="text-slate-700">Enter and check the package label first.</small></span><ArrowRight className="ml-auto size-4 shrink-0" aria-hidden="true"/>
      </Link>
      <button type="button" aria-expanded={tryExample} onClick={()=>setTryExample(!tryExample)} className="flex min-h-14 items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-left text-emerald-950 hover:border-emerald-300 focus-visible:outline-2 focus-visible:outline-emerald-800">
        <PlayCircle className="size-6 shrink-0" aria-hidden="true"/><span><strong className="block">{tryExample?'Close practice log':'Try a sample'}</strong><small className="text-slate-700">Practice without changing your log.</small></span>
      </button>
    </div>
    {tryExample && <FoodLog key="sample" slots={demoSlots}/>}
    <section id="log-fruit" aria-labelledby="log-fruit-title" className="mt-5 scroll-mt-28 rounded-3xl border border-emerald-100 bg-white p-4 sm:p-5">
      <h2 id="log-fruit-title" className="flex items-center gap-2 text-xl font-bold"><Apple size={19} aria-hidden="true"/> 1. Choose a fruit</h2>
      <div className="mt-3 grid grid-cols-2 gap-2 min-[450px]:grid-cols-3 md:grid-cols-6">
        {fruit.map(food=><button key={food.id} type="button" aria-pressed={id===food.id} onClick={()=>{setId(food.id);setStatus('');}}
          className={`overflow-hidden rounded-xl border text-left font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 ${id===food.id?'border-emerald-700 bg-emerald-100 ring-1 ring-emerald-700':'border-emerald-100 bg-white hover:bg-emerald-50'}`}>
          <img src={`/phase-ii/fruits/${fruitImages[food.id]}.webp`} width="140" height="105" alt="" loading="lazy" className="h-24 w-full object-cover sm:h-28"/>
          <span className="block p-2 text-xs sm:text-sm">{food.name}</span>
        </button>)}
      </div>
      <form onSubmit={add} className="mt-4 rounded-xl bg-emerald-50 px-3 py-2.5">
        <h3 className="mb-2 text-base font-extrabold text-emerald-950">2. Add the amount you ate</h3>
        <div className="flex flex-wrap items-end gap-2">
          <label className="grid gap-1 text-sm font-semibold">Amount eaten (g)
          <input value={portion} onChange={event=>setPortion(event.target.value)} inputMode="decimal" placeholder="e.g. 80" className="min-h-11 w-28 rounded-xl border border-emerald-300 bg-white px-3 text-base"/></label>
          <button type="submit" disabled={!entry||diary.entries.length>=maxDiaryEntries} className="min-h-11 rounded-xl bg-emerald-800 px-3 font-bold text-white disabled:bg-slate-200 disabled:text-slate-700">{selected?`Log ${selected.name.toLowerCase()}`:'Log fruit'}</button>
        </div>
        <p className="mt-2 text-xs text-slate-700">{!selected?'Select a fruit first.':`Enter 1–1,000 g of raw ${selected.name.toLowerCase()}.`} {selected && <a href={foodSource(selected.id)} target="_blank" rel="noreferrer" className="font-semibold text-emerald-900 underline">USDA data</a>}</p>
        <p className="mt-1 text-sm font-semibold text-emerald-950" role="status">{status}</p>
      </form>
    </section>
    <FoodLog slots={[]} shared showEmpty />
  </div>;
}
