import { projectTitle } from '@/project';
import { useEffect, useMemo, useState } from 'react';
import { ChefExpression } from '../assistant/ChefExpression';
import { ArrowRight, ArrowUpRight, CalendarDays, ClipboardList, ShoppingBasket, Sparkles, Utensils } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { basketTotal, budgetOptions, checkedNumber, foods, mealNames, packCost, pantryBalance, planWeek, shoppingNeeds, shoppingFit, scaleWeek, weekdays, weeklyBasket, weeklyShopExample, type FoodKey, type FruitChoice, type MealPreference, type Pantry, type Quote, type Quotes, type PortionScale, type BudgetOption } from './weeklyShopModel';

const money = new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:2 });
const field = 'min-h-11 w-full min-w-0 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-800';
const panel = 'scroll-mt-24 rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:scroll-mt-28 sm:p-6';
type WeightGoal = 'none' | 'loss' | 'gain';
const goalCards = [
  {key:'vegan', title:'Vegan', detail:'Switch to plant-based meals and groceries.', image:'vegan', tint:'bg-emerald-50'},
  {key:'carbs', title:'Carb information', detail:'Compare carbs per portion. For label reading and diabetes education.', image:'carbs', tint:'bg-rose-50'},
  {key:'loss', title:'Weight loss', detail:'Choose your own recipe portion size.', image:'loss', tint:'bg-emerald-50'},
  {key:'gain', title:'Weight gain', detail:'Choose your own recipe portion size.', image:'gain', tint:'bg-rose-50'},
] as const;

const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const shortcutCards = [
  { to: '#meal-plan', title: 'See the menu', text: 'Four ideas for each day', icon: Utensils, color: 'bg-emerald-100 text-emerald-950' },
  { to: '#pantry-stock', title: 'Use what you have', text: 'Enter stock and prices', icon: ShoppingBasket, color: 'bg-rose-100 text-rose-950' },
  { to: '#shop-buy', title: 'Get a shopping list', text: 'Only what’s missing', icon: ClipboardList, color: 'bg-amber-100 text-amber-950' },
];
function mealPicture(ingredients: Partial<Record<FoodKey, number>>, mealIndex: number) {
  if (ingredients.guava) return '/phase-ii/fruits/guava.webp';
  if (ingredients.banana) return '/phase-ii/fruits/banana.webp';
  if (mealIndex === 0 && ingredients.tomato) return '/phase-ii/tomato.jpg';
  return '/phase-ii/meal.jpg';
}
const qty = (value: number, key: FoodKey) => foods[key].unit === 'pcs' ? `${value} pcs` :
  value >= 1000 ? `${Number((value/1000).toFixed(3))} kg` : `${value} g`;

// Session memory only. No profile, quotes or pantry data are written to storage.
let session: {people:number; preference:MealPreference; fruit:FruitChoice; budget:string; store:0|1;
  storeNames:string[]; quotes:[Quotes,Quotes]; fees:string[]; pantry:Pantry; example:boolean; factor:PortionScale; weightGoal:WeightGoal; showCarbs:boolean;} | undefined;

