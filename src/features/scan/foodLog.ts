import { create } from 'zustand';
import { getComparisonAmounts, type ProduceFood } from '../produce/produceScore';
import { labelComparisonFields, readComparisonPortion, type LabelComparisonSnapshot } from './labelReview';

export function makeFoodLogEntry(label: LabelComparisonSnapshot, portion: string) {
  const grams = readComparisonPortion(portion);
  if (grams === null) return null;
  return {
    name: label.name,
    source: label.source,
    grams,
    rows: label.rows.map(row => ({
      key: row.key,
      // Use the same verified per-100 g amounts as the comparison.
      grams: row.per100g === null ? null : row.per100g * grams / 100,
    })),
  };
}

type LabelLogEntry = NonNullable<ReturnType<typeof makeFoodLogEntry>>;
export type FoodLogEntry = Omit<LabelLogEntry, 'source'> & { source: LabelLogEntry['source'] | 'produce' };
export const maxDiaryEntries = 50;
export const useFoodDiary = create<{entries:FoodLogEntry[]; add:(entry:FoodLogEntry)=>void; remove:(index:number)=>void; clear:()=>void;}>((set) => ({
  entries:[], add:entry=>set(state=>state.entries.length<maxDiaryEntries?{entries:[...state.entries,entry]}:state),
  remove:index=>set(state=>({entries:state.entries.filter((_,i)=>i!==index)})), clear:()=>set({entries:[]}),
}));

export function makeProduceLogEntry(food: ProduceFood, portion: string): FoodLogEntry | null {
  const grams=readComparisonPortion(portion);
  if(grams===null || food.basis!=='raw-100g')return null;
  return {name:food.name,source:'produce',grams,rows:labelComparisonFields.map(({key})=>({
    key,grams:getComparisonAmounts(food,key==='fiber'?'fibre':key,grams).portion,
  }))};
}
export function summarizeFoodLog(entries: readonly FoodLogEntry[]) {
  return labelComparisonFields.map(field => {
    let knownTotal = 0;
    let knownCount = 0;
    for (const entry of entries) {
      const value = entry.rows.find(row => row.key === field.key)?.grams;
      if (value == null) continue;
      knownCount += 1;
      knownTotal += value;
    }
    return {
      ...field,
      knownCount,
      entryCount: entries.length,
      total: knownCount === 0 ? null : knownTotal,
      partial: knownCount > 0 && knownCount < entries.length,
    };
  });
}
