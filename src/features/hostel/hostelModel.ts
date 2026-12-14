export const days = [
  { name:'Monday', breakfast:'Idli, sambar and banana', lunch:'Rice, lentil sambar, beans poriyal and guava', dinner:'Chapati, chana masala and greens', vegetable:'Green beans', fruit:'Guava' },
  { name:'Tuesday', breakfast:'Vegetable upma, curd and orange', lunch:'Rice, dal, carrot poriyal and banana', dinner:'Millet dosa, sambar and cabbage', vegetable:'Carrots', fruit:'Banana' },
  { name:'Wednesday', breakfast:'Pongal, sambar and guava', lunch:'Rice, lentil sambar, cabbage poriyal and orange', dinner:'Chapati, moong dal and pumpkin', vegetable:'Cabbage', fruit:'Orange' },
  { name:'Thursday', breakfast:'Ragi dosa, sambar and banana', lunch:'Rice, dal, pumpkin poriyal and guava', dinner:'Vegetable khichdi and curd', vegetable:'Pumpkin', fruit:'Guava' },
  { name:'Friday', breakfast:'Adai and orange', lunch:'Rice, lentil sambar, spinach poriyal and banana', dinner:'Chapati, chickpeas and carrot', vegetable:'Spinach', fruit:'Banana' },
  { name:'Saturday', breakfast:'Idli, sambar and guava', lunch:'Rice, dal, beetroot poriyal and orange', dinner:'Millet upma, curd and mixed vegetables', vegetable:'Beetroot', fruit:'Orange' },
  { name:'Sunday', breakfast:'Vegetable poha, curd and banana', lunch:'Rice, lentil sambar, cabbage poriyal and guava', dinner:'Chapati, rajma and greens', vegetable:'Cabbage', fruit:'Guava' },
] as const;

export const ingredientIds = ['rice','dal','vegetable','fruit'] as const;
export type IngredientId = typeof ingredientIds[number];
export interface Stock {
  grams: number;
  yieldPct: number;
  pantry: number;
  committed: number;
  backup: number;
  basePrice: number | null;
  backupPrice: number | null;
}
export interface Review {
  served: number | null;
  short: number | null;
  prep: number | null;
  unserved: number | null;
  plate: number | null;
  invoice: number | null;
  taste: number | null;
  rejected: number | null;
  components: number | null;
}
export interface ForecastSnapshot {
  date: string;
  savedAt: string;
  diners: number;
  servings: number;
}
export interface LunchRecord {
  snapshot: ForecastSnapshot | null;
  review: Review;
}

export interface Scenario {
  day: number;
  sample: boolean;
  capacity: number;
  confirmed: number;
  previous: (number | null)[];
  buffer: number;
  maxBatch: number;
  reviewed: boolean;
  deliveryApproved: boolean;
  deliveryDate: string;
  stock: Record<IngredientId, Stock>;
  review: Review;
  snapshot?: ForecastSnapshot;
  previousLunches?: LunchRecord[];
}
const blankReview = (): Review => ({served:null,short:null,prep:null,unserved:null,plate:null,invoice:null,taste:null,rejected:null,components:null});
const ingredient = (grams: number, yieldPct: number): Stock => ({
  grams, yieldPct, pantry:0, committed:0, backup:0, basePrice:null, backupPrice:null,
});
const demoInput = {
  rice: { pantry:25, committed:55, backup:10, basePrice:48, backupPrice:56 },
  dal: { pantry:8, committed:24, backup:6, basePrice:100, backupPrice:115 },
  vegetable: { pantry:4, committed:90, backup:20, basePrice:32, backupPrice:45 },
  fruit: { pantry:0, committed:75, backup:45, basePrice:30, backupPrice:42 },
};
export function newScenario(sample = false, day = 1): Scenario {
  const stock = {rice:ingredient(70,100),dal:ingredient(30,100),vegetable:ingredient(80,88),fruit:ingredient(65,70)};
  if (sample && day === 1) for (const id of ingredientIds) Object.assign(stock[id], demoInput[id]);
  return {
    day, sample, capacity:sample?1200:0, confirmed:sample?960:0, previous:sample?[1010,1040,1070]:[null,null,null],
    buffer:sample?5:0, maxBatch:sample?300:0, reviewed:false, deliveryApproved:false, deliveryDate:sample && day === 1?'2026-12-15':'', stock,
    snapshot: sample && day === 1 ? {date:'2026-12-15',savedAt:'2026-12-15T04:30:00.000Z',diners:1040,servings:1092} : undefined,
    review: sample && day === 1 ? {served:1036,short:0,prep:2,unserved:9,plate:13,invoice:9500,taste:4,rejected:0,components:4} : blankReview(),
  };
}
export function cleanNumber(value: string, max: number, integer = false) {
  if (!value.trim()) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.min(max, Math.max(0,integer ? Math.floor(n) : n));
}
export function estimateDemand(s: Pick<Scenario,'capacity'|'confirmed'|'previous'|'buffer'>) {
  const counts = s.previous.filter((v): v is number => v !== null).sort((a,b)=>a-b);
  const i = Math.floor(counts.length/2);
  const median = counts.length === 0 ? null : counts.length % 2 ? counts[i] : Math.round((counts[i-1]+counts[i])/2);
  const forecast = Math.max(s.confirmed, median ?? 0);
  const ready = s.capacity > 0 && (median !== null || s.confirmed > 0);
  const planned = ready ? Math.ceil(forecast * (100 + s.buffer) / 100) : 0;
  return {median, forecast:ready?forecast:0, planned, remaining:Math.max(0,planned-forecast), overflow:Math.max(0,planned-s.capacity), ready};
}
function ceilKg(kg: number) { return Math.ceil(Number((kg * 100).toFixed(6))) / 100; }
function rounded(kg: number) { return Math.round(kg * 100) / 100; }
export function purchaseRow(portions: number, item: Stock) {
  const required = item.yieldPct > 0 && portions > 0 && item.grams > 0
    ? ceilKg(portions * item.grams / 1000 / (item.yieldPct / 100)) : null;
  if (required === null) return null;
  const target = rounded(Math.max(0,required-item.pantry));
  const primaryUsed = rounded(Math.min(item.committed, target));
  const backupNeeded = rounded(Math.max(0,target-primaryUsed));
  const backupUsed = rounded(Math.min(item.backup,backupNeeded));
  const shortage = rounded(Math.max(0,backupNeeded-backupUsed));
  const surplus = rounded(Math.max(0,item.committed-target));
  const cost = shortage > 0 || (item.committed > 0 && item.basePrice === null) || (backupUsed > 0 && item.backupPrice === null)
    ? null : item.committed * (item.basePrice ?? 0) + backupUsed * (item.backupPrice ?? 0);
  return {required,target,primaryUsed,backupUsed,shortage,surplus,cost};
}
export function buildBatches(total: number, limit: number) {
  if (limit < 1 || total < 1) return {count:0,first:0,last:0};
  const count = Math.ceil(total/limit);
  return {count,first:Math.min(total,limit),last:total-(count-1)*limit};
}
export function reviewMetrics(r: Review, forecast: number | null) {
  const waste = r.prep !== null && r.unserved !== null && r.plate !== null
    ? rounded(r.prep + r.unserved + r.plate) : null;
  const actualDemand = r.served !== null && r.short !== null ? r.served + r.short : null;
  return {
    waste,
    wastePer100: waste !== null && r.served && r.served > 0 ? rounded(waste/r.served*100) : null,
    actualDemand,
    absoluteError: actualDemand !== null && forecast !== null ? Math.abs(actualDemand-forecast) : null,
    costPerMeal: r.invoice !== null && r.served && r.served > 0 ? rounded(r.invoice/r.served) : null,
  };
}


