export type Profile = {
  consent: boolean;
  diet: 'any' | 'vegetarian' | 'vegan';
  goal: 'protein' | 'fibre' | 'energy';
  allergies: string[];
  language: 'en' | 'ta';
  age?: number;
  conditions?: string;
  region?: string;
  budget?: number;
  prices?: Record<string, number>; // ₹/kg of edible food as listed
};
export type Nutrients = {
  kcal: number | null;
  protein: number | null;
  carbs: number | null;
  fibre: number | null;
  sugar: number | null;
  addedSugar: number | null;
  fat: number | null;
  saturatedFat: number | null;
  sodium: number | null;
  potassium: number | null;
  calcium: number | null;
  iron: number | null;
  vitaminC: number | null;
};
export type Food = Nutrients & {
  recipe?: boolean;
  region?: string;
  meal?: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'drink';
  variant?: 'home' | 'restaurant' | 'dhaba';
  id: string;
  name: string;
  tamil: string;
  category: string;
  form: string;
  serving: number;
  image: string;
  diet: 'vegan' | 'vegetarian' | 'any';
  aliases: string[];
  allergens: string[];
  source: string;
  date: string;
};
export type Match = { food: Food; allowed: boolean; reason: string; value: number | null };
export type Focus = { nutrient: keyof Nutrients; grams: number };
export type Reply = {
  focus?: Focus;
  intent: string;
  text: string;
  foods: Food[];
  events: string[];
  sources: string[];
};
export type Session = { focus?: Focus; previous?: string[]; plan?: string[]; progress?: number };
// engine.ts re-exports all these types; exports foods:Food[], allergyOptions:string[],
// search(query:string):Food[], match(food:Food,p:Profile):Match, rank(p:Profile):Match[] (allowed only),
// portion(food:Food, grams:number):Nutrients, ask(query:string,p:Profile,session?:Session):Reply,
// week(p:Profile):Food[] (28 sequential Breakfast Lunch Dinner Snack components or []),
// cost(food:Food,p:Profile,grams:number):number|null