export function WeeklyShop() {
  const [people, setPeople] = useState(() => session?.people ?? 1);
  const [preference, setPreference] = useState<MealPreference>(() => session?.preference ?? 'veg');
  const [fruit, setFruit] = useState<FruitChoice>(() => session?.fruit ?? 'standard');
  const [budget, setBudget] = useState(() => session?.budget ?? '');
  const [day, setDay] = useState(() => (new Date().getDay() + 6) % 7);
  const [store, setStore] = useState<0 | 1>(() => session?.store ?? 0);
  const [storeNames, setStoreNames] = useState(() => session?.storeNames ?? ['Store A', 'Store B']);
  const [quotes, setQuotes] = useState<[Quotes, Quotes]>(() => session?.quotes ?? [{}, {}]);
  const [fees, setFees] = useState(() => session?.fees ?? ['', '']);
  const [pantry, setPantry] = useState<Pantry>(() => session?.pantry ?? {});
  const [copied, setCopied] = useState('');
  const [example, setExample] = useState(() => session?.example ?? false);
  const [weightGoal, setWeightGoal] = useState<WeightGoal>(() => session?.weightGoal ?? 'none');
  const [factor, setFactor] = useState<PortionScale>(() => session?.factor ?? 1);
  const [showCarbs, setShowCarbs] = useState(() => session?.showCarbs ?? false);
  const [showSugar, setShowSugar] = useState(false);
  const [chefMode, setChefMode] = useState<'why' | 'budget' | null>(null);
  const [applied, setApplied] = useState('');
  useEffect(() => {
    session = {people, preference, fruit, budget, store, storeNames, quotes, fees, pantry, example, factor, weightGoal, showCarbs};
  }, [people, preference, fruit, budget, store, storeNames, quotes, fees, pantry, example, factor, weightGoal, showCarbs]);
  function toggleGoal(key: typeof goalCards[number]['key']) {
    if(key==='carbs'){setShowCarbs(current=>!current); return;}
    setApplied('');setCopied('');
    if(key==='vegan')setPreference(current=>current==='vegan'?'veg':'vegan');
    else {setWeightGoal(current=>current===key?'none':key);setFactor(1);}
  }
  const plan = useMemo(() => scaleWeek(planWeek(preference, fruit),factor), [preference, fruit, factor]);
  const basket = useMemo(() => weeklyBasket(plan, people), [plan, people]);
  const balance = pantryBalance(basket, pantry);
  const invalidPantry = balance.some(row => row.invalid);
  const shopping = shoppingNeeds(balance);
  const totals = [basketTotal(shopping, quotes[0], fees[0]), basketTotal(shopping, quotes[1], fees[1])];
  const cap = checkedNumber(budget);
  const savings = !invalidPantry && totals[0].total !== null && totals[1].total !== null ? Math.round((totals[0].total - totals[1].total)*100)/100 : null;
  const fruitAndVeg = basket.filter(({ key }) => ['Fruit','Vegetables'].includes(foods[key].group)).length;
  const names = storeNames.map((name, i) => name.trim() || (i === 0 ? 'Store A' : 'Store B'));
  const options = invalidPantry ? [] : budgetOptions(preference, people, pantry, quotes, fees, factor);
  const best = options[0];
  const currentTotal = invalidPantry ? null : totals[store].total;
  const better = best && (best.fruit !== fruit || best.store !== store) && (currentTotal === null || best.total < currentTotal) ? best : null;
  const whyPlan = `${preference === 'vegan' ? 'Vegan' : preference === 'eggs' ? 'Vegetarian with eggs' : 'Vegetarian'} template for ${people} ${people === 1 ? 'person' : 'people'}. The grocery list subtracts the pantry amounts you enter and rounds up to whole store packs.`;
  const whySwap = better
    ? `${better.fruit !== fruit ? (better.fruit === 'banana' ? 'Replace guava with banana in the affected meals.' : 'Bring guava back into the affected meals.') : 'Keep the meals the same.'} ${better.store !== store ? 'Shop at ' + names[better.store] + '. ' : ''}${currentTotal === null ? 'Current basket is not fully priced; savings are unknown.' : 'Save ' + money.format(currentTotal - better.total) + ' versus the selected basket.'}`
    : !best ? 'Enter a pack size, price and any fee to compare complete baskets.' : 'No lower-cost fully priced option was found.';
  function applyOption(option: BudgetOption) {
    const before = currentTotal;
    setFruit(option.fruit);setStore(option.store);setCopied('');
    setApplied(before !== null ? `Basket updated: ${money.format(before)} → ${money.format(option.total)}.` : `Basket updated: ${money.format(option.total)}.`);
  }
  const list = invalidPantry ? '' : shopping.map(({key, amount})=>{
    const cost = packCost(amount, quotes[store][key], foods[key].unit);
    return `${foods[key].name} — need ${qty(amount, key)}${cost ? ` · ${cost.packs} pack${cost.packs===1?'':'s'} at ${names[store]}` : ''}`;
  }).join('\n');
  function editQuote(key: FoodKey, fieldName: keyof Quote, value: string) {
    setQuotes(previous => {
      const next: [Quotes, Quotes] = [previous[0], previous[1]];
      const old = previous[store][key] ?? { qty:'', price:'' };
      next[store] = { ...previous[store], [key]: { ...old, [fieldName]:value } };
      return next;
    });
  }
  async function copyList() {
    if (!list) return;
    try { await navigator.clipboard.writeText(list); setCopied('Shopping list copied.'); }
    catch { setCopied('Copy is unavailable. Open the text version below and copy it manually.'); }
  }
  function editPantry(key: FoodKey, value: string) {
    setPantry(previous => ({ ...previous, [key]:value }));
    setCopied('');
  }
  function toggleExample() {
    if (example) {
      setExample(false); setPantry({}); setQuotes([{}, {}]); setFees(['', '']); setStoreNames(['Store A','Store B']); setBudget('');
    } else {
      const sample = weeklyShopExample();
      setExample(true); setPantry(sample.pantry); setQuotes(sample.quotes); setFees(sample.fees);
      setStoreNames(sample.names); setBudget(sample.budget);
    }
    setChefMode(null); setApplied(''); setPeople(1); setFactor(1); setWeightGoal('none'); setPreference('veg'); setFruit('standard'); setStore(0); setDay(0); setCopied('');
  }
  return <div className="min-h-screen bg-white">
    <Helmet><title>{('Weekly shop') + ' | ' + projectTitle}</title></Helmet>
    <div className="mx-auto grid max-w-6xl gap-5 px-4 pb-24 pt-6 sm:px-6 sm:pt-10">
      <header className="grid overflow-hidden rounded-3xl border border-emerald-100 bg-linear-to-br from-emerald-50 via-white to-rose-50 sm:grid-cols-[1.4fr_1fr]">
        <div className="p-5 sm:p-8">
          <p className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-950"><CalendarDays aria-hidden="true" className="size-4" /> 7 days · 4 meals a day</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-emerald-950 sm:text-5xl">Weekly Plan</h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-700 sm:text-base">Choose meals for the week and build a shopping list that uses what you already have.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href="#plan-setup" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-900 px-4 text-sm font-bold text-white hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900">Set up my week <ArrowRight className="size-4" aria-hidden="true" /></a>
            <button type="button" onClick={toggleExample} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 text-sm font-bold text-emerald-900 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-900"><Sparkles className="size-4" aria-hidden="true" /> {example ? 'Clear sample basket' : 'Load sample basket'}</button>
          </div>
          <p className="mt-2 text-xs text-slate-600" aria-live="polite">{example ? 'Example active · fictional pantry and store prices' : 'Just exploring? The sample fills in fictional prices and pantry stock, replacing your current inputs.'}</p>
        </div>
        <img src="/phase-ii/basket.jpg" alt="" width="1024" height="1024" className="h-32 w-full object-cover object-center sm:h-full sm:min-h-56" />
      </header>
      <nav aria-label="Plan shortcuts" className="grid gap-2 sm:grid-cols-3 sm:gap-3">
        {shortcutCards.map(({to,title,text,icon:Icon,color})=><a key={to} href={to} className="flex min-w-0 items-center gap-3 rounded-2xl border border-emerald-100 bg-white p-3 shadow-sm transition-colors hover:border-emerald-300 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-900">
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${color}`}><Icon className="size-5" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-emerald-950">{title}</span><span className="block text-xs text-slate-600">{text}</span></span>
          <ArrowRight className="size-4 shrink-0 text-emerald-800" aria-hidden="true" />
        </a>)}
      </nav>
      <section id="plan-setup" aria-labelledby="shop-setting" className={panel}>
        <h2 id="shop-setting" className="text-xl font-bold text-emerald-950">1. Set up your week</h2>
        <p className="mt-1 text-sm text-slate-700">Pick who you’re cooking for. Your meal ideas and grocery quantities update as you go.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-sm font-semibold">People
            <select className={field} value={people} onChange={e=>setPeople(Number(e.target.value))}>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>{n}</option>)}</select>
          </label>
          <label className="grid gap-1 text-sm font-semibold">Meal preference
            <select className={field} value={preference} onChange={e=>setPreference(e.target.value as MealPreference)}>
              <option value="veg">Vegetarian, no eggs</option><option value="eggs">Vegetarian meals + eggs</option><option value="vegan">Vegan meal ideas</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-semibold">Weekly basket budget (₹, optional)
            <input className={field} value={budget} inputMode="decimal" onChange={e=>setBudget(e.target.value)} placeholder="e.g. 1200" />
          </label>
        </div>
        <fieldset className="mt-5 min-w-0">
          <legend className="text-base font-extrabold text-emerald-950">Personalize your plan</legend>
          <p className="mt-1 text-sm text-slate-700">Choose the tools you want to use. These are meal preferences and portion controls, not medical plans.</p>
          <div className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {goalCards.map(({key,title,detail,image,tint})=>{
              const selected=key==='vegan'?preference==='vegan':key==='carbs'?showCarbs:weightGoal===key;
              return <button type="button" key={key} aria-pressed={selected} onClick={()=>toggleGoal(key)}
                className={`group flex min-w-0 flex-col overflow-hidden rounded-2xl border text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 ${selected?'border-emerald-700 ring-1 ring-emerald-700':'border-gray-200 hover:border-emerald-400'} ${tint}`}>
                <img src={`/phase-ii/goals/${image}.webp`} width="640" height="320" loading="lazy" decoding="async" alt="" className="h-24 w-full object-cover sm:h-32"/>
                <span className="flex w-full flex-1 flex-col gap-1 px-2.5 py-2.5 sm:px-3">
                  <strong className="text-sm leading-snug text-emerald-950">{title}</strong><span className="text-xs leading-snug text-slate-700">{detail}</span>
                  {selected&&<span className="text-xs font-bold text-emerald-800" aria-hidden="true">✓ Selected</span>}
                </span>
              </button>;
            })}
          </div>
          {weightGoal!=='none' && <div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3">
            <label className="grid max-w-xs gap-1 text-sm font-semibold">Recipe portion multiplier
              <select className={field} value={factor} onChange={e=>{setFactor(Number(e.target.value) as PortionScale);setApplied('');setCopied('');}}>
                <option value="0.75">0.75× · Smaller</option><option value="1">1× · Standard</option><option value="1.25">1.25× · Larger</option>
              </select>
            </label>
            <p className="mt-1 text-xs text-slate-700">You choose the size. This changes ingredient amounts, not a calorie or weight target.</p>
          </div>}
          {showCarbs&&<div className="mt-3 rounded-xl border border-rose-100 bg-rose-50 p-3 text-sm text-slate-800">
            <p>Carbs are not verified for these weekly recipes. This option doesn’t change the menu.</p>
            <Link to="/produce#produce-compare-heading" className="inline-flex min-h-11 items-center font-semibold text-emerald-900 underline">Compare carbs at equal portions</Link>
          </div>}
        </fieldset>
        <details className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50/40 px-3">
          <summary className="min-h-11 cursor-pointer content-center text-sm font-bold text-emerald-900">Sugar label tools</summary>
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={showSugar} onChange={e=>setShowSugar(e.target.checked)} /> Show no-added-sugar and sugar-free label guidance</label>
          {showSugar && <p className="pb-3 text-sm">Fruit naturally contains sugar. <Link to="/label-compare" className="font-semibold text-emerald-900 underline">Check a package label</Link>.</p>}
        </details>
        <a href="#meal-plan" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-emerald-900 underline underline-offset-4">See my meals <ArrowRight className="size-4" aria-hidden="true" /></a>
        {budget.trim() && cap === null && <p className="mt-2 text-sm text-rose-900">Enter an amount from ₹0 to ₹100,000, with up to two decimal places.</p>}
      </section>
      <section aria-labelledby="meal-plan" className={panel}>
        <h2 id="meal-plan" className="flex scroll-mt-24 items-center gap-2 text-xl font-bold text-emerald-950 sm:scroll-mt-28"><CalendarDays className="size-5" aria-hidden="true" /> 2. See your meals</h2>
        <p className="mt-2 text-sm text-slate-700">{preference === 'vegan' ? 'Vegan · Contains wheat and soy' : 'Contains wheat and dairy'} · Not an allergy check</p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-emerald-950">Choose a day</p>
            <div aria-label="Day of the week" role="group" className="mt-1.5 flex flex-wrap gap-1.5">
              {weekdays.map((label,i)=><button key={label} type="button" aria-label={label} aria-pressed={day===i} onClick={()=>setDay(i)} className={`min-h-11 min-w-10 rounded-xl border px-2 text-xs font-bold sm:min-w-12 ${day===i ? 'border-emerald-900 bg-emerald-900 text-white' : 'border-emerald-100 bg-emerald-50 text-emerald-950 hover:bg-emerald-100'}`}>{dayLabels[i]}</button>)}
            </div>
          </div>
          <label className="grid w-full max-w-xs gap-1 text-sm font-semibold sm:w-auto">Fruit option
            <select className={field} value={fruit} onChange={e=>{setFruit(e.target.value as FruitChoice); setCopied('');}}>
              <option value="standard">Bananas and guavas</option><option value="banana">Swap guavas for bananas</option>
            </select>
          </label>
        </div>
        <h3 className="mt-4 font-bold text-emerald-950">{weekdays[day]}’s meals</h3>
        <ul className="mt-2 grid gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
          {plan[day].map((item,i)=><li key={mealNames[i]} className="min-w-0 overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
            <div className="relative h-32 overflow-hidden sm:h-36">
              <img src={mealPicture(item.ingredients,i)} alt="" width="512" height="512" loading="lazy" decoding="async" className="h-full w-full object-cover" />
              <p className="absolute left-2 top-2 rounded-full bg-white px-2 py-1 text-xs font-bold text-emerald-950 shadow-sm">{mealNames[i]}</p>
            </div>
            <div className="p-3">
              <h4 className="font-bold leading-snug text-emerald-950">{item.title}</h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">{Object.keys(item.ingredients).map(key=>foods[key as FoodKey].name).join(' · ')}</p>
            </div>
          </li>)}
        </ul>
        <p className="mt-2 text-xs text-slate-600">Photos illustrate ingredients and meal ideas, not exact recipes.</p>
        <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3">
          <h3 className="font-bold text-emerald-950">Ask Chef Leaf about this plan</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" aria-pressed={chefMode==='why'} onClick={()=>setChefMode('why')} className="min-h-11 rounded-xl border border-emerald-800 px-3 text-sm font-semibold">Why these meals?</button>
            <button type="button" aria-pressed={chefMode==='budget'} onClick={()=>{setApplied('');setChefMode('budget');}} className="min-h-11 rounded-xl border border-emerald-800 px-3 text-sm font-semibold">Can I spend less?</button>
          </div>
          {chefMode && <div className="mt-3 flex items-center gap-3">
            <ChefExpression state={chefMode==='why' ? 'recommendation' : applied ? 'success' : better ? 'comparing' : best ? 'ready' : 'clarifying'} />
            <div className="min-w-0 text-sm text-slate-800">
              <p role="status">{chefMode==='why' ? whyPlan : applied || whySwap}</p>
              {chefMode==='budget' && better && <button type="button" onClick={()=>applyOption(better)} className="mt-2 min-h-11 rounded-xl bg-emerald-900 px-3 font-semibold text-white">Apply cheaper option</button>}
            </div></div>}
        </div>
        <p className="mt-4 text-sm text-slate-700"><strong>{fruitAndVeg} different fruits and vegetables</strong> in this week’s template. That is a variety count, not a health score or a nutritional adequacy claim. <a href="https://www.nin.res.in/dietaryguidelines/pdfjs/locale/DGI24thJune2024fin.pdf#page=18" target="_blank" rel="noreferrer" className="font-semibold text-emerald-900 underline">ICMR–NIN guidance on variety</a>.</p>
      </section>
      <section aria-labelledby="basket-prices" className={panel}>
        <h2 id="basket-prices" className="flex scroll-mt-24 items-center gap-2 text-xl font-bold text-emerald-950 sm:scroll-mt-28"><ShoppingBasket className="size-5" aria-hidden="true" /> 3. Use your pantry and price the basket</h2>
        <p className="mt-2 max-w-3xl text-sm text-slate-700">Tell us what’s at home, then enter prices for what you still need. No live prices; quantities exclude oil and seasonings.</p>
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-950"><p className="font-bold">{basket.length} ingredients</p><p className="text-xs text-slate-700">In the weekly menu</p></div>
          <div className="rounded-xl bg-amber-50 p-3 text-amber-950"><p className="font-bold">{invalidPantry ? 'Check pantry amounts' : `${balance.filter(row=>row.remaining===0).length} already covered`}</p><p className="text-xs text-slate-700">By your pantry</p></div>
          <div className="rounded-xl bg-rose-50 p-3 text-rose-950"><p className="font-bold">{invalidPantry ? 'Needs recalculation' : `${shopping.length} items to buy`}</p><p className="text-xs text-slate-700">On your shopping list</p></div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {totals.map((result,i)=><article key={i} className={`rounded-2xl border p-3 ${result.total !== null && cap !== null && result.total > cap ? 'border-rose-200 bg-rose-50' : 'border-emerald-100 bg-emerald-50'}`}>
            <h3 className="break-words font-bold text-emerald-950">{names[i]}</h3>
            <p className="mt-1 text-sm text-slate-800">{invalidPantry ? 'Fix the pantry amount to calculate costs.' : shopping.length === 0 ? 'No purchase needed for this plan.' : result.total === null ? `${result.priced}/${shopping.length} items priced · ${money.format(result.subtotal)} subtotal before fees` : `Estimated basket: ${money.format(result.total)} including entered fees`}</p>
            {!invalidPantry && result.total !== null && cap !== null && <p className="mt-1 text-sm font-semibold">{result.total > cap ? `${money.format(result.total-cap)} over budget` : `${money.format(cap-result.total)} left in budget`}</p>}
          </article>)}
        </div>
        <p className="mt-3 text-sm font-semibold text-slate-700" aria-live="polite">{invalidPantry ? 'Correct the highlighted amounts to show the shopping list and budget.' : shopping.length === 0 ? 'Your pantry covers this list.' : savings === null ? 'Enter every needed pack and the fees for both stores to compare totals.' : savings === 0 ? 'The two entered estimates are equal.' : `${names[savings > 0 ? 1 : 0]} is ${money.format(Math.abs(savings))} lower based on the values entered.`}</p>
        <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3" aria-live="polite">
          <h3 className="font-bold text-emerald-950">Budget option</h3>
          {!best ? <p className="mt-1 text-sm text-slate-700">Complete a store quote to see the lowest listed option.</p> :
            <><p className="mt-1 text-sm text-slate-800"><strong>{best.fruit === 'banana' ? 'Banana swap' : 'Bananas and guavas'}</strong> · {best.total === 0 ? 'no purchase needed' : `${names[best.store]} · ${money.format(best.total)}`}{cap === null ? '' : best.total > cap ? ` · ${money.format(best.total-cap)} over budget` : ` · ${money.format(cap-best.total)} left in budget`}. Lowest of {options.length} fully priced options, not a live or health recommendation.</p>
              {better && <><p className="mt-1 text-sm text-slate-800">{whySwap}</p><button type="button" onClick={()=>applyOption(better)} className="mt-2 min-h-11 rounded-xl border border-emerald-900 px-3 font-semibold text-emerald-950">Use this option</button></>}
              {cap !== null && best.total > cap && <p className="mt-2 text-sm font-semibold text-rose-900">No fully priced option fits your budget. Unpriced options are not counted.</p>}
            </>}
        </div>
        {applied && <p role="status" className="mt-2 text-sm text-emerald-900">{applied}</p>}
        <h3 id="pantry-stock" className="mt-5 scroll-mt-24 font-bold text-emerald-950">What’s already at home?</h3>
        <div className="mt-2 grid grid-cols-2 gap-2" aria-label="Store to edit">
          {([0,1] as const).map(i=><button type="button" key={i} onClick={()=>setStore(i)} aria-pressed={store===i} className={`min-h-11 truncate rounded-xl border px-3 font-semibold ${store===i?'border-emerald-900 bg-emerald-900 text-white':'border-emerald-200 text-emerald-950'}`}>Edit {names[i]}</button>)}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-semibold">Store name
            <input className={field} maxLength={36} value={storeNames[store]} onChange={e=>setStoreNames(old=>old.map((name,i)=>i===store?e.target.value:name))} />
          </label>
          <label className="grid gap-1 text-sm font-semibold">Delivery and other fees (₹)
            <input className={field} inputMode="decimal" placeholder="0 if confirmed free" value={fees[store]} onChange={e=>setFees(old=>old.map((fee,i)=>i===store?e.target.value:fee))} />
          </label>
        </div>
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {balance.map(({key,amount,used,remaining,surplus,invalid})=>{
            const quote = quotes[store][key];
            const total = totals[store].total;
            const fit = !invalidPantry && ['Fruit','Vegetables'].includes(foods[key].group) ? shoppingFit(amount,used,cap===null||total===null?null:total<=cap) : null;
            const cost = !invalid && remaining > 0 ? packCost(remaining, quote, foods[key].unit) : null;
            return <li key={key} className="min-w-0 rounded-xl border border-emerald-100 bg-white p-3">
              <div className="flex flex-wrap items-center justify-between gap-x-3">
                <h3 className="font-bold text-emerald-950">{foods[key].name} <span className="text-sm font-medium text-slate-700">· need {qty(amount,key)}</span></h3>
                {!invalid && <p className="text-sm font-semibold text-emerald-900">{remaining === 0 ? 'Covered by pantry' : `Buy ${qty(remaining,key)}`}</p>}
              </div>
              {fit && <details className="mt-2 text-xs text-emerald-900"><summary className="cursor-pointer font-semibold">Shopping fit: {fit.total}/100</summary>Plan {fit.plan}/40 · basket budget {fit.budget}/35 · pantry {fit.pantry}/25. Not a health score.</details>}
              <div className="mt-2 flex flex-wrap items-end gap-2">
                <label className="grid min-w-24 flex-1 gap-1 text-xs font-semibold">At home ({foods[key].unit})
                  <input aria-label={`${foods[key].name} at home`} aria-invalid={invalid} className={field} inputMode={foods[key].unit === 'pcs' ? 'numeric' : 'decimal'} placeholder="0 if none" value={pantry[key] ?? ''} onChange={e=>editPantry(key,e.target.value)} />
                </label>
                <button className="min-h-11 rounded-xl border border-emerald-200 px-3 text-sm font-semibold text-emerald-950" type="button" onClick={()=>editPantry(key,String(amount))}>Have enough</button>
              </div>
              {invalid ? <p className="mt-1 text-xs text-rose-900">Enter a non-negative amount{foods[key].unit === 'pcs' ? ' in whole pieces' : ' with up to two decimal places'} (max 100,000).</p> :
                <p className="mt-1 text-xs text-slate-700">Use {qty(used,key)} from pantry{surplus > 0 && ` · ${qty(surplus,key)} stays at home`}.</p>}
              {!invalid && remaining > 0 && <><div className="mt-2 grid grid-cols-2 gap-2">
                <label className="grid gap-1 text-xs font-semibold">Pack size ({foods[key].unit})
                  <input aria-label={`${foods[key].name} pack size`} className={field} inputMode="decimal" value={quote?.qty ?? ''} onChange={e=>editQuote(key,'qty',e.target.value)} />
                </label>
                <label className="grid gap-1 text-xs font-semibold">Pack price (₹)
                  <input aria-label={`${foods[key].name} pack price`} className={field} inputMode="decimal" value={quote?.price ?? ''} onChange={e=>editQuote(key,'price',e.target.value)} />
                </label>
              </div><p className="mt-2 text-xs text-slate-700">{cost ? `${cost.packs} pack${cost.packs===1?'':'s'} · ${money.format(cost.cost)} · ${qty(cost.leftover,key)} left after this plan` : 'Size and price needed'}</p></>}
            </li>;
          })}
        </ul>
      </section>
      <section aria-labelledby="shop-buy" className={panel}>
        <h2 id="shop-buy" className="flex scroll-mt-24 items-center gap-2 text-xl font-bold text-emerald-950 sm:scroll-mt-28"><ClipboardList className="size-5" aria-hidden="true" /> 4. Take the list shopping</h2>
        <p className="mt-2 text-sm text-slate-700">Copy the list. Check stock and price at the store.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={!list} onClick={copyList} className="min-h-11 rounded-xl bg-emerald-900 px-4 font-semibold text-white disabled:bg-slate-200 disabled:text-slate-700">Copy shopping list</button>
          <a href="https://www.swiggy.com/instamart" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-emerald-900 px-4 font-semibold text-emerald-950">Open Instamart <ArrowUpRight className="size-4" aria-hidden="true" /></a>
        </div>
        <p className="mt-2 text-sm text-emerald-900" role="status">{copied}</p>
        <details className="mt-3"><summary className="cursor-pointer font-semibold text-emerald-900">View shopping list as text</summary><pre className="mt-2 whitespace-pre-wrap rounded-xl bg-emerald-50 p-3 text-sm">{list || (invalidPantry ? 'Correct the highlighted pantry amounts to build the list.' : 'No items to buy.')}</pre></details>
        <p className="mt-4 text-xs text-slate-700">No account needed. Your plan stays while you move around the app in this tab, and resets on reload.</p>
      </section>
    </div>
  </div>;
}
