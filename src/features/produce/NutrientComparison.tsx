import type { ReactNode } from 'react';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { comparisonNutrients, foodSource, getComparisonAmounts, getPortionAmount, getProduceFit, goals, type ProduceFood, type ProduceGoal } from './produceScore';

const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const rows = [...comparisonNutrients, {key:'vitaminC',label:'Vitamin C'}] as const;
type Key = (typeof rows)[number]['key'];

function values(food:ProduceFood,key:Key,grams:number) {
  if(key==='vitaminC') {
    const per100g=getProduceFit(food,'vitaminC')?.amount ?? null;
    return {per100g,portion:per100g===null?null:getPortionAmount(per100g,grams),unit:'mg',source:foodSource(food.id)};
  }
  return {...getComparisonAmounts(food,key,grams),unit:'g',source:key==='fibre'?foodSource(food.id):food.comparisonSource};
}

export function NutrientComparison({ foods, portionGrams, goal, renderFood }: {
  foods: readonly ProduceFood[]; portionGrams: number; goal:ProduceGoal; renderFood:(food:ProduceFood)=>ReactNode;
}) {
  const valid=getPortionAmount(1,portionGrams)!==null;
  return (
    <section className="mt-5 min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" aria-labelledby="nutrient-comparison">
      <header className="flex items-center gap-3 border-b border-slate-200 bg-white p-3 sm:p-5">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-green-700 text-white"><ShieldCheck size={19} aria-hidden="true"/></span>
        <div><h3 id="nutrient-comparison" className="text-base font-extrabold text-slate-950 sm:text-xl">Fresh produce comparison</h3><p className="text-xs text-slate-700 sm:text-sm">Choose two foods. Compare the same weight of each.</p></div>
      </header>
      <table className="w-full table-fixed border-collapse text-left text-xs text-slate-800 sm:text-sm" aria-labelledby="nutrient-comparison">
        <caption className="sr-only">Fresh produce nutrients per 100 g and per selected portion</caption>
        <thead><tr className="bg-slate-50">
          <th scope="col" className="w-[26%] break-words px-2 py-3 align-bottom text-slate-900 sm:px-4">
            <span className="block font-extrabold">Nutrient</span>
            <span className="block text-[11px] font-normal text-slate-600">{valid?`${number.format(portionGrams)} g each`:'Raw foods'}</span>
          </th>
          {foods.map(food=><th scope="col" aria-label={food.name} className="min-w-0 border-l border-slate-200 px-1.5 py-2 align-bottom sm:p-4" key={food.id}>
            {renderFood(food)}
          </th>)}
        </tr></thead>
        <tbody>
          <tr className="border-t border-slate-200 bg-emerald-50/70">
            <th scope="row" className="break-words px-2 py-2.5 align-top text-emerald-950 sm:px-4">{goals[goal].label} score <small className="block font-normal text-slate-700">Per 100 g</small></th>
            {foods.map(food=>{const fit=getProduceFit(food,goal);return <td key={food.id} className="border-l border-slate-200 px-2 py-2.5 font-bold text-emerald-950 sm:px-4">{fit ? `${fit.score} / 100`: 'Not available'}</td>;})}
          </tr>
          {rows.map((row,index)=><tr className={`border-t border-slate-200 ${index%2?'bg-slate-50/65':'bg-white'}`} key={row.key}>
            <th scope="row" className="break-words px-2 py-2.5 align-top sm:px-4">{row.label}</th>
            {foods.map(food=>{
              const {per100g,portion,unit,source}=values(food,row.key,portionGrams);
              return <td key={food.id} className="border-l border-slate-200 px-2 py-2.5 align-top sm:px-4">
                {per100g===null?<span className="text-slate-600">Not available</span>:<>
                  {portion!==null && <strong className="block text-slate-950">{number.format(portion)} {unit} <span className="font-normal text-slate-600">/ {number.format(portionGrams)} g</span></strong>}
                  {(portion===null||portionGrams!==100)&&<span className="mt-0.5 block text-[11px] text-slate-600">{number.format(per100g)} {unit} / 100 g</span>}
                  {source&&<a className="mt-1 inline-flex min-h-9 items-center gap-0.5 text-[11px] font-semibold text-emerald-800 underline focus-visible:outline-2 focus-visible:outline-emerald-800" target="_blank" rel="noreferrer" aria-label={`USDA source for ${row.label.toLowerCase()} in ${food.name}`} href={source}>USDA <ArrowUpRight size={11} aria-hidden="true"/></a>}
                </>}
              </td>;
            })}
          </tr>)}
        </tbody>
      </table>
      <p className="border-t border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-700 sm:px-5">Raw, edible portions. Sugars are included in carbs. Missing values aren’t zero. Scores describe one nutrient, not overall healthiness.</p>
    </section>
  );
}
