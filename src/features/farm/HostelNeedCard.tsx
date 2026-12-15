import {useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowUpRight, Sprout} from 'lucide-react';
import {handoffKey, ingredientNeed, toNumber, type Commodity, type HostelNeed} from './farmModel';

export function HostelNeedCard({servings, day, date, sample}:{servings:number;day:string;date:string;sample:boolean}){
  const [commodity,setCommodity]=useState<Commodity>('Tomato');
  const [grams,setGrams]=useState('');
  const [yieldPct,setYield]=useState('');
  const [stock,setStock]=useState('0');
  const available=toNumber(stock);
  const needs=available===null?null:ingredientNeed(servings,toNumber(grams,1000)??0,toNumber(yieldPct,100)??0,available);
  const request:HostelNeed|null=needs!==null&&date ? {commodity,kg:needs,servings,day,date,sample}:null;
  const field='mt-1 block min-h-11 w-full rounded-lg border border-emerald-200 bg-white px-2 py-2 text-slate-950';
  return <article className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4" aria-labelledby="hostel-farm-link">
    <h3 id="hostel-farm-link" className="flex items-center gap-2 text-lg font-black text-emerald-950"><Sprout size={20} aria-hidden="true"/> Check a local crop offer</h3>
    <p className="text-sm text-slate-700">Add a tomato or small-onion line not already counted above. The farm planner receives the quantity after your stock is deducted; nothing is sent to suppliers.</p>
    <div className="grid gap-3 text-sm font-semibold sm:grid-cols-2 lg:grid-cols-4">
      <label>Crop<select className={field} value={commodity} onChange={e=>{setCommodity(e.currentTarget.value as Commodity);setGrams('');setYield('');setStock('0');}}><option>Tomato</option><option>Small onion</option></select></label>
      <label>Edible grams per serving<input className={field} type="number" min="0" max="1000" value={grams} onChange={e=>setGrams(e.currentTarget.value)}/></label>
      <label>Edible yield (%)<input className={field} type="number" min="1" max="100" value={yieldPct} onChange={e=>setYield(e.currentTarget.value)}/></label>
      <label>Usable stock, gross kg<input className={field} type="number" min="0" value={stock} onChange={e=>setStock(e.currentTarget.value)}/></label>
    </div>
    <p className="text-sm font-bold text-emerald-950" aria-live="polite">{!servings?'Set meal demand first.':needs===null?'Enter valid recipe grams, yield and stock to calculate the need.':'Still needed: '+new Intl.NumberFormat('en-IN',{maximumFractionDigits:2}).format(needs)+' kg gross purchase weight. ' + (!date?'Add the delivery date above.':'')}</p>
    {request&&toNumber(stock)!==null&&<Link to="/workspace?tool=harvest&step=route" state={{request}} onClick={()=>{try{localStorage.setItem(handoffKey,JSON.stringify(request));}catch{/* Navigation state still works. */}}} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-950">Open this need in Farm Supply <ArrowUpRight size={16}/></Link>}
  </article>;
}
