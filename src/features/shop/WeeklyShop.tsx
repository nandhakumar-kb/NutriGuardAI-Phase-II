import { useEffect, useMemo, useState } from 'react';
import { ChefExpression } from '../assistant/ChefExpression';
import { ArrowUpRight, CalendarDays, ClipboardList, ShoppingBasket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { basketTotal, budgetOptions, checkedNumber, foods, mealNames, packCost, pantryBalance, planWeek, shoppingNeeds, shoppingFit, scaleWeek, weekdays, weeklyBasket, weeklyShopExample, type FoodKey, type FruitChoice, type MealPreference, type Pantry, type Quote, type Quotes, type PortionScale, type BudgetOption } from './weeklyShopModel';

const money = new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:2 });
const field = 'min-h-11 w-full min-w-0 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-800';
const panel = 'rounded-3xl border border-emerald-100 bg-white p-4 sm:p-6';
const qty = (value: number, key: FoodKey) => foods[key].unit === 'pcs' ? `${value} pcs` :
  value >= 1000 ? `${Number((value/1000).toFixed(3))} kg` : `${value} g`;

// Session memory only. No profile, quotes or pantry data are written to storage.
let session: {people:number; preference:MealPreference; fruit:FruitChoice; budget:string; store:0|1;
  storeNames:string[]; quotes:[Quotes,Quotes]; fees:string[]; pantry:Pantry; example:boolean; factor:PortionScale;} | undefined;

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
  const [weightGoal, setWeightGoal] = useState(() => session?.factor !== undefined && session.factor !== 1 ? 'custom' : 'none');
  const [factor, setFactor] = useState<PortionScale>(() => session?.factor ?? 1);
  const [showCarbs, setShowCarbs] = useState(false);
  const [showSugar, setShowSugar] = useState(false);
  const [chefMode, setChefMode] = useState<'why' | 'budget' | null>(null);
  const [applied, setApplied] = useState('');
  useEffect(() => {
    session = {people, preference, fruit, budget, store, storeNames, quotes, fees, pantry, example, factor};
  }, [people, preference, fruit, budget, store, storeNames, quotes, fees, pantry, example, factor]);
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
    <Helmet><title>Weekly shop | NutriGuardAI</title></Helmet>
    <div className="mx-auto grid max-w-6xl gap-5 px-4 pb-14 pt-8 sm:px-6 sm:pt-12">
      <header className="rounded-2xl border border-emerald-100 border-l-4 border-l-emerald-700 bg-linear-to-r from-emerald-50 to-white p-5 text-slate-950 sm:p-6">
        <p className="text-xs font-extrabold uppercase tracking-[.18em] text-emerald-800">MEALS & GROCERIES</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-5xl">Weekly Plan</h1>
        <p className="mt-1 text-sm text-slate-700">Meals · Pantry · Budget</p>
        <nav aria-label="Plan shortcuts" className="mt-3 flex flex-wrap gap-3 text-sm font-semibold text-emerald-900">
          <a href="#meal-plan" className="inline-flex min-h-11 items-center underline">Today’s meals</a>
          <a href="#pantry-stock" className="inline-flex min-h-11 items-center underline">What’s at home</a>
          <a href="#shop-buy" className="inline-flex min-h-11 items-center underline">Shopping list</a>
        </nav>
      </header>
      <section aria-labelledby="shop-setting" className={panel}>
        <h2 id="shop-setting" className="text-xl font-bold text-emerald-950">1. Set up your week</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={toggleExample} className="min-h-11 rounded-xl border border-emerald-900 px-3 font-semibold text-emerald-950">{example ? 'Clear sample basket' : 'Load sample basket'}</button>
          <p className="text-sm text-slate-700">{example ? 'Fictional store prices' : 'Replaces current inputs with sample data.'}</p>
        </div>
        <details open className="mt-3 rounded-xl bg-linear-to-br from-emerald-50 to-white p-3"><summary className="min-h-11 cursor-pointer content-center font-bold text-emerald-900">Personalize your week</summary><div className="mt-2 grid gap-3 sm:grid-cols-3">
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
        <fieldset className="mt-3 grid gap-2">
          <legend className="text-sm font-semibold">Optional preferences</legend>
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={showSugar} onChange={e=>setShowSugar(e.target.checked)} /> No added sugar / sugar-free label tools</label>
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={showCarbs} onChange={e=>setShowCarbs(e.target.checked)} /> Show carb details (diabetes)</label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-semibold">Weight goal
              <select className={field} value={weightGoal} onChange={e=>{setWeightGoal(e.target.value);setFactor(1);}}>
                <option value="none">None</option><option value="custom">Custom portions</option><option value="gain">Weight gain</option><option value="loss">Weight loss</option>
              </select>
            </label>
            {weightGoal !== 'none' && <label className="grid gap-1 text-sm font-semibold">Recipe portion multiplier
              <select className={field} value={factor} onChange={e=>setFactor(Number(e.target.value) as PortionScale)}>
                <option value="0.75">0.75×</option><option value="1">1×</option><option value="1.25">1.25×</option>
              </select><small>Changes grocery amounts. No calorie or weight target.</small>
            </label>}
          </div>
        </fieldset>
        {showSugar && <p className="mt-2 text-sm">Choose unsweetened ingredients. Fruit still contains sugar. <Link to="/label-compare" className="font-semibold text-emerald-900 underline">Check a package label</Link>.</p>}
        {showCarbs && <p className="mt-2 text-sm">Carbs are not verified for these recipes. <Link to="/produce" className="font-semibold text-emerald-900 underline">Compare source-linked portions</Link>. Ask your care team about personal targets.</p>}
        </details>
        {budget.trim() && cap === null && <p className="mt-2 text-sm text-rose-900">Enter an amount from ₹0 to ₹100,000, with up to two decimal places.</p>}
      </section>
      <section aria-labelledby="meal-plan" className={panel}>
        <h2 id="meal-plan" className="flex items-center gap-2 text-xl font-bold text-emerald-950"><CalendarDays className="size-5" aria-hidden="true" /> 2. See your meals</h2>
        <p className="mt-2 text-sm text-slate-700">{preference === 'vegan' ? 'Vegan · Contains wheat and soy' : 'Contains wheat and dairy'} · Not an allergy check</p>
        <div className="mt-3 grid max-w-xl gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-semibold">Day
            <select className={field} value={day} onChange={e=>setDay(Number(e.target.value))}>{weekdays.map((label,i)=><option key={label} value={i}>{label}</option>)}</select>
          </label>
          <label className="grid gap-1 text-sm font-semibold">Fruit option
            <select className={field} value={fruit} onChange={e=>{setFruit(e.target.value as FruitChoice); setCopied('');}}>
              <option value="standard">Bananas and guavas</option><option value="banana">Swap guavas for bananas</option>
            </select>
          </label>
        </div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {plan[day].map((item,i)=><li key={mealNames[i]} className="min-w-0 rounded-xl bg-emerald-50 p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">{mealNames[i]}</p>
            <h3 className="mt-1 font-bold text-emerald-950">{item.title}</h3>
            <p className="mt-1 text-sm text-slate-700">{Object.keys(item.ingredients).map(key=>foods[key as FoodKey].name).join(' · ')}</p>
          </li>)}
        </ul>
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
        <h2 id="basket-prices" className="flex items-center gap-2 text-xl font-bold text-emerald-950"><ShoppingBasket className="size-5" aria-hidden="true" /> 3. Price the grocery basket</h2>
        <p className="mt-2 max-w-3xl text-sm text-slate-700">Use manually entered store quotes, not live prices. Raw amounts exclude oil and seasonings.</p>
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
        <h2 id="shop-buy" className="flex items-center gap-2 text-xl font-bold text-emerald-950"><ClipboardList className="size-5" aria-hidden="true" /> 4. Take the list shopping</h2>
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
