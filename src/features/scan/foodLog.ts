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

export type FoodLogEntry = NonNullable<ReturnType<typeof makeFoodLogEntry>>;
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