/** Older local drafts may contain actuals but were never given a saved forecast. */
export function hasReviewEntries(r: Review) {
  return Object.values(r).some(value=>value != null);
}

export function lunchDateStatus(date: string, s: Scenario, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Choose the lunch date.';
  const parsed = new Date(date+'T00:00:00.000Z');
  if (!Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0,10)!==date) return 'Choose a valid lunch date.';
  if ((parsed.getUTCDay()+6)%7!==s.day) return 'Choose a '+days[s.day].name+' or change the menu day.';
  if (s.previousLunches?.some(record=>record.snapshot?.date===date)) return 'A forecast is already saved for this date.';
  if (!Number.isFinite(now.valueOf())) return 'Check the device date.';
  const localDate = new Intl.DateTimeFormat('sv-SE',{dateStyle:'short',timeZone:'Asia/Kolkata'}).format(now);
  if (!s.sample && date < localDate) return 'That lunch date has passed. Enter actuals in Waste & results.';
  return null;
}

export function saveLunchForecast(s: Scenario, date: string, now = new Date()): Scenario {
  const {forecast, planned, ready} = estimateDemand(s);
  if (s.snapshot || lunchDateStatus(date,s,now) || !ready || (!s.sample && hasReviewEntries(s.review))) return s;
  return {...s,snapshot:{date,savedAt:now.toISOString(),diners:forecast,servings:planned}};
}

export function startNewLunch(s: Scenario): Scenario {
  if (!s.snapshot && !hasReviewEntries(s.review)) return s;
  const previousLunches = [...(s.previousLunches??[]),{snapshot:s.snapshot??null,review:{...s.review}}];
  return {...s,snapshot:undefined,previousLunches,review:blankReview(),deliveryApproved:false};
}

export function serviceReviewCSV(record: LunchRecord, day: number, sample: boolean) {
  const {snapshot,review:r}=record;
  const results=reviewMetrics(r, snapshot?.diners??null);
  // Date and timestamp originate in a validated snapshot; remaining values are fixed labels or numbers.
  return [
    ['Field','Value'],['Dataset',sample?'Sample only':'Local planning draft'],['Weekday',days[day].name],
    ['Lunch service date',snapshot?.date],['Forecast saved at (UTC)',snapshot?.savedAt],
    ['Forecast status',snapshot?(sample?'Sample forecast snapshot':'Local forecast snapshot'):'No saved forecast'],
    ['Forecast lunch diners',snapshot?.diners],['Planned servings',snapshot?.servings],
    ['Served meals',r.served],['Unserved diners (people)',r.short],
    ['Actual demand (people)',results.actualDemand],['Absolute forecast error (people)',results.absoluteError],
    ['Edible prep waste (kg)',r.prep],['Unserved cooked waste discarded (kg)',r.unserved],['Plate waste (kg)',r.plate],
    ['Total edible waste (kg)',results.waste],['Edible waste (kg per 100 served)',results.wastePer100],
    ['Actual ingredient spend (INR)',r.invoice],['Actual ingredient cost per meal (INR)',results.costPerMeal],
    ['Taste feedback (out of 5)',r.taste],['Ingredients rejected at receiving (kg)',r.rejected],
    ['Planned lunch components actually served (out of 4)',r.components],
  ].map(pair=>pair.join(',')).join('\r\n');
}
