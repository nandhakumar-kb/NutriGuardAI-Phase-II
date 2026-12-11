import {useEffect,useState,type ReactNode} from 'react';
import {Link, Navigate, useLocation, useParams} from 'react-router-dom';
import {ArrowLeft,ArrowRight,Boxes,ClipboardCheck,Sprout,Truck} from 'lucide-react';
import {Helmet} from 'react-helmet-async';
import {allocate,blankFarm,handoffKey,receiptStats,sampleFarm,toNumber,type Commodity,type FarmDraft,type HostelNeed,type Offer,type Receipt,type ReturnedOffer} from './farmModel';

const stages=[{key:'lot',title:'Farm lot',icon:Sprout},{key:'route',title:'Match buyers',icon:Truck},{key:'receive',title:'Record delivery',icon:ClipboardCheck}] as const;
const field='mt-1.5 block min-h-11 w-full min-w-0 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm text-slate-950 focus-visible:outline-2 focus-visible:outline-emerald-700';
const card='min-w-0 rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6';
const primary='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700';
const secondary='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-bold text-emerald-950 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-800';
const num=new Intl.NumberFormat('en-IN',{maximumFractionDigits:2});
const rupee=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2});
const kg=(x:number|null)=>x===null?'Not calculated':num.format(x)+' kg';
const rs=(x:number|null)=>x===null?'Not calculated':rupee.format(x);
const key='nutriguard.farm.v1';
const slots=['sample','draft'] as const;
const crops=['Tomato','Small onion'] as const;
type Mode=typeof slots[number];
type Work={mode:Mode; crop:Commodity; sample:Record<Commodity,FarmDraft>; draft:Record<Commodity,FarmDraft>};
function initial():Work{
  const empty:Work={mode:'sample',crop:'Tomato',sample:{Tomato:sampleFarm(),'Small onion':sampleFarm('Small onion')},draft:{Tomato:blankFarm(),'Small onion':blankFarm('Small onion')}};
  try { const parsed=JSON.parse(localStorage.getItem(key)??'null') as Work|null; if(parsed&&slots.includes(parsed.mode)&&crops.includes(parsed.crop)&&slots.every(s=>crops.every(c=>parsed[s]?.[c]?.receipts)))return parsed; }catch{/* Storage unavailable */}
  return empty;
}
function isNeed(x:HostelNeed|null|undefined):x is HostelNeed {
  return !!x&&crops.includes(x.commodity)&&Number.isFinite(x.kg)&&x.kg>=0&&Number.isFinite(x.servings)&&x.servings>0&&typeof x.day==='string'&&typeof x.date==='string'&&typeof x.sample==='boolean';
}
function savedNeed(){try { const x=JSON.parse(localStorage.getItem(handoffKey)??'null') as HostelNeed|null;return isNeed(x)?x:null; }catch{return null;}}
function NumberField({label,value,set,max=1000000}:{label:string;value:number|null;set:(x:number|null)=>void;max?:number}){
  // Keep e.g. '12.' editable while exposing only a finite number to the model.
  const [text,change]=useState(value===null?'':String(value));
  useEffect(()=>{if(toNumber(text,max)!==value)change(value===null?'':String(value));},[value,max,text]);
  const invalid=text.trim()!==''&&toNumber(text,max)===null;
  return <label className="min-w-0 text-sm font-semibold text-slate-800">{label}<input type="number" min={0} max={max} step="any" inputMode="decimal" className={field} value={text} onChange={e=>{change(e.currentTarget.value);set(toNumber(e.currentTarget.value,max));}} onBlur={()=>change(value===null?'':String(value))} aria-invalid={invalid||undefined}/>{invalid&&<small className="block text-rose-900">Enter 0–{num.format(max)}.</small>}</label>;
}
function Notice({children}:{children:ReactNode}){return <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-950">{children}</p>;}
function Metric({label,value,note}:{label:string;value:string;note?:string}){return <div className="min-w-0 rounded-2xl border border-emerald-100 bg-emerald-50 p-3"><p className="text-xs font-bold text-slate-700">{label}</p><p className="mt-1 break-words text-xl font-black text-emerald-950">{value}</p>{note&&<p className="mt-1 text-xs text-slate-700">{note}</p>}</div>;}
function Section({title,desc,children}:{title:string;desc?:string;children:ReactNode}){return <section className={card}><h2 className="text-xl font-black text-emerald-950 sm:text-2xl">{title}</h2>{desc&&<p className="mt-1 text-sm text-slate-700">{desc}</p>}<div className="mt-4 space-y-4">{children}</div></section>;}
const group='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3';
function OfferFields({prefix,offer,update}:{prefix:string;offer:Offer;update:(x:Partial<Offer>)=>void}){return <div className={group}>
  <NumberField label={prefix+' quantity (kg)'} value={offer.kg} set={kg=>update({kg})}/>
  <NumberField label={prefix+' price paid to farmer (₹/kg)'} value={offer.price} set={price=>update({price})}/>
  <NumberField label={prefix+' farmer-paid handling (₹/kg)'} value={offer.farmCost} set={farmCost=>update({farmCost})}/>
</div>;}
function ReceiptCard({label,receipt,save}:{label:string;receipt:Receipt;save:(x:Partial<Receipt>)=>void}){
  const result=receiptStats(receipt);
  return <article className="space-y-3 rounded-2xl border border-emerald-100 p-3">
    <h3 className="font-black text-emerald-950">{label} receipt</h3><div className={group}>
      <NumberField label={label+' dispatched (kg)'} value={receipt.sent} set={sent=>save({sent})}/>
      <NumberField label={label+' accepted (kg)'} value={receipt.accepted} set={accepted=>save({accepted})}/>
      <NumberField label={label+' payment received (₹)'} value={receipt.paid} set={paid=>save({paid})}/>
      <NumberField label={label+' total farmer-paid route costs (₹)'} value={receipt.routeCost} set={routeCost=>save({routeCost})}/>
    </div>{result.invalidWeight&&<Notice>Accepted weight cannot exceed dispatched weight.</Notice>}
    <div className={group}>
      <Metric label="Rejected or returned" value={kg(result.rejected)} note="Not counted as waste unless actually discarded."/>
      <Metric label="Farmer cash after route costs" value={rs(result.net)} note="Excludes growing costs; not farm profit."/>
      <Metric label="Net per accepted kg" value={rs(result.netKg)}/>
    </div>
  </article>;
}
export function Farm(){
  const {step}=useParams();
  const active=stages.findIndex(x=>x.key===(step??'lot'));
  const {state}=useLocation();
  const [w,setW]=useState(initial);
  const [warning,setWarning]=useState(false);
  const [previousNeed]=useState(savedNeed);
  const inState=(state as {request?:HostelNeed}|null)?.request;
  const need=isNeed(inState)?inState:previousNeed;
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(w));}catch{setWarning(true);}},[w]);
  if(active<0)return <Navigate to="/farm" replace/>;
  const d=w[w.mode][w.crop], result=allocate(d);
  const set=(p:Partial<FarmDraft>)=>setW(v=>({...v,[v.mode]:{...v[v.mode],[v.crop]:{...v[v.mode][v.crop],...p}}}));
  const setMode=(mode:Mode)=>setW(v=>({...v,mode}));
  const setCrop=(crop:Commodity)=>setW(v=>({...v,crop}));
  function applyRequest(x:HostelNeed){
    const mode=x.sample?'sample':'draft';
    setW(v=>({...v,mode,crop:x.commodity,[mode]:{...v[mode],[x.commodity]:{...v[mode][x.commodity],hostelLimit:x.kg}}}));
  }
  const returnOffer:ReturnedOffer|null=result&&result.hostel.kg>0 ? {commodity:d.commodity,kg:result.hostel.kg,date:d.date,spend:result.hostelDelivered,sample:d.mode==='sample'}:null;
  const servedDate=d.date||'No lot date';
  const receiptWeights=[d.receipts.hostel.sent,d.receipts.processor.sent];
  const totalSent=receiptWeights.reduce<number>((sum,x)=>sum+(x??0),0);
  return <div className="bg-linear-to-b from-rose-50 via-white to-emerald-50 pb-12">
    <Helmet><title>{stages[active].title} | NutriGuard Farm Supply</title><meta name="description" content="Match fresh produce with hostel demand and processor offers."/></Helmet>
    <div className="mx-auto w-full max-w-6xl space-y-5 px-4 pt-5 sm:px-6">
      <header className="relative isolate overflow-hidden rounded-3xl bg-emerald-950 text-white">
        <img src="/phase-ii/vegetables/tomato.webp" alt="" className="absolute inset-y-0 right-0 -z-10 hidden h-full w-[55%] object-cover opacity-85 sm:block" />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-emerald-950 via-emerald-950/95 to-emerald-950/30"/>
        <div className="space-y-3 p-5 sm:p-9">
          <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-200">NutriGuard Phase II · Farm Supply</p>
          <h1 className="max-w-2xl text-3xl font-black tracking-tight sm:text-5xl">Find a buyer before food goes to waste.</h1>
          <p className="max-w-lg text-sm text-emerald-50 sm:text-base">Match a farm lot to the hostel’s confirmed order first, then route accepted surplus to a processor.</p>
          <div className="flex flex-wrap gap-2"><button type="button" onClick={()=>setMode('sample')} aria-pressed={w.mode==='sample'} className={w.mode==='sample'?primary:secondary}>Sample lot</button><button type="button" onClick={()=>setMode('draft')} aria-pressed={w.mode==='draft'} className={w.mode==='draft'?primary:secondary}>My local lot</button></div>
          <p className="text-xs text-emerald-100">{warning?'Browser storage is unavailable. This session won’t persist.':w.mode==='sample'?'Fictional quantities and offers. The reports below are separate evidence.':'Saved in this browser only. Use a market or area name, not personal details.'} No buyer is contacted and no order is sent.</p>
        </div>
      </header>
      <nav aria-label="Farm supply stages" className="grid grid-cols-3 gap-2">
        {stages.map(({key,title,icon:Icon},i)=><Link key={key} to={'/farm/'+key} state={need?{request:need}:undefined} aria-current={i===active?'step':undefined} className={'flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border p-2 text-center text-xs font-bold sm:flex-row sm:text-sm '+(i===active?'border-emerald-800 bg-emerald-800 text-white':'border-emerald-100 bg-white text-emerald-950 hover:bg-emerald-50')}><Icon size={18} aria-hidden="true"/>{title}</Link>)}
      </nav>
      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-emerald-100 bg-white p-3">
        <label className="min-w-36 text-sm font-bold text-emerald-950">Crop<select className={field} value={w.crop} onChange={e=>setCrop(e.currentTarget.value as Commodity)}><option>Tomato</option><option>Small onion</option></select></label>
        <p className="pb-2 text-sm text-slate-700">{d.location||'No collection area'} · {servedDate}</p>
      </div>
      {active===0&&<><Section title="What can actually be sold?" desc="Record one crop lot. Eligible means assessed against agreed buying specifications, not proved safe by the app.">
        <div className={group}>
          <label className="text-sm font-semibold">Collection area or market<input className={field} maxLength={80} value={d.location} onChange={e=>set({location:e.currentTarget.value})}/></label>
          <label className="text-sm font-semibold">Lot / quote date<input className={field} type="date" value={d.date} onChange={e=>set({date:e.currentTarget.value})}/></label>
          <NumberField label="Harvested in this lot (kg)" value={d.harvest} set={harvest=>set({harvest})}/>
          <NumberField label="Eligible for these buyer routes (kg)" value={d.eligible} set={eligible=>set({eligible})}/>
          <NumberField label="Dated fallback market quote (₹/kg)" value={d.marketPrice} set={marketPrice=>set({marketPrice})}/>
          <NumberField label="Farmer-paid fallback costs (₹/kg)" value={d.marketCost} set={marketCost=>set({marketCost})}/>
        </div>
        {d.harvest!==null&&d.eligible!==null&&d.eligible>d.harvest&&<Notice>Eligible weight cannot exceed harvested weight.</Notice>}
        <p className="text-sm text-slate-700">The fallback quote is a price benchmark, not a confirmed buyer. Enter a same-date, same-grade quote at the same buying stage. We never route ineligible food.</p>
      </Section>
      <Section title="Why tomato and onion prices swing" desc="Dated evidence for the case study. These are not live rates or buying offers.">
        <div className={group}>
          <a className={secondary} href="https://www.onmanorama.com/news/kerala/2025/09/04/tomato-farmers-discarding-produce-roadside.html" target="_blank" rel="noreferrer">Udumalaipettai: ₹5–₹10/kg · Sep 2025</a>
          <a className={secondary} href="https://www.newindianexpress.com/states/tamil-nadu/2026/Feb/17/dharmapuri-farmers-see-red-as-seasonal-glut-crushes-tomato-prices" target="_blank" rel="noreferrer">Dharmapuri glut · Feb 2026</a>
          <a className={secondary} href="https://rbi.org.in/scripts/PublicationsView.aspx?id=22723" target="_blank" rel="noreferrer">RBI: tomato and onion price study</a>
        </div>
      </Section></>}
      {active===1&&<><Section title="Match the hostel first" desc="The confirmed base is honoured up to eligible supply. An optional top-up never exceeds remaining hostel need. A new forecast does not cancel an existing agreement.">
        {need&&<div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3"><p className="text-sm font-bold text-emerald-950">{need.sample?'Sample':'Local draft'} hostel need: {need.commodity}, {kg(need.kg)} for {num.format(need.servings)} servings · {need.day} · {need.date}</p><p className="text-xs text-slate-700">Saved snapshot. Reopen the hostel plan if demand, stock or date changed. Applying it sets a cap; it does not place an order.</p><button type="button" onClick={()=>applyRequest(need)} className={secondary}>Use this hostel need</button></div>}
        <OfferFields prefix="Confirmed hostel base" offer={d.hostel} update={x=>set({hostel:{...d.hostel,...x}})}/>
        <div className={group}><NumberField label="Hostel gross need after stock (kg)" value={d.hostelLimit} set={hostelLimit=>set({hostelLimit})}/><NumberField label="Optional hostel top-up available (kg)" value={d.topup} set={topup=>set({topup})}/><NumberField label="Extra hostel-paid delivery cost (₹/kg)" value={d.buyerCost} set={buyerCost=>set({buyerCost})}/></div>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={d.useTopup} onChange={e=>set({useTopup:e.currentTarget.checked})}/> Hostel accepts top-up if needed</label>
      </Section>
      <Section title="Route processor-grade surplus" desc="A processor is a second buyer, not an outlet for unsafe food. Count only pre-checked eligible produce and an offer the buyer has actually confirmed.">
        <OfferFields prefix="Processor offer" offer={d.processor} update={x=>set({processor:{...d.processor,...x}})}/>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={d.processorConfirmed} onChange={e=>set({processorConfirmed:e.currentTarget.checked})}/> Processor confirmed grade and quantity</label>
      </Section>
      <Section title="Draft allocation and economics" desc="All values are estimates based on your entries. Confirm weight, grade, price and collection before agreeing to a delivery.">
        {need&&d.commodity===need.commodity&&d.date&&d.date!==need.date&&<Notice>The lot or quote date and the hostel delivery date differ. Confirm the offer covers that delivery date.</Notice>}
        {!d.date&&<Notice>Add a date on Farm lot before comparing offers.</Notice>}
        {!result?<Notice>Enter a valid harvested and eligible weight on Farm lot first.</Notice>:<>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Metric label="Hostel allocation" value={kg(result.hostel.kg)} note={kg(result.firm)+' base + '+kg(result.topup)+' top-up'}/>
            <Metric label="Processor allocation" value={kg(result.processor.kg)} note={d.processorConfirmed?'Within confirmed processor capacity':'No confirmed capacity'}/>
            <Metric label="Eligible but no buyer route" value={kg(result.unrouted)} note="Not a sale or measured waste."/>
            <Metric label="Excluded / ineligible" value={kg(result.ineligible)} note="Not directed to either buyer."/>
          </div>
          {result.firmGap>0&&<Notice>Confirmed base short by {kg(result.firmGap)}. Contact the hostel or use a backup supplier outside the demo.</Notice>}
          {result.overNeed!==null&&result.overNeed>0&&<Notice>Existing agreement exceeds hostel need by {kg(result.overNeed)}. Nothing was cancelled; agree on a revision outside the demo.</Notice>}
          {result.hostelOpen!==null&&result.hostelOpen>0&&<Notice>The hostel still needs {kg(result.hostelOpen)}. Fill that gap before counting the kitchen plan as covered.</Notice>}
          <div className={group}>
            <Metric label="Estimated farmer cash after route costs" value={rs(result.net)} note="For routed kg only; excludes growing costs."/>
            <Metric label="Same routed kg at fallback quote" value={rs(result.fallback)} note={result.vsQuote===null?'Needs a quote and all route prices.':'Difference vs fallback: '+rs(result.vsQuote)+'; fallback sale is not assumed.'}/>
            <Metric label="Estimated hostel delivered spend" value={rs(result.hostelDelivered)} note={result.hostelDelivered!==null?rs(result.hostelDelivered/result.hostel.kg)+" / allocated kg; before receiving grade checks.":"For allocated kg before actual receiving and grades."}/>
          </div>
          {returnOffer&&<Link to="/hostel/purchase" state={{offer:returnOffer}} className={secondary}>Review this offer in Hostel <ArrowRight size={16} aria-hidden="true"/></Link>}
        </>}
      </Section></>}
      {active===2&&<Section title="Close the loop with an actual delivery" desc="Enter what was dispatched, accepted, paid and discarded. These figures stay separate from the planned allocation.">
        <div className={group}><Metric label="Planned hostel allocation" value={kg(result?.hostel.kg??null)}/><Metric label="Planned processor allocation" value={kg(result?.processor.kg??null)}/><Metric label="Total documented dispatch" value={receiptWeights.every(x=>x===null)?'Not entered':kg(totalSent)}/></div>
        {d.eligible!==null&&totalSent>d.eligible&&<Notice>Logged dispatch is above this lot’s eligible quantity. Verify that the same produce wasn’t counted twice.</Notice>}
        <ReceiptCard label="Hostel" receipt={d.receipts.hostel} save={x=>set({receipts:{...d.receipts,hostel:{...d.receipts.hostel,...x}}})}/>
        <ReceiptCard label="Processor" receipt={d.receipts.processor} save={x=>set({receipts:{...d.receipts,processor:{...d.receipts.processor,...x}}})}/>
        <div className="max-w-xs"><NumberField label="This lot’s actual edible food discarded (kg)" value={d.discarded} set={discarded=>set({discarded})}/></div>
        {d.harvest!==null&&d.discarded!==null&&d.discarded>d.harvest&&<Notice>Discarded weight cannot exceed the harvested lot. Check the entry.</Notice>}
        <p className="text-sm text-slate-700">Do not double-count rejected, retained or rerouted stock as discarded. Reconcile with the signed delivery and actual payments before reporting savings.</p>
        <Link to="/hostel/review" className={secondary}><Boxes size={17} aria-hidden="true"/> Compare with meal service results</Link>
      </Section>}
      <div className="flex flex-wrap justify-between gap-3">
        {active>0?<Link to={'/farm/'+stages[active-1].key} state={need?{request:need}:undefined} className={secondary}><ArrowLeft size={16} aria-hidden="true"/> Back</Link>:<Link to="/hostel/purchase" className={secondary}><ArrowLeft size={16} aria-hidden="true"/> Hostel purchase plan</Link>}
        {active<stages.length-1&&<Link to={'/farm/'+stages[active+1].key} state={need?{request:need}:undefined} className={primary}>Next: {stages[active+1].title} <ArrowRight size={16} aria-hidden="true"/></Link>}
      </div>
    </div>
  </div>;
}
