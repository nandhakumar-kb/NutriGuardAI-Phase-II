import { projectTitle } from '@/project';
import {Weekly} from './Weekly'
import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CalendarDays, ChefHat, ClipboardList, CookingPot, Lock, Sprout, Users } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { HostelNeedCard } from '../farm/HostelNeedCard';
import type { ReturnedOffer } from '../farm/farmModel';
import { buildBatches, cleanNumber, days, estimateDemand, hasReviewEntries, ingredientIds, lunchDateStatus, newScenario, purchaseRow, reviewMetrics, saveLunchForecast, serviceReviewCSV, startNewLunch, type IngredientId, type LunchRecord, type Scenario, type Stock } from './hostelModel';

const steps = [
  {id:'demand',title:'Meal demand',icon:Users},
  {id:'menu',title:'Menu & portions',icon:CalendarDays},
  {id:'purchase',title:'Farmer supply',icon:Sprout},
  {id:'kitchen',title:'Kitchen batches',icon:CookingPot},
  {id:'review',title:'Waste & results',icon:ClipboardList},
] as const;
const money = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2});
const numbers = new Intl.NumberFormat('en-IN',{maximumFractionDigits:2});
const fmt = (n: number | null, unit = '') => n === null ? 'Not entered' : numbers.format(n) + unit;
const field = 'mt-1.5 block w-full min-w-0 rounded-lg border border-emerald-200 bg-white px-2.5 py-2.5 text-sm text-slate-950 focus-visible:outline-2 focus-visible:outline-emerald-700';
const quiet = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-bold text-emerald-950 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-700';
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-700';
const card = 'min-w-0 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6';
const hint = 'text-sm leading-relaxed text-slate-600';
const small = 'text-xs font-bold uppercase tracking-wider text-emerald-800';
const key = 'nutriguard.hostel.v2';
type Mode = 'sample'|'draft';
type Workspace = {day:number; plans:Scenario[]};
type Drafts = { mode:Mode; sample:Workspace; draft:Workspace };
const workspace = (sample:boolean):Workspace => ({day:1,plans:days.map((_,index)=>newScenario(sample,index))});
function initial(): Drafts {
  const fallback:Drafts = {mode:'sample',sample:workspace(true),draft:workspace(false)};
  try {
    const existing = JSON.parse(localStorage.getItem(key) ?? 'null') as Drafts | null;
    if (existing && (existing.mode === 'sample' || existing.mode === 'draft') &&
        [existing.sample,existing.draft].every(w=>days[w?.day] && w.plans?.length===days.length && w.plans.every(s=>s?.stock && s?.review && days[s.day] && s.previous?.length===3))) return existing;
  } catch { /* private browsing or cleared storage */ }
  return fallback;
}
function NumberInput({ label, value, onChange, max = 10000, integer = false }: {
  label:string; value:number|null; onChange:(value:number|null)=>void; max?:number; integer?:boolean;
}) {
  return <label className="min-w-0 text-sm font-semibold text-slate-800">{label}
    <input type="number" min={0} max={max} step={integer?'1':'any'} inputMode={integer?'numeric':'decimal'}
      className={field} placeholder="—" value={value ?? ''} onChange={e=>onChange(cleanNumber(e.currentTarget.value,max,integer))} />
  </label>;
}
function Metric({ label, value, note, issue = false }: { label:string; value:string; note?:string; issue?:boolean }) {
  return <div className={'min-w-0 rounded-xl border px-3 py-3 '+(issue?'border-rose-200 bg-rose-50':'border-emerald-100 bg-emerald-50/70')}>
    <p className="text-xs font-bold text-slate-700">{label}</p><p className={'mt-1 break-words text-lg font-black leading-tight '+(issue?'text-rose-900':'text-emerald-950')}>{value}</p>
    {note && <p className="mt-1 text-xs leading-snug text-slate-600">{note}</p>}
  </div>;
}
function Notice({ children }: { children:ReactNode }) {
  return <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm leading-relaxed text-rose-950">{children}</div>;
}
function Section({ title, intro, children }: {title:string; intro?:string; children:ReactNode}) {
  return <section className={card}>
    <h2 className="text-xl font-black tracking-tight text-emerald-950 sm:text-2xl">{title}</h2>
    {intro && <p className={'mt-1 '+hint}>{intro}</p>}
    <div className="mt-4 space-y-4">{children}</div>
  </section>;
}
function CardGrid({ children }: { children: ReactNode }) { return <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">{children}</div>; }

const dateText = (date:string) => new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'));

function SaveBeforeLunch({planning, ready, save, archive, download}: {
  planning:Scenario; ready:boolean; save:(date:string)=>void; archive:()=>void; download:(record:LunchRecord)=>void;
}) {
  const [date,setDate] = useState('');
  const snapshot = planning.snapshot;
  const hasActuals = hasReviewEntries(planning.review);
  const issue = date ? lunchDateStatus(date,planning) : null;
  const blocked = !planning.sample && hasActuals;
  const previous = planning.previousLunches??[];
  return <section className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4" aria-labelledby="save-before-lunch">
    <div>
      <h3 id="save-before-lunch" className="flex items-center gap-2 text-base font-black text-emerald-950"><Lock size={17} aria-hidden="true"/> Save before lunch</h3>
      <p className="mt-1 text-xs text-slate-700">Use the saved forecast to compare with actual turnout.</p>
    </div>
    {snapshot ? <div role="status" className="grid gap-2 sm:grid-cols-3">
      <Metric label="Saved lunch date" value={dateText(snapshot.date)}/>
      <Metric label="Saved forecast" value={fmt(snapshot.diners,' diners')}/>
      <Metric label="Saved plan" value={fmt(snapshot.servings,' servings')}/>
    </div> : <div className="space-y-2">
      {blocked ? <p className="text-sm font-semibold text-rose-950">Actual results already entered. Save a forecast for the next lunch.</p> : <>
        <div className="flex flex-wrap items-end gap-2">
          <label className="w-full max-w-55 text-sm font-semibold text-slate-800">Lunch date<input type="date" className={field} value={date} onChange={e=>setDate(e.currentTarget.value)} aria-describedby="lunch-date-help" aria-invalid={Boolean(issue)}/></label>
          <button type="button" className={primary} disabled={!date||Boolean(issue)||!ready} onClick={()=>save(date)}>Save forecast</button>
        </div>
        <p id="lunch-date-help" aria-live="polite" className="text-xs text-slate-700">{issue??(!ready?'Enter meal demand above first.':'Save before serving. This stays in your browser.')}</p>
      </>}
    </div>}
    {(snapshot||hasActuals) && <details className="rounded-lg border border-emerald-200 bg-white p-3">
      <summary className="cursor-pointer text-sm font-bold text-emerald-950">Start another lunch</summary>
      <p className="my-2 text-xs text-slate-700">Keep this review in Past lunches and clear actual counts for a new date.</p>
      <button type="button" className={quiet} onClick={()=>{archive();setDate('');}}>Archive and start new lunch</button>
    </details>}
    {previous.length>0&&<details className="rounded-lg border border-emerald-200 bg-white p-3">
      <summary className="cursor-pointer text-sm font-bold text-emerald-950">Past lunches ({previous.length})</summary>
      <ul className="mt-2 divide-y divide-emerald-100">{previous.map((record,i)=><li key={record.snapshot?.date??('older-'+i)} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
        <span>{record.snapshot?dateText(record.snapshot.date):'Older record, no saved forecast'}</span>
        <button type="button" className={quiet} onClick={()=>download(record)} aria-label={'Download past lunch '+(record.snapshot?.date??('record '+(i+1)))+' CSV'}>Download CSV</button>
      </li>)}</ul>
    </details>}
  </section>;
}

export function Hostel() {
  const step=useSearchParams()[0].get('step');
  const {state:navState} = useLocation();
  const offer = (navState as {offer?:ReturnedOffer}|null)?.offer;
  const active = steps.findIndex(s=>s.id===(step??'demand'));
  const [drafts,setDrafts] = useState(initial);
  const [cannotSave,setCannotSave] = useState(false);
  useEffect(() => {
    try { localStorage.setItem(key,JSON.stringify(drafts)); }
    catch { setCannotSave(true); }
  },[drafts]);
  if (step === "week") return <Weekly />;
  if (active < 0) return <Navigate to="/workspace?tool=lunch" replace/>;
  const current = drafts[drafts.mode];
  const planning = current.plans[current.day];
  const day = days[planning.day];
  const {median,forecast,planned,remaining,overflow,ready} = estimateDemand(planning);
  const batches = buildBatches(planned,planning.maxBatch);
  const nutritionGroups = ['Grain / staple','Pulse / protein source','Vegetable','Fruit'];
  const names:Record<IngredientId,string> = {rice:'Rice',dal:'Lentils / dal',vegetable:day.vegetable,fruit:day.fruit};
  const rows = ingredientIds.map(id=>({id, name:names[id], ...planning.stock[id], result:purchaseRow(planned,planning.stock[id])}));
  const issues = rows.filter(x=>!x.result || x.result.shortage>0);
  const wholeCost = rows.every(x=>x.result?.cost != null) ? rows.reduce((sum,x)=>sum+(x.result?.cost ?? 0),0) : null;
  const results = reviewMetrics(planning.review,planning.snapshot?.diners??null);
  function updateCurrent(update: (s:Scenario)=>Scenario) {
    setDrafts(p=>({...p,[p.mode]:{...p[p.mode],plans:p[p.mode].plans.map((s,i)=>i===p[p.mode].day?update(s):s)}}));
  }
  function set(patch: Partial<Scenario>) {
    if (patch.capacity!==undefined || patch.confirmed!==undefined || patch.previous!==undefined || patch.buffer!==undefined) patch.deliveryApproved=false;
    updateCurrent(s=>({...s,...patch}));
  }
  function stock(id: IngredientId, patch: Partial<Stock>, newPortion = false) {
    set({deliveryApproved:false,reviewed:newPortion?false:planning.reviewed,stock:{...planning.stock,[id]:{...planning.stock[id],...patch}}});
  }
  function chooseDay(day:number) {
    setDrafts(p=>({...p,[p.mode]:{...p[p.mode],day}}));
  }
  function saveCSV(record:LunchRecord = {snapshot:planning.snapshot??null,review:planning.review}) {
    const data=serviceReviewCSV(record,planning.day,planning.sample);
    const url=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;
    a.download=record.snapshot?'nutriguard-hostel-'+record.snapshot.date+'.csv':'nutriguard-hostel-service-review.csv';
    a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <div className="bg-linear-to-b from-emerald-50/80 via-white to-rose-50/50">
    <Helmet><title>{(steps[active].title) + ' | ' + projectTitle}</title><meta name="description" content="Plan meals from hostel demand to ingredient orders, cooking batches and service results."/></Helmet>
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-5 sm:px-6 sm:pt-8 lg:px-8">
      <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-emerald-900 underline-offset-4 hover:underline focus-visible:outline-2"><ArrowLeft size={16} aria-hidden="true"/> NutriGuard home</Link>
      <header className="mt-2 grid overflow-hidden rounded-3xl border border-emerald-200 bg-linear-to-br from-emerald-950 via-emerald-900 to-[#293e37] text-white shadow-sm lg:grid-cols-[1.6fr_1fr]">
        <div className="p-5 sm:p-8">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[0.72rem] font-bold tracking-wide"><ChefHat size={15} aria-hidden="true"/> NUTRIGUARD CAMPUS</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">Hostel mess planner</h1>
          <Link className="mt-3 inline-block rounded-xl bg-white px-4 py-3 font-bold text-emerald-950" to="/workspace?tool=lunch&step=week">Compare weekly lunches →</Link>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-emerald-50 sm:text-base">Plan a lunch service, from student demand and local supply to the last plate.</p>
          <div className="mt-4 flex flex-wrap gap-2" aria-label="Choose a workspace">
            <button className={drafts.mode==='sample'?primary:quiet} type="button" aria-pressed={drafts.mode==='sample'} onClick={()=>setDrafts(p=>({...p,mode:'sample'}))}>Sample hostel</button>
            <button className={drafts.mode==='draft'?primary:quiet} type="button" aria-pressed={drafts.mode==='draft'} onClick={()=>setDrafts(p=>({...p,mode:'draft'}))}>My local draft</button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-emerald-50" aria-live="polite">{cannotSave?'Browser storage is unavailable. Changes will reset on refresh.':planning.sample?'Fictional hostel, prices and outcomes. Edits stay in this browser.':'Saved in this browser only. Don’t enter student names or IDs.'} No orders or messages are sent.</p>
        </div>
        <div className="hidden min-h-full lg:block"><img alt="" className="h-full max-h-[345px] w-full object-cover" src="/phase-ii/meal.jpg" /></div>
      </header>

      <nav aria-label="Hostel workflow" className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {steps.map(({id,title,icon:Icon},index)=><Link key={id} to={'/workspace?tool=lunch&step='+id} aria-current={active===index?'step':undefined}
          className={'flex min-h-12 min-w-0 items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-bold focus-visible:outline-2 focus-visible:outline-emerald-700 sm:text-sm '+(active===index?'border-emerald-800 bg-emerald-800 text-white':'border-emerald-200 bg-white text-emerald-950 hover:bg-emerald-50')}>
          <Icon className="shrink-0" size={16} aria-hidden="true"/>{index+1}. {title}
        </Link>)}
      </nav>

      <div className="mt-5 space-y-4">
        <p className={small}>Step {active+1} of {steps.length} · {day.name} lunch</p>
        {active===0 && <Section title="How many students will eat lunch?" intro="Use counts for the same meal on similar days. Exclude holidays or events unless they match this service.">
          <CardGrid>
            <NumberInput label="Safe daily service capacity" value={planning.capacity||null} onChange={n=>set({capacity:n??0})} integer />
            <NumberInput label="Confirmed diners (aggregate)" value={planning.confirmed||null} onChange={n=>set({confirmed:n??0})} integer />
            <NumberInput label="Contingency buffer (%)" value={planning.buffer} onChange={n=>set({buffer:n??0})} max={50} integer />
          </CardGrid>
          <details className="rounded-xl border border-emerald-100 p-3" open>
            <summary className="cursor-pointer text-sm font-bold text-emerald-950">Comparable meal counts</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">{planning.previous.map((n,i)=><NumberInput key={i} label={'Comparable count '+(i+1)} value={n} onChange={v=>set({previous:planning.previous.map((x,j)=>j===i?v:x)})} integer />)}</div>
          </details>
          {!ready && <Notice>Enter service capacity and either confirmations or a comparable count to start.</Notice>}
          {ready && <>
            {overflow>0 && <Notice>Plan is {fmt(overflow)} servings above service capacity. Revise the booking plan or confirm approved extra capacity before cooking.</Notice>}
            <CardGrid>
              <Metric label="Typical attendance (median)" value={median===null?'No history':fmt(median)} />
              <Metric label="Expected diners" value={fmt(forecast)} note="Higher of confirmations and the median" />
              <Metric label="Contingency servings" value={fmt(remaining)} note="Included in the plan; not all cooked up front" />
              <Metric label="Planned servings" value={fmt(planned)} issue={overflow>0} />
            </CardGrid>
          </>}
          <SaveBeforeLunch key={drafts.mode+'-'+planning.day} planning={planning} ready={ready}
            save={date=>{const now=new Date();updateCurrent(s=>saveLunchForecast(s,date,now));}}
            archive={()=>updateCurrent(startNewLunch)} download={saveCSV}/>
        </Section>}

        {active===1 && <Section title="Choose a menu and check the portions" intro="Sample South Indian rotation. Only the selected day's lunch drives this procurement and batch plan.">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4" aria-label="Sample weekly menu">
            {days.map((item,index)=><button type="button" key={item.name} aria-pressed={planning.day===index}
              onClick={()=>chooseDay(index)}
              disabled={planning.day===index}
              className={'rounded-xl border p-3 text-left focus-visible:outline-2 focus-visible:outline-emerald-700 '+(planning.day===index?'border-emerald-600 bg-emerald-50':'border-emerald-100 bg-white hover:bg-emerald-50/60')}>
              <span className="block text-sm font-black text-emerald-950">{item.name}</span>
              <span className="mt-1 block text-xs leading-relaxed text-slate-700"><b>Breakfast:</b> {item.breakfast}<br/><b>Lunch:</b> {item.lunch}<br/><b>Dinner:</b> {item.dinner}</span>
            </button>)}
          </div>
          <div className="rounded-xl bg-emerald-50 p-3">
            <p className={small}>Selected lunch · {day.name}</p><p className="mt-1 text-lg font-black text-emerald-950">{day.lunch}</p>
            <div className="mt-2 flex flex-wrap gap-2">{nutritionGroups.map((group,i)=><span key={group} className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-emerald-900">{group}: {names[ingredientIds[i]]}</span>)}</div>
          </div>
          <p className={hint}>Each weekday has a separate lunch plan saved in this browser. Stock does not carry over automatically. Enter the stock available for that day's lunch.</p>
          <CardGrid>{rows.map(x=><NumberInput key={x.id} label={x.name+' (raw edible g per serving)'} value={x.grams||null} onChange={n=>stock(x.id,{grams:n??0},true)} max={1000}/>)}</CardGrid>
          <Notice>These are recipe inputs, not dietary targets or proof of adequacy. Have a dietitian and the kitchen verify the full menu, portions, allergens and standard recipes. The order covers four key items only; spices, oil and other ingredients are not costed.</Notice>
          <label className="flex items-start gap-2 text-sm font-semibold text-emerald-950"><input className="mt-1 size-4 accent-emerald-800" type="checkbox" checked={planning.reviewed} onChange={e=>set({reviewed:e.currentTarget.checked})}/> Record menu, recipe portions and allergen review for this local plan</label>
          <a className="text-sm font-semibold text-emerald-900 underline" href="https://www.nin.res.in/dietaryguidelines/pdfjs/locale/DGI24thJune2024fin.pdf" target="_blank" rel="noreferrer">ICMR–NIN Dietary Guidelines for Indians</a>
        </Section>}

        {active===2 && <Section title="Buy only what the kitchen needs" intro="The plan converts edible recipe weight to purchase weight, subtracts usable stock, honours committed supply, then calls on backup stock to cover the balance.">
          {!ready && <Notice>Start with meal demand to calculate quantities.</Notice>}
          <div className="grid gap-3 sm:grid-cols-2">
            <Metric label="Planned lunch servings" value={ready?fmt(planned):'Set meal demand'} />
            <Metric label="Four-item purchase estimate" value={wholeCost===null?'Incomplete':money.format(wholeCost)} note="Includes full commitments and backup used, excluding existing stock and other costs." />
          </div>
          <label className="block max-w-xs text-sm font-semibold text-slate-800">Planned delivery / quote date<input type="date" className={field} value={planning.deliveryDate} onChange={e=>set({deliveryDate:e.currentTarget.value,deliveryApproved:false})}/></label>
          {rows.map(x=><article key={x.id} className="min-w-0 rounded-xl border border-emerald-100 p-3">
            <h3 className="mb-2 text-lg font-black text-emerald-950">{x.name}</h3>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
              <NumberInput label={x.name+' edible yield (%)'} value={x.yieldPct||null} onChange={n=>stock(x.id,{yieldPct:n??0})} max={100}/>
              <NumberInput label={x.name+' usable pantry (kg)'} value={x.pantry} onChange={n=>stock(x.id,{pantry:n??0})}/>
              <NumberInput label={x.name+' committed supplier (kg)'} value={x.committed} onChange={n=>stock(x.id,{committed:n??0})}/>
              <NumberInput label={x.name+' backup offer (kg)'} value={x.backup} onChange={n=>stock(x.id,{backup:n??0})}/>
              <NumberInput label={x.name+' supplier rate (₹/kg)'} value={x.basePrice} onChange={n=>stock(x.id,{basePrice:n})}/>
              <NumberInput label={x.name+' backup rate (₹/kg)'} value={x.backupPrice} onChange={n=>stock(x.id,{backupPrice:n})}/>
            </div>
            {x.result ? <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-emerald-950">
              <span>Gross need <b>{fmt(x.result.required,' kg')}</b></span>
              <span>Need after pantry <b>{fmt(x.result.target,' kg')}</b></span>
              <span>Backup to use <b>{fmt(x.result.backupUsed,' kg')}</b></span>
              <span className={x.result.shortage>0?'font-semibold text-rose-900':''}>Short <b>{fmt(x.result.shortage,' kg')}</b></span>
              {x.result.surplus>0&&<span>Committed surplus <b>{fmt(x.result.surplus,' kg')}</b>; not cancelled</span>}
            </div>:<p className={'mt-3 '+hint}>Needs valid servings, recipe grams and edible yield.</p>}
          </article>)}
          <label className="flex items-start gap-2 text-sm font-semibold text-emerald-950"><input className="mt-1 size-4 accent-emerald-800" type="checkbox" checked={planning.deliveryApproved} disabled={!planning.deliveryDate||!ready||overflow>0||issues.length>0} onChange={e=>set({deliveryApproved:e.currentTarget.checked})}/> Record that staff confirmed the delivery quantities and date outside this app</label>
          {offer&&<div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm" role="status">
            <p className="font-black text-emerald-950">{offer.sample?'Sample':'Local draft'} farm offer: {offer.commodity} · {fmt(offer.kg,' kg')}</p>
            <p className="mt-1 text-slate-700">Lot / quote date: {offer.date||'not entered'}. Estimated delivery spend: {offer.spend===null?'not calculated':money.format(offer.spend)}.</p>
            <p className="mt-1 text-slate-700">For review only. Check the crop, delivery date, quantity and grade before buying. This offer didn’t change your stock or confirmed orders.</p>
          </div>}
          <HostelNeedCard servings={ready?planned:0} day={day.name} date={planning.deliveryDate} sample={planning.sample}/>
          <p className={hint}>The hostel enters confirmed quantities or backup offers manually. No live stock, procurement approval, automatic order or supplier cancellation.</p>
        </Section>}

        {active===3 && <Section title="Plan what to cook in waves" intro="The total includes contingency. Release later batches only after the kitchen checks turnout and confirms capacity and preparation time.">
          <div className="max-w-xs"><NumberInput label="Largest manageable batch (servings)" value={planning.maxBatch||null} onChange={n=>set({maxBatch:n??0})} integer/></div>
          <CardGrid>
            <Metric label="Expected diners" value={ready?fmt(forecast):'Set meal demand'} />
            <Metric label="Total planned" value={ready?fmt(planned):'Set meal demand'} issue={overflow>0} />
            <Metric label="First wave" value={batches.count?fmt(batches.first,' servings'):'Set batch limit'} />
            <Metric label="Maximum batches" value={batches.count?fmt(batches.count):'Not calculated'} note={batches.count>0?'Final batch: '+fmt(batches.last,' servings if needed'):undefined}/>
          </CardGrid>
          {ready&&batches.count>0 && <div className="rounded-xl border border-emerald-100 p-3 text-sm text-emerald-950">
            <b>First wave ingredients:</b> {rows.map(x=>x.result?x.name+' '+fmt(purchaseRow(batches.first,x)?.required??null,' kg'):x.name+' (unconfirmed)').join(' · ')} gross recipe weight.
          </div>}
          {(!planning.reviewed || issues.length>0 || overflow>0 || !planning.deliveryApproved || !batches.count) && <Notice><b>Still a draft.</b> {[
            !planning.reviewed?'Review recipe and allergens.':'', issues.length>0?'Resolve missing or short ingredient quantities.':'',
            overflow>0?'Resolve service capacity.':'', !planning.deliveryApproved?'Confirm the dated delivery with staff.':'', !batches.count?'Set a batch limit.':'',
          ].filter(Boolean).join(' ')}</Notice>}
          {planning.reviewed && !issues.length && !overflow && planning.deliveryApproved && batches.count>0 && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-950">Planning checks recorded. Kitchen staff still decide whether ingredients and batches are safe to use.</p>}
          <p className={hint}>At receiving, staff check condition, quantity and applicable handling records. Before each wave, follow the hostel’s established food-safety, allergen and holding procedures. This planner does not verify compliance or tell staff that a batch is safe.</p>
          <a className="text-sm font-semibold text-emerald-900 underline" href="https://westregion.fssai.gov.in/Eat-Right-Campus.php" target="_blank" rel="noreferrer">FSSAI Eat Right Campus</a>
        </Section>}

        {active===4 && <Section title="Review the meal, not just the forecast" intro={planning.sample?'Sample service results are filled in so you can see the whole workflow. They are not trial evidence.':'Record actual counts, edible discards, ingredient spend and optional taste feedback.'}>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-950">
            {planning.snapshot ? <><b>{dateText(planning.snapshot.date)}</b><span>Saved forecast: {fmt(planning.snapshot.diners,' diners')}</span></> : <><b>No saved forecast</b><Link to="/workspace?tool=lunch&step=demand" className="min-h-11 content-center font-semibold underline">Go to Save before lunch</Link></>}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <NumberInput label="Meals actually served" value={planning.review.served} onChange={n=>set({review:{...planning.review,served:n}})} integer/>
            <NumberInput label="Diners unable to get a meal" value={planning.review.short} onChange={n=>set({review:{...planning.review,short:n}})} integer/>
            <NumberInput label="Edible prep waste (kg)" value={planning.review.prep} onChange={n=>set({review:{...planning.review,prep:n}})}/>
            <NumberInput label="Unserved cooked food discarded (kg)" value={planning.review.unserved} onChange={n=>set({review:{...planning.review,unserved:n}})}/>
            <NumberInput label="Edible plate waste (kg)" value={planning.review.plate} onChange={n=>set({review:{...planning.review,plate:n}})}/>
            <NumberInput label="Actual ingredient spend for lunch (₹)" value={planning.review.invoice} onChange={n=>set({review:{...planning.review,invoice:n}})} max={10000000}/>
            <NumberInput label="Ingredients rejected at receiving (kg)" value={planning.review.rejected} onChange={n=>set({review:{...planning.review,rejected:n}})}/>
            <NumberInput label="Planned food components actually available (0–4)" value={planning.review.components} onChange={n=>set({review:{...planning.review,components:n}})} integer max={4}/>
            <label className="text-sm font-semibold text-slate-800">Taste feedback (optional)<select className={field} value={planning.review.taste??''} onChange={e=>set({review:{...planning.review,taste:cleanNumber(e.currentTarget.value,5,true)}})}>
              <option value="">Not recorded</option>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n} / 5</option>)}
            </select></label>
          </div>
          <CardGrid>
            <Metric label="Observed meal demand" value={fmt(results.actualDemand)} note="Served + diners turned away"/>
            <Metric label="Forecast error" value={planning.snapshot?fmt(results.absoluteError,' diners'):'Not available'} note={planning.snapshot?'Against the saved forecast':'No forecast was saved'}/>
            <Metric label="Edible waste / 100 meals" value={fmt(results.wastePer100,' kg')} note={results.waste!==null?fmt(results.waste,' kg')+' edible waste in total':'Enter all three waste weights'}/>
            <Metric label="Ingredient cost / meal" value={results.costPerMeal===null?'Not calculated':money.format(results.costPerMeal)} />
          </CardGrid>
          {planning.review.short !== null && planning.review.short>0 && <Notice>Some diners did not get a meal. Treat shortages as a service problem even if measured waste was low.</Notice>}
          {planning.review.components!==null && planning.review.components<4 && <Notice>Not all planned food components were available. Review missing items alongside waste and shortages.</Notice>}
          {planning.review.rejected!==null && planning.review.rejected>0 && <Notice>Some delivered ingredients were rejected. Record the reason in the kitchen's receiving log; do not count rejected stock as kitchen waste.</Notice>}
          <p className={hint}>Weigh edible discards only. Record peels and bones separately; food still in safe inventory is not waste. Taste feedback is a satisfaction signal, not a nutrition result.</p>
          <button type="button" className={quiet} onClick={()=>saveCSV()}>Download service review CSV</button>
        </Section>}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        {active>0?<Link to={'/workspace?tool=lunch&step='+steps[active-1].id} className={quiet}><ArrowLeft size={16} aria-hidden="true"/> Back</Link>:<span/>}
        {active<steps.length-1?<Link to={'/workspace?tool=lunch&step='+steps[active+1].id} className={primary}>Next: {steps[active+1].title} <ArrowRight size={16} aria-hidden="true"/></Link>:<Link to="/workspace?tool=lunch" className={primary}>Back to meal demand</Link>}
      </div>
    </div>
  </div>;
}
