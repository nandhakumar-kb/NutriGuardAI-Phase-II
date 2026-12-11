export type Commodity = 'Tomato' | 'Small onion';
export type HostelNeed = {commodity:Commodity; kg:number; servings:number; day:string; date:string; sample:boolean};
export type ReturnedOffer = {commodity:Commodity;kg:number;date:string;spend:number|null;sample:boolean};
export const handoffKey = 'nutriguard.farm.hostel-need.v1';
type Amount = number | null;
export type Offer = {kg:Amount;price:Amount;farmCost:Amount};
export type Receipt = {sent:Amount;accepted:Amount;paid:Amount;routeCost:Amount};
export type FarmDraft = {
  commodity:Commodity; mode:'sample'|'draft'; location:string; date:string;
  harvest:Amount; eligible:Amount; marketPrice:Amount; marketCost:Amount;
  hostel:Offer; topup:Amount; hostelLimit:Amount; useTopup:boolean; buyerCost:Amount;
  processor:Offer; processorConfirmed:boolean;
  receipts:{hostel:Receipt;processor:Receipt}; discarded:Amount;
};
export const missingOffer = ():Offer => ({kg:null,price:null,farmCost:null});
export const missingReceipt = ():Receipt => ({sent:null,accepted:null,paid:null,routeCost:null});
export const blankFarm = (commodity:Commodity='Tomato'):FarmDraft => ({
  commodity,mode:'draft',location:'',date:'',harvest:null,eligible:null,marketPrice:null,marketCost:null,
  hostel:missingOffer(),topup:null,hostelLimit:null,useTopup:false,buyerCost:null,
  processor:missingOffer(),processorConfirmed:false,receipts:{hostel:missingReceipt(),processor:missingReceipt()},discarded:null,
});
export const sampleFarm = (commodity:Commodity='Tomato'):FarmDraft => ({
  ...blankFarm(commodity),mode:'sample',location:'Illustrative Coimbatore-area lot',date:'2026-12-15',
  harvest:300,eligible:275,marketPrice:5,marketCost:1,
  hostel:{kg:100,price:11,farmCost:2},topup:20,hostelLimit:120,useTopup:true,buyerCost:0.5,
  processor:{kg:130,price:8,farmCost:1},processorConfirmed:true,
});
export function toNumber(raw:string, max=1000000):Amount {
  if (!raw.trim()) return null;
  const n=Number(raw);
  return Number.isFinite(n) && n>=0 && n<=max ? round(n) : null;
}
export const round=(x:number)=>Math.round((x+Number.EPSILON)*100)/100;
function valid(x:Amount):x is number {return typeof x==='number' && Number.isFinite(x) && x>=0;}
export function ingredientNeed(servings:number, grams:number, yieldPct:number, usableKg:number):Amount {
  if (![servings,grams,yieldPct,usableKg].every(valid) || servings<=0 || grams<=0 || yieldPct<=0 || yieldPct>100) return null;
  return Math.max(0, Math.ceil(Number(((servings * grams / 1000 / (yieldPct/100) - usableKg)*100).toFixed(6)))/100);
}
function quote(offer:Offer, kg:number) {
  const netPerKg=valid(offer.price)&&valid(offer.farmCost)?round(offer.price-offer.farmCost):null;
  const total = kg===0 ? 0 : netPerKg===null ? null : round(netPerKg*kg);
  return {kg,netPerKg,total};
}
export function allocate(d:FarmDraft){
  if (!valid(d.harvest)||!valid(d.eligible)||d.eligible>d.harvest) return null;
  const commitment=d.hostel.kg??0;
  const firm=round(Math.min(d.eligible,commitment));
  const firmGap=round(commitment-firm);
  const overNeed=valid(d.hostelLimit)?round(Math.max(0,commitment-d.hostelLimit)):null;
  const extraRoom=valid(d.hostelLimit)?round(Math.max(0,d.hostelLimit-commitment)):0;
  const topup=round(d.useTopup?Math.min(d.eligible-firm,d.topup??0,extraRoom):0);
  const hostel=quote(d.hostel,round(firm+topup));
  const processor=quote(d.processor,round(d.processorConfirmed?Math.min(d.eligible-hostel.kg,d.processor.kg??0):0));
  const unrouted=round(d.eligible-hostel.kg-processor.kg);
  const ineligible=round(d.harvest-d.eligible);
  const routed=round(hostel.kg+processor.kg);
  const net=hostel.total!==null&&processor.total!==null&&routed>0?round(hostel.total+processor.total):null;
  const fallback=valid(d.marketPrice)&&valid(d.marketCost)&&routed>0?round((d.marketPrice-d.marketCost)*routed):null;
  const hostelDelivered=hostel.kg>0&&valid(d.hostel.price)&&valid(d.buyerCost)?round((d.hostel.price+d.buyerCost)*hostel.kg):null;
  const hostelOpen=valid(d.hostelLimit)?round(Math.max(0,d.hostelLimit-hostel.kg)):null;
  return {firm,firmGap,overNeed,topup,hostel,processor,unrouted,ineligible,routed,net,fallback,
    vsQuote:net!==null&&fallback!==null?round(net-fallback):null,hostelDelivered,hostelOpen};
}
export function receiptStats(r:Receipt) {
  const validWeight=valid(r.sent)&&valid(r.accepted)&&r.accepted<=r.sent;
  const rejected=validWeight?round(r.sent!-r.accepted!):null;
  const net = validWeight&&valid(r.paid)&&valid(r.routeCost)?round(r.paid-r.routeCost):null;
  const netKg = net!==null&&r.accepted!>0 ? round(net/r.accepted!) : null;
  return {rejected,net,netKg,invalidWeight:valid(r.sent)&&valid(r.accepted)&&r.accepted>r.sent};
}
