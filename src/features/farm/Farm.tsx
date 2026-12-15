import { projectTitle } from '@/project';
import {useEffect,useState,type ReactNode} from 'react';
import {Link, Navigate, useLocation, useSearchParams} from 'react-router-dom';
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
function PictureCard({image,title,value,note,tone='green'}:{image:string;title:string;value:string;note:string;tone?:'green'|'red'|'gold'}){
  const color={green:'border-emerald-200 bg-emerald-50 text-emerald-950',red:'border-rose-200 bg-rose-50 text-rose-950',gold:'border-amber-200 bg-amber-50 text-amber-950'}[tone];
  return <article className={'min-w-0 overflow-hidden rounded-2xl border '+color}>
    <img src={image} alt="" className="h-25 w-full object-cover sm:h-28" width={400} height={120}/>
    <div className="p-3 sm:p-4"><h3 className="text-sm font-bold">{title}</h3><p className="mt-1 break-words text-2xl font-black sm:text-3xl">{value}</p><p className="mt-1 text-xs font-medium leading-snug sm:text-sm">{note}</p></div>
  </article>;
}
function Details({title,children}:{title:string;children:ReactNode}){
  return <details className="rounded-2xl border border-emerald-200 bg-white p-4">
    <summary className="min-h-8 cursor-pointer font-black text-emerald-950 marker:text-emerald-700">{title}</summary>
    <div className="mt-3 space-y-4">{children}</div>
  </details>;
}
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
      <Metric label="Sent back" value={kg(result.rejected)} note="Not counted as waste unless actually discarded."/>
      <Metric label="Farmer received after route costs" value={rs(result.net)} note="Excludes growing costs; not farm profit."/>
      <Metric label="Net per accepted kg" value={rs(result.netKg)}/>
    </div>
  </article>;
}
export function Farm(){
  const step=useSearchParams()[0].get('step');
  const active=stages.findIndex(x=>x.key===(step??'lot'));
  const {state}=useLocation();
  const [w,setW]=useState(initial);
  const [warning,setWarning]=useState(false);
  const [previousNeed]=useState(savedNeed);
  const inState=(state as {request?:HostelNeed}|null)?.request;
  const need=isNeed(inState)?inState:previousNeed;
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(w));}catch{setWarning(true);}},[w]);
  if(active<0)return <Navigate to="/workspace?tool=harvest" replace/>;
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
    <Helmet><title>{(stages[active].title) + ' | ' + projectTitle}</title><meta name="description" content="Match fresh produce with hostel demand and processor offers."/></Helmet>
    <div className="mx-auto w-full max-w-6xl space-y-5 px-4 pt-5 sm:px-6">
      <header className="grid items-center overflow-hidden rounded-3xl border border-emerald-200 bg-linear-to-br from-white to-emerald-100 text-emerald-950 sm:grid-cols-[1.75fr_1fr]">
        <div className="space-y-2 p-4 sm:p-7">
          <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-800">Farmeasy Phase II · Farm Supply</p>
          <h1 className="max-w-xl text-3xl font-black tracking-tight sm:text-4xl">Where should this harvest go?</h1>
          <p className="max-w-lg text-sm text-slate-700 sm:text-base">Fill a hostel order first. Give safe surplus a second buyer.</p>
          <div className="flex flex-wrap gap-2 pt-1"><button type="button" onClick={()=>setMode('sample')} aria-pressed={w.mode==='sample'} className={w.mode==='sample'?primary:secondary}>Try the sample</button><button type="button" onClick={()=>setMode('draft')} aria-pressed={w.mode==='draft'} className={w.mode==='draft'?primary:secondary}>My farm lot</button></div>
          <p className="text-xs font-medium text-slate-700">{warning?'Changes won’t save on this browser.':w.mode==='sample'?'Practice with fictional data. No real orders.':'Private to this browser. No real orders.'}</p>
        </div>
        <div className="relative h-24 overflow-hidden sm:h-full sm:min-h-0"><img src="/phase-ii/vegetables/tomato.webp" alt="Fresh red tomatoes" className="absolute inset-0 h-full w-full object-cover object-[center_56%]" width={540} height={240}/></div>
      </header>
      <nav aria-label="Farm supply stages" className="grid grid-cols-3 gap-2">
        {stages.map(({key,title,icon:Icon},i)=><Link key={key} to={'/workspace?tool=harvest&step='+key} state={need?{request:need}:undefined} aria-current={i===active?'step':undefined} className={'flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border p-2 text-center text-xs font-bold sm:flex-row sm:text-sm '+(i===active?'border-emerald-800 bg-emerald-800 text-white':'border-emerald-100 bg-white text-emerald-950 hover:bg-emerald-50')}><Icon size={18} aria-hidden="true"/>{title}</Link>)}
      </nav>
      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-emerald-100 bg-white p-3">
        <label className="min-w-36 text-sm font-bold text-emerald-950">Crop<select className={field} value={w.crop} onChange={e=>setCrop(e.currentTarget.value as Commodity)}><option>Tomato</option><option>Small onion</option></select></label>
        <p className="pb-2 text-sm text-slate-700">{d.location||'No collection area'} · {servedDate}</p>
      </div>
      {active===0&&<>
      <Section title="Start with what the farm can sell" desc="See the harvest, how much can go to buyers, and the local price to compare against.">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <PictureCard image="/phase-ii/vegetables/tomato.webp" title="Total harvested" value={kg(d.harvest)} note="Everything picked from this lot." tone="red"/>
          <PictureCard image="/phase-ii/basket.jpg" title="Can go to buyers" value={kg(d.eligible)} note="Only produce that meets buyer requirements." />
          <PictureCard image="/phase-ii/tomato.jpg" title="Local market quote" value={d.marketPrice===null?'Not entered':rs(d.marketPrice)+' / kg'} note="A comparison price, not a confirmed sale." tone="gold"/>
        </div>
        <Link to="/workspace?tool=harvest&step=route" state={need?{request:need}:undefined} className={primary}>See where the crop can go <ArrowRight size={16} aria-hidden="true"/></Link>
      </Section>
      <Section title="Enter or change farm details" desc="Use a dated quote for the same crop and quality grade.">
        <div className={group}>
          <label className="text-sm font-semibold">Collection area or market<input className={field} maxLength={80} value={d.location} onChange={e=>set({location:e.currentTarget.value})}/></label>
          <label className="text-sm font-semibold">Lot / quote date<input className={field} type="date" value={d.date} onChange={e=>set({date:e.currentTarget.value})}/></label>
          <NumberField label="Harvested in this lot (kg)" value={d.harvest} set={harvest=>set({harvest})}/>
          <NumberField label="Weight that meets buyer requirements (kg)" value={d.eligible} set={eligible=>set({eligible})}/>
          <NumberField label="Local market quote (₹/kg)" value={d.marketPrice} set={marketPrice=>set({marketPrice})}/>
          <NumberField label="Cost to take it to market (₹/kg)" value={d.marketCost} set={marketCost=>set({marketCost})}/>
        </div>
        {d.harvest!==null&&d.eligible!==null&&d.eligible>d.harvest&&<Notice>Eligible weight cannot exceed harvested weight.</Notice>}
        <p className="text-sm text-slate-700">Leave out unsafe or rejected produce. This app does not check food safety.</p>
      </Section>
      <Section title="Why tomato and onion prices swing" desc="Dated evidence for the case study. These are not live rates or buying offers.">
        <div className={group}>
          <a className={secondary} href="https://www.onmanorama.com/news/kerala/2025/09/04/tomato-farmers-discarding-produce-roadside.html" target="_blank" rel="noreferrer">Udumalaipettai: ₹5–₹10/kg · Sep 2025</a>
          <a className={secondary} href="https://www.newindianexpress.com/states/tamil-nadu/2026/Feb/17/dharmapuri-farmers-see-red-as-seasonal-glut-crushes-tomato-prices" target="_blank" rel="noreferrer">Dharmapuri glut · Feb 2026</a>
          <a className={secondary} href="https://rbi.org.in/scripts/PublicationsView.aspx?id=22723" target="_blank" rel="noreferrer">RBI: tomato and onion price study</a>
        </div>
      </Section></>}
      {active===1&&<>
        {need&&<div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3"><p className="text-sm font-bold text-emerald-950">{need.sample?'Sample':'Local draft'} hostel need: {need.commodity}, {kg(need.kg)} for {num.format(need.servings)} servings · {need.day} · {need.date}</p><p className="text-xs text-slate-700">Saved snapshot. Reopen the hostel plan if demand, stock or date changed. Applying it sets a cap; it does not place an order.</p><button type="button" onClick={()=>applyRequest(need)} className={secondary}>Use this hostel need</button></div>}
      <Section title="Where the crop goes" desc="The hostel gets its booked quantity first. A confirmed processor can take some of what’s left.">
        {need&&d.commodity===need.commodity&&d.date&&d.date!==need.date&&<Notice>The lot or quote date and the hostel delivery date differ. Confirm the offer covers that delivery date.</Notice>}
        {!d.date&&<Notice>Add a date on Farm lot before comparing offers.</Notice>}
        {!result?<Notice>Enter a valid harvested and eligible weight on Farm lot first.</Notice>:<>
          <div className="grid gap-3 sm:grid-cols-3">
            <PictureCard image="/phase-ii/meal.jpg" title="Goes to the hostel" value={kg(result.hostel.kg)} note={kg(result.firm)+' booked + '+kg(result.topup)+' extra'}/>
            <PictureCard image="/phase-ii/basket.jpg" title="Goes to the processor" value={kg(result.processor.kg)} note={d.processorConfirmed?'A buyer for surplus produce.':'No processor order confirmed yet.'} tone="red"/>
            <PictureCard image="/phase-ii/vegetables/tomato.webp" title="Still needs a buyer" value={kg(result.unrouted)} note={kg(result.ineligible)+' does not meet buyer requirements and is separate.'} tone="gold"/>
          </div>
          {result.firmGap>0&&<Notice>Confirmed base short by {kg(result.firmGap)}. Contact the hostel or use a backup supplier outside the demo.</Notice>}
          {result.overNeed!==null&&result.overNeed>0&&<Notice>Existing agreement exceeds hostel need by {kg(result.overNeed)}. Nothing was cancelled; agree on a revision outside the demo.</Notice>}
          {result.hostelOpen!==null&&result.hostelOpen>0&&<Notice>The hostel still needs {kg(result.hostelOpen)}. Fill that gap before counting the kitchen plan as covered.</Notice>}
          <div className="rounded-xl border border-emerald-200 bg-white px-2 sm:px-4">
            <table className="w-full table-fixed text-left text-sm" aria-label="Buyer price comparison">
              <caption className="px-1 py-3 text-left text-base font-black text-emerald-950">What the farmer could receive</caption>
              <thead className="bg-emerald-50 text-slate-700"><tr><th className="w-[43%] px-2 py-2" scope="col">Buyer / route</th><th className="w-[23%] px-2 py-2 text-right" scope="col">Weight</th><th className="px-2 py-2 text-right" scope="col">After route costs</th></tr></thead>
              <tbody className="align-top [&_td]:border-b [&_td]:border-emerald-100 [&_td]:px-2 [&_td]:py-2 [&_th]:border-b [&_th]:border-emerald-100 [&_th]:px-2 [&_th]:py-2">
                <tr><th scope="row">Hostel</th><td className="text-right">{kg(result.hostel.kg)}</td><td className="break-words text-right">{rs(result.hostel.total)}</td></tr>
                <tr><th scope="row">{'Processor'}</th><td className="text-right">{kg(result.processor.kg)}</td><td className="break-words text-right">{rs(result.processor.total)}</td></tr>
                <tr className="bg-emerald-50 font-bold"><th scope="row">Both buyers</th><td className="text-right">{kg(result.routed)}</td><td className="break-words text-right">{rs(result.net)}</td></tr>
                <tr className="bg-amber-50"><th scope="row">Same weight at local quote</th><td className="text-right">{kg(result.routed)}</td><td className="break-words text-right">{rs(result.fallback)}</td></tr>
              </tbody>
            </table>
            <p className="px-1 py-2 text-xs text-slate-700">{result.vsQuote===null?'Enter all costs and quotes to compare.':'Difference: '+rs(result.vsQuote)+'.'} Estimates only. The local quote is not a guaranteed sale, and growing costs are not included.</p>
          </div>
          <Metric label="What the hostel would pay, including delivery" value={rs(result.hostelDelivered)} note={result.hostelDelivered!==null?rs(result.hostelDelivered/result.hostel.kg)+" per kg before delivery checks.":"Calculated when the price and delivery costs are entered."}/>
          {returnOffer&&<Link to="/workspace?tool=lunch&step=purchase" state={{offer:returnOffer}} className={secondary}>Review this offer in Hostel <ArrowRight size={16} aria-hidden="true"/></Link>}
        </>}
      </Section>
      <Details title="Enter or change buyer offers"><Section title="1. Hostel order" desc="Enter the booked amount first. Add an optional extra amount only if the hostel needs it.">

        <OfferFields prefix="Confirmed hostel base" offer={d.hostel} update={x=>set({hostel:{...d.hostel,...x}})}/>
        <div className={group}><NumberField label="Hostel gross need after stock (kg)" value={d.hostelLimit} set={hostelLimit=>set({hostelLimit})}/><NumberField label="Optional hostel top-up available (kg)" value={d.topup} set={topup=>set({topup})}/><NumberField label="Extra hostel-paid delivery cost (₹/kg)" value={d.buyerCost} set={buyerCost=>set({buyerCost})}/></div>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={d.useTopup} onChange={e=>set({useTopup:e.currentTarget.checked})}/> Hostel accepts top-up if needed</label>
      </Section>
      <Section title="2. Processor offer" desc="Enter the amount the processor agreed to take. Only produce that meets the buyer’s requirements can be routed.">
        <OfferFields prefix="Processor offer" offer={d.processor} update={x=>set({processor:{...d.processor,...x}})}/>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={d.processorConfirmed} onChange={e=>set({processorConfirmed:e.currentTarget.checked})}/> Processor confirmed grade and quantity</label>
      </Section></Details></>}
      {active===2&&<Section title="What was actually delivered?" desc="Enter the weighed amount and payment. A plan is not a completed sale.">
        <div className={group}><Metric label="Planned hostel allocation" value={kg(result?.hostel.kg??null)}/><Metric label="Planned processor allocation" value={kg(result?.processor.kg??null)}/><Metric label="Sent to buyers" value={receiptWeights.every(x=>x===null)?'Not entered':kg(totalSent)}/></div>
        {d.eligible!==null&&totalSent>d.eligible&&<Notice>Logged dispatch is above this lot’s eligible quantity. Verify that the same produce wasn’t counted twice.</Notice>}
        <ReceiptCard label="Hostel" receipt={d.receipts.hostel} save={x=>set({receipts:{...d.receipts,hostel:{...d.receipts.hostel,...x}}})}/>
        <ReceiptCard label="Processor" receipt={d.receipts.processor} save={x=>set({receipts:{...d.receipts,processor:{...d.receipts.processor,...x}}})}/>
        <div className="max-w-xs"><NumberField label="This lot’s actual edible food discarded (kg)" value={d.discarded} set={discarded=>set({discarded})}/></div>
        {d.harvest!==null&&d.discarded!==null&&d.discarded>d.harvest&&<Notice>Discarded weight cannot exceed the harvested lot. Check the entry.</Notice>}
        <p className="text-sm text-slate-700">Do not double-count rejected, retained or rerouted stock as discarded. Reconcile with the signed delivery and actual payments before reporting savings.</p>
        <Link to="/workspace?tool=lunch&step=review" className={secondary}><Boxes size={17} aria-hidden="true"/> Compare with meal service results</Link>
      </Section>}
      <div className="flex flex-wrap justify-between gap-3">
        {active>0?<Link to={'/workspace?tool=harvest&step='+stages[active-1].key} state={need?{request:need}:undefined} className={secondary}><ArrowLeft size={16} aria-hidden="true"/> Back</Link>:<Link to="/workspace?tool=lunch&step=purchase" className={secondary}><ArrowLeft size={16} aria-hidden="true"/> Hostel purchase plan</Link>}
        {active<stages.length-1&&<Link to={'/workspace?tool=harvest&step='+stages[active+1].key} state={need?{request:need}:undefined} className={primary}>Next: {stages[active+1].title} <ArrowRight size={16} aria-hidden="true"/></Link>}
      </div>
    </div>
  </div>;
}
