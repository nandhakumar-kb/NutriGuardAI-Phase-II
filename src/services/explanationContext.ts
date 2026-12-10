import type { NutrientKey } from '@/utils/normalizeNutrient';

/** Include every input that can change either the explanation or its citations. */
export function explanationContextKey(nutrient: NutrientKey, ageGroup: string, category: string): string {
  return JSON.stringify([nutrient, ageGroup, category]);
}

/** Suppress callbacks after the view changes context or unmounts. */
export function observeExplanation<T>(
  request: Promise<T>,
  onSuccess: (value: T) => void,
  onFailure: (reason: unknown) => void,
): () => void {
  let active = true;
  void request.then(
    value => { if (active) onSuccess(value); },
    reason => { if (active) onFailure(reason); },
  );
  return () => { active = false; };
}
