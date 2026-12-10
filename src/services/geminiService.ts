import { GoogleGenerativeAI } from '@google/generative-ai';
import { retrieveCitations, type Citation } from './citationRetrieval';
import { explanationContextKey } from './explanationContext';
import type { NutrientKey } from '@/utils/normalizeNutrient';

// Initialize the API securely for local dev using the env var we added
const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY || '');

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Helper to convert a File object to the format our backend/SDK expects
async function fileToGenerativePart(file: File) {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.readAsDataURL(file);
  });
  const base64EncodedData = await base64EncodedDataPromise;

  return {
    inlineData: {
      data: base64EncodedData,
      mimeType: file.type,
    }
  };
}

/**
 * Analyzes a product image (label) to extract nutrition and ingredients directly via Gemini SDK for local dev.
 */
export async function analyzeProductImage(file: File) {
  if (!import.meta.env.VITE_GEMINI_API_KEY) {
     throw new Error("Missing VITE_GEMINI_API_KEY. Please ensure it is set in your .env file.");
  }

  const { inlineData } = await fileToGenerativePart(file);

  let attempt = 0;
  const maxRetries = 3;

  while (attempt <= maxRetries) {
    try {
      const model = genAI.getGenerativeModel({ 
        model: "gemini-3.5-flash",
        generationConfig: {
          responseMimeType: "application/json",
        }
      });

      const prompt = `
        Analyze this food product label image. 
        Extract the following information and return it as a JSON object matching this schema:
        {
          "name": "Extracted product name or 'Unknown'",
          "brand": "Extracted brand name or 'Unknown'",
          "category": "Guess the best category (e.g. Chocolates, Biscuits, Chips & Snacks, Drinks, Dairy, etc)",
          "serving_size": "Extracted serving size (e.g. '10g')",
          "nutrition": {
            "calories": number,
            "protein": number,
            "carbohydrates": number,
            "totalSugars": number,
            "addedSugars": number,
            "totalFat": number,
            "saturatedFat": number,
            "transFat": number,
            "sodium": number,
            "fiber": number,
            "calcium": number,
            "cholesterol": number,
            "caffeine": number
          },
          "ingredients": [
            "list", "of", "ingredients"
          ],
          "allergens": [
            "list", "of", "allergens"
          ]
        }
        
        If any nutrient value is missing, set it to undefined or null, but try your best to extract it. Normalize weights to numeric values where requested.
      `;

      const result = await model.generateContent([prompt, { inlineData }]);
      const text = result.response.text();
      return JSON.parse(text);
    } catch (error: any) {
      if (error.message && error.message.includes('429') && attempt < maxRetries) {
        console.warn(`Gemini API rate limit hit in OCR. Retrying in 15 seconds... (Attempt ${attempt + 1}/${maxRetries})`);
        await sleep(15000);
        attempt++;
        continue;
      }
      console.error("OCR Analysis failed:", error);
      throw new Error(error.message || 'Internal Server Error');
    }
  }
}

export interface RagExplanation {
  text: string;
  citations: Citation[];      // empty array = no source found, caller must say so
  grounded: boolean;          // false if we had to fall back to ungrounded generation
}

// Limit memory growth and coalesce overlapping requests for the same context.
const explanationCache = new Map<string, RagExplanation>();
const inFlightExplanations = new Map<string, Promise<RagExplanation>>();
const maxCachedExplanations = 128;

function rememberExplanation(key: string, explanation: RagExplanation) {
  if (explanationCache.size >= maxCachedExplanations) {
    const oldestKey = explanationCache.keys().next().value;
    if (oldestKey !== undefined) explanationCache.delete(oldestKey);
  }
  explanationCache.set(key, explanation);
}

/** Reuse work only when the nutrient, age group, and category all match. */
export async function generateRagExplanation(
  nutrientKey: NutrientKey,
  ageGroup: string,
  category: string,
): Promise<RagExplanation> {
  const cacheKey = explanationContextKey(nutrientKey, ageGroup, category);
  const cached = explanationCache.get(cacheKey);
  if (cached) {
    explanationCache.delete(cacheKey);
    explanationCache.set(cacheKey, cached);
    return cached;
  }

  const pending = inFlightExplanations.get(cacheKey);
  if (pending) return pending;

  const request = fetchRagExplanation(nutrientKey, ageGroup, category, cacheKey);
  inFlightExplanations.set(cacheKey, request);
  try {
    return await request;
  } finally {
    inFlightExplanations.delete(cacheKey);
  }
}

async function fetchRagExplanation(
  nutrientKey: NutrientKey,
  ageGroup: string,
  category: string,
  cacheKey: string,
): Promise<RagExplanation> {
  const citations = retrieveCitations(nutrientKey, ageGroup, category || 'all');

  if (citations.length === 0) {
    const fallback: RagExplanation = {
      text: `${nutrientKey} is a factor in this product's score for this age group. A specific supporting guideline citation isn't available yet for this combination.`,
      citations: [],
      grounded: false,
    };
    rememberExplanation(cacheKey, fallback);
    return fallback;
  }

  // Keep cited explanations useful even when running the app without an API key.
  const sourceFallback: RagExplanation = { text: citations[0].passage, citations, grounded: true };
  if (!import.meta.env.VITE_GEMINI_API_KEY) {
    rememberExplanation(cacheKey, sourceFallback);
    return sourceFallback;
  }

  let attempt = 0;
  const maxRetries = 3;

  while (attempt <= maxRetries) {
    try {
      const systemInstruction = `
        You are the NutriGuard-AI Explanation Engine.
        You will be given one or more retrieved guideline passages. Your ONLY job is to
        rephrase what is in those passages into a concise (1-2 sentence), plain-language
        explanation for a parent, specific to the given nutrient and age group.
        Do not add any fact, number, or claim that is not present in the passages below.
        If the passages don't fully cover the age group, say what they do cover rather
        than extrapolating.
      `;

      const model = genAI.getGenerativeModel({ 
        model: "gemini-3.5-flash",
        systemInstruction: systemInstruction
      });

      const passageText = citations
        .map(c => `[${c.source} ${c.year}, ${c.section}]: "${c.passage}"`)
        .join('\n');

      const prompt = `
        Nutrient: "${nutrientKey}"
        Age group: "${ageGroup}"

        Retrieved passages (use ONLY these, rephrased in plain language):
        ${passageText}

        Write the 1-2 sentence explanation now. Do not quote the passages verbatim;
        paraphrase them for a general audience.
      `;

      const result = await model.generateContent(prompt);
      const explanation: RagExplanation = {
        text: result.response.text().trim(),
        citations,
        grounded: true,
      };
      if (!explanation.text) return sourceFallback;
      rememberExplanation(cacheKey, explanation);
      return explanation;
    } catch (error: any) {
      if (error.message && error.message.includes('429') && attempt < maxRetries) {
        console.warn(`Gemini API rate limit hit in RAG. Retrying in 15 seconds... (Attempt ${attempt + 1}/${maxRetries})`);
        await sleep(15000);
        attempt++;
        continue;
      }
      console.error("RAG generation failed:", error);
      return sourceFallback;
    }
  }

  return sourceFallback;
}
