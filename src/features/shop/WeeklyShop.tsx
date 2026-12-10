import { useMemo, useState } from 'react';
import { ArrowUpRight, CalendarDays, ClipboardList, ShoppingBasket } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { basketTotal, checkedNumber, foods, mealNames, packCost, planWeek, weekdays, weeklyBasket, type FoodKey, type MealPreference, type Quote, type Quotes } from './weeklyShopModel';

const money = new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:2 });
const field = 'min-h-11 w-full min-w-0 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-800';
const panel = 'rounded-3xl border border-emerald-100 bg-white p-4 sm:p-6';
const qty = (value: number, key: FoodKey) => foods[key].unit === 'pcs' ? `${value} pcs` :
  value >= 1000 ? `${Number((value/1000).toFixed(3))} kg` : `${value} g`;

export function WeeklyShop() {
  const [people, setPeople] = useState(1);
  const [preference, setPreference] = useState<MealPreference>('veg');
  const [budget, setBudget] = useState('');
  const [day, setDay] = useState(() => (new Date().getDay() + 6) % 7);
  const [store, setStore] = useState<0 | 1>(0);
  const [storeNames, setStoreNames] = useState(['Store A', 'Store B']);
  const [quotes, setQuotes] = useState<[Quotes, Quotes]>([{}, {}]);
  const [fees, setFees] = useState(['', '']);
  const [pantry, setPantry] = useState<FoodKey[]>([]);
  const [copied, setCopied] = useState('');
  const plan = useMemo(() => planWeek(preference), [preference]);
  const basket = useMemo(() => weeklyBasket(plan, people), [plan, people]);
  const shopping = basket.filter(({ key }) => !pantry.includes(key));
  const totals = [basketTotal(shopping, quotes[0], fees[0]), basketTotal(shopping, quotes[1], fees[1])];
  const cap = checkedNumber(budget);
  const savings = totals[0].total !== null && totals[1].total !== null ? Math.round((totals[0].total - totals[1].total)*100)/100 : null;
  const fruitAndVeg = basket.filter(({ key }) => ['Fruit','Vegetables'].includes(foods[key].group)).length;
  const names = storeNames.map((name, i) => name.trim() || (i === 0 ? 'Store A' : 'Store B'));
  const list = shopping.map(({key, amount})=> `${foods[key].name} — ${qty(amount, key)}`).join('\n');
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
  return <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white">
    <Helmet><title>Weekly shop | NutriGuardAI</title></Helmet>
    <div className="mx-auto grid max-w-6xl gap-5 px-4 pb-14 pt-8 sm:px-6 sm:pt-12">
      <header className="rounded-[2rem] bg-emerald-950 p-5 text-white sm:p-8">
        <p className="text-xs font-extrabold uppercase tracking-[.18em] text-emerald-200">NutriGuardAI · Weekly shop</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-5xl">What should I cook today?</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-emerald-50">Pick a household size and meal preference, use what you have, then compare the cost of buying the rest.</p>
      </header>
      <section aria-labelledby="shop-setting" className={panel}>
        <h2 id="shop-setting" className="text-xl font-bold text-emerald-950">1. Set up your week</h2>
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
        {budget.trim() && cap === null && <p className="mt-2 text-sm text-rose-900">Enter an amount from ₹0 to ₹100,000, with up to two decimal places.</p>}
      </section>
      <section aria-labelledby="meal-plan" className={panel}>
        <h2 id="meal-plan" className="flex items-center gap-2 text-xl font-bold text-emerald-950"><CalendarDays className="size-5" aria-hidden="true" /> 2. See your meal ideas</h2>
        <p className="mt-2 text-sm text-slate-700">Four ideas per day, with ingredients reused across meals. {preference === 'vegan' ? 'This template uses wheat and soy. Check packaged ingredients and skip dairy-based toppings.' : 'This template includes wheat and dairy.'} It does not screen for allergies or medical conditions.</p>
        <label className="mt-3 grid max-w-56 gap-1 text-sm font-semibold">Day
          <select className={field} value={day} onChange={e=>setDay(Number(e.target.value))}>{weekdays.map((label,i)=><option key={label} value={i}>{label}</option>)}</select>
        </label>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {plan[day].map((item,i)=><li key={mealNames[i]} className="min-w-0 rounded-xl bg-emerald-50 p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">{mealNames[i]}</p>
            <h3 className="mt-1 font-bold text-emerald-950">{item.title}</h3>
            <p className="mt-1 text-sm text-slate-700">{Object.keys(item.ingredients).map(key=>foods[key as FoodKey].name).join(' · ')}</p>
          </li>)}
        </ul>
        <p className="mt-4 text-sm text-slate-700"><strong>{fruitAndVeg} different fruits and vegetables</strong> in this week’s template. That is a variety count, not a health score or a nutritional adequacy claim. <a href="https://www.nin.res.in/dietaryguidelines/pdfjs/locale/DGI24thJune2024fin.pdf#page=18" target="_blank" rel="noreferrer" className="font-semibold text-emerald-900 underline">ICMR–NIN guidance on variety</a>.</p>
      </section>
      <section aria-labelledby="basket-prices" className={panel}>
        <h2 id="basket-prices" className="flex items-center gap-2 text-xl font-bold text-emerald-950"><ShoppingBasket className="size-5" aria-hidden="true" /> 3. Price the grocery basket</h2>
        <p className="mt-2 max-w-3xl text-sm text-slate-700">Quantities are estimates before cooking. Everyday seasonings and cooking oil are not included. Tick items you already have enough of. Copy pack sizes and prices for the same products from two local carts; include all fees. This tool does not fetch prices.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {totals.map((result,i)=><article key={i} className={`rounded-2xl border p-3 ${result.total !== null && cap !== null && result.total > cap ? 'border-rose-200 bg-rose-50' : 'border-emerald-100 bg-emerald-50'}`}>
            <h3 className="break-words font-bold text-emerald-950">{names[i]}</h3>
            <p className="mt-1 text-sm text-slate-800">{result.total === null ? `${result.priced}/${shopping.length} items priced · ${money.format(result.subtotal)} subtotal before fees` : `Estimated basket: ${money.format(result.total)} including entered fees`}</p>
            {result.total !== null && cap !== null && <p className="mt-1 text-sm font-semibold">{result.total > cap ? `${money.format(result.total-cap)} over budget` : `${money.format(cap-result.total)} left in budget`}</p>}
          </article>)}
        </div>
        <p className="mt-3 text-sm font-semibold text-slate-700" aria-live="polite">{savings === null ? 'Enter every needed pack and the fees for both stores to compare totals.' : savings === 0 ? 'The two entered estimates are equal.' : `${names[savings > 0 ? 1 : 0]} is ${money.format(Math.abs(savings))} lower based on the values entered.`}</p>
        <div className="mt-5 grid grid-cols-2 gap-2" aria-label="Store to edit">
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
          {basket.map(({key,amount})=>{
            const owned = pantry.includes(key);
            const quote = quotes[store][key];
            const cost = packCost(amount, quote, foods[key].unit);
            return <li key={key} className="min-w-0 rounded-xl border border-emerald-100 bg-white p-3">
              <div className="flex flex-wrap items-center justify-between gap-x-3">
                <h3 className="font-bold text-emerald-950">{foods[key].name} <span className="text-sm font-medium text-slate-700">· {qty(amount,key)}</span></h3>
                <label className="flex min-h-9 items-center gap-1.5 text-sm text-slate-700"><input aria-label={`Already have enough ${foods[key].name}`} type="checkbox" checked={owned}
                  onChange={e=>setPantry(previous=>e.target.checked?[...previous,key]:previous.filter(item=>item!==key))} /> Have enough</label>
              </div>
              {!owned && <><div className="mt-1 grid grid-cols-2 gap-2">
                <label className="grid gap-1 text-xs font-semibold">Pack size ({foods[key].unit})
                  <input aria-label={`${foods[key].name} pack size`} className={field} inputMode="decimal" value={quote?.qty ?? ''} onChange={e=>editQuote(key,'qty',e.target.value)} />
                </label>
                <label className="grid gap-1 text-xs font-semibold">Pack price (₹)
                  <input aria-label={`${foods[key].name} pack price`} className={field} inputMode="decimal" value={quote?.price ?? ''} onChange={e=>editQuote(key,'price',e.target.value)} />
                </label>
              </div><p className="mt-2 text-xs text-slate-700">{cost ? `${cost.packs} pack${cost.packs===1?'':'s'} · ${money.format(cost.cost)}` : 'Size and price needed'}</p></>}
            </li>;
          })}
        </ul>
      </section>
      <section aria-labelledby="shop-buy" className={panel}>
        <h2 id="shop-buy" className="flex items-center gap-2 text-xl font-bold text-emerald-950"><ClipboardList className="size-5" aria-hidden="true" /> 4. Take the list shopping</h2>
        <p className="mt-2 text-sm text-slate-700">Nothing is sent to a retailer automatically. Check the live cart total, stock and checkout terms before ordering.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={!list} onClick={copyList} className="min-h-11 rounded-xl bg-emerald-900 px-4 font-semibold text-white disabled:bg-slate-200 disabled:text-slate-700">Copy shopping list</button>
          <a href="https://www.swiggy.com/instamart" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-emerald-900 px-4 font-semibold text-emerald-950">Open Instamart <ArrowUpRight className="size-4" aria-hidden="true" /></a>
        </div>
        <p className="mt-2 text-sm text-emerald-900" role="status">{copied}</p>
        <details className="mt-3"><summary className="cursor-pointer font-semibold text-emerald-900">View shopping list as text</summary><pre className="mt-2 whitespace-pre-wrap rounded-xl bg-emerald-50 p-3 text-sm">{list || 'No items to buy.'}</pre></details>
        <p className="mt-4 text-xs text-slate-700">No account needed. This plan and your prices reset when you leave or reload.</p>
      </section>
    </div>
  </div>;
}
