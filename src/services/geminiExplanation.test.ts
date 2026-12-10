import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calculateNutriGuardScore } from '@/utils/scoring';
import { observeExplanation } from './explanationContext';

const mocks = vi.hoisted(() => ({ generateContent: vi.fn() }));
vi.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: class {
    getGenerativeModel() {
      return { generateContent: mocks.generateContent };
    }
  },
}));

const citationIds = {
  Drinks: 'who-sugar-2015-drinks',
  Biscuits: 'who-sugar-2015-snacks',
};

describe('explanation context and cache', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('VITE_GEMINI_API_KEY', 'unused-mock-key');
    mocks.generateContent.mockReset().mockResolvedValue({ response: { text: () => 'Test explanation' } });
  });

  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ['Drinks', 'Biscuits'],
    ['Biscuits', 'Drinks'],
  ] as const)('keeps citations correct when switching %s → %s → back', async (first, second) => {
    const { generateRagExplanation } = await import('./geminiService');
    for (const category of [first, second, first]) {
      const result = await generateRagExplanation('totalSugar', 'adult', category);
      expect(result.citations.map(citation => citation.id)).toEqual([citationIds[category], 'who-sugar-2015-01']);
    }
    expect(mocks.generateContent).toHaveBeenCalledTimes(2);
  });

  it('deduplicates concurrent requests for an identical context, not different categories', async () => {
    const { generateRagExplanation } = await import('./geminiService');
    const [a, b, c] = await Promise.all([
      generateRagExplanation('totalSugar', 'adult', 'Drinks'),
      generateRagExplanation('totalSugar', 'adult', 'Drinks'),
      generateRagExplanation('totalSugar', 'adult', 'Biscuits'),
    ]);
    expect(mocks.generateContent).toHaveBeenCalledTimes(2);
    expect(a).toBe(b);
    expect(c.citations[0].id).toBe(citationIds.Biscuits);
  });

  it('keeps age groups distinct', async () => {
    const { generateRagExplanation } = await import('./geminiService');
    const adult = await generateRagExplanation('protein', 'adult', 'Drinks');
    const elderly = await generateRagExplanation('protein', 'elderly', 'Drinks');
    expect(elderly.citations[0].id).toBe('icmr-nin-2020-protein-elderly');
    expect(adult.citations[0].id).not.toBe(elderly.citations[0].id);
    expect(mocks.generateContent).toHaveBeenCalledTimes(2);
  });

  it('does not call Gemini when no key or when evidence is missing', async () => {
    vi.stubEnv('VITE_GEMINI_API_KEY', '');
    const { generateRagExplanation } = await import('./geminiService');
    const local = await generateRagExplanation('totalSugar', 'adult', 'Biscuits');
    expect(local.grounded).toBe(true);
    expect(local.citations[0].id).toBe(citationIds.Biscuits);
    expect(local.text).toBe(local.citations[0].passage);
    vi.stubEnv('VITE_GEMINI_API_KEY', 'unused-mock-key');
    const withoutEvidence = await generateRagExplanation('fat', 'adult', 'None');
    expect(withoutEvidence.grounded).toBe(false);
    expect(withoutEvidence.citations).toEqual([]);
    expect(mocks.generateContent).not.toHaveBeenCalled();
  });

  it('uses only generic citations when category is absent', async () => {
    const { generateRagExplanation } = await import('./geminiService');
    const result = await generateRagExplanation('totalSugar', 'adult', '');
    expect(result.citations.map(citation => citation.id)).toEqual(['who-sugar-2015-01']);
  });

  it('does not change a product or its score when an explanation is requested', async () => {
    const { generateRagExplanation } = await import('./geminiService');
    const product = {
      name: 'Sugary Drink', category: 'Drinks', nova: 4,
      nutrition: { calories: 400, protein: 0, fiber: 0, totalSugars: 30, addedSugars: 30,
        totalFat: 0, saturatedFat: 0, transFat: 0, cholesterol: 0, sodium: 50 },
      ingredients: ['Water', 'Sugar'], additives: [],
    };
    const snapshot = structuredClone(product);
    const before = calculateNutriGuardScore(product);
    await generateRagExplanation('totalSugar', 'adult', product.category);
    await generateRagExplanation('totalSugar', 'adult', 'Biscuits');
    expect(product).toEqual(snapshot);
    expect(calculateNutriGuardScore(product)).toEqual(before);
  });
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

describe('explanation request observer', () => {
  it.each(['resolve', 'reject'] as const)('ignores a previous category that completes last (%s)', async completion => {
    const stale = deferred<string>();
    const current = deferred<string>();
    const show = vi.fn();
    const showError = vi.fn();
    const cleanup = observeExplanation(stale.promise, show, showError);

    cleanup();
    observeExplanation(current.promise, show, showError);
    current.resolve('Biscuits');
    if (completion === 'resolve') stale.resolve('Drinks');
    else stale.reject(new Error('Old request'));

    await Promise.allSettled([stale.promise, current.promise]);
    expect(show.mock.calls).toEqual([['Biscuits']]);
    expect(showError).not.toHaveBeenCalled();
  });
});
