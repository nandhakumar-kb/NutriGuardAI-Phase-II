import { scoreParts } from '../chain/plan';
// Menu names and service times transcribed from the user's weekly table.
// Unit prices, preparation yields, recipes and nutrient coefficients are editable
// classroom assumptions, not institutional records or a validated food dataset.
// Price per purchased kg, usable %, then kcal/protein/fibre/carbohydrate/fat per 100 edible g.
export const inputs = {
  Rice: [50, 100, 360, 7, 1, 79, 0.6],
  Dal: [110, 100, 340, 24, 11, 60, 1.5],
  Urad: [135, 100, 341, 25, 18, 59, 1.6],
  Wheat: [45, 100, 340, 12, 10, 72, 2],
  Rava: [55, 100, 360, 12, 4, 73, 1],
  Maida: [42, 100, 364, 10, 3, 76, 1],
  Chickpea: [90, 100, 364, 19, 17, 61, 6],
  Peanut: [120, 100, 567, 26, 8, 16, 49],
  Pori: [75, 100, 390, 7, 1, 86, 1],
  Tomato: [30, 90, 18, 0.9, 1.2, 3.9, 0.2],
  Onion: [40, 90, 40, 1.1, 1.7, 9, 0.1],
  Carrot: [36, 90, 40, 1, 3, 10, 0.2],
  Beans: [60, 80, 30, 2, 3, 7, 0.2],
  Cabbage: [32, 85, 25, 1.3, 2.5, 6, 0.1],
  Potato: [32, 88, 77, 2, 2, 17, 0.1],
  Spinach: [45, 75, 23, 3, 2.2, 4, 0.4],
  Beetroot: [36, 85, 43, 1.6, 2.8, 10, 0.2],
  Mushroom: [160, 95, 22, 3, 1, 3, 0.3],
  Cauliflower: [48, 70, 25, 2, 2, 5, 0.3],
  Coconut: [130, 100, 354, 3, 9, 15, 33],
  Oil: [150, 100, 884, 0, 0, 0, 100],
  Sugar: [48, 100, 400, 0, 0, 100, 0],
  Milk: [55, 100, 61, 3.2, 0, 5, 3.3],
  Curd: [65, 100, 60, 3.4, 0, 5, 3],
  Paneer: [350, 100, 265, 18, 0, 2, 21],
  Egg: [120, 88, 143, 12.6, 0, 1, 10],
  Chicken: [220, 75, 165, 25, 0, 0, 7],
  Fish: [220, 65, 125, 20, 0, 0, 5],
  Banana: [30, 70, 89, 1, 2.6, 23, 0.3],
  Guava: [60, 95, 68, 2.6, 5.4, 14, 1],
  Appalam: [160, 100, 360, 16, 6, 64, 4],
  Jam: [145, 100, 260, 0, 1, 65, 0],
  Chips: [220, 100, 536, 7, 4, 53, 35],
  Puff: [165, 100, 335, 6, 2, 34, 20],
  Bun: [120, 100, 300, 7, 2, 52, 7],
  Biscuit: [150, 100, 465, 7, 3, 72, 17],
  Noodles: [160, 100, 450, 9, 3, 62, 19],
  Bread: [85, 100, 265, 9, 3, 49, 3],
};
export type Item = keyof typeof inputs;
type Recipe = Partial<Record<Item, number>>;
type Slot = [string, Recipe];
export const times = [
  '7:30–9:00 am',
  '12:30–1:45 pm',
  '4:30–5:30 pm',
  '7:30–8:45 pm',
];
const base = { Tomato: 25, Onion: 25, Oil: 9 },
  lunch = { ...base, Rice: 110, Appalam: 10 },
  tea = { Milk: 70, Sugar: 8 };
export const sunday: Slot[] = [
  [
    'Chicken & veg biryani, onion raita',
    { ...base, Rice: 120, Chicken: 80, Carrot: 25, Curd: 60 },
  ],
  [
    'Steamed rice, chicken & veg gravy, pacha puli rasam',
    { ...base, Rice: 115, Chicken: 80, Carrot: 35, Potato: 30 },
  ],
  [
    'Steamed rice, fish fry, fish gravy, pacha puli rasam',
    { ...base, Rice: 115, Fish: 110, Oil: 16 },
  ],
];
export const menu: Slot[] = [
  [
    'Idli, sambar, coconut chutney, samba rava upma & kesari',
    {
      Rice: 55,
      Urad: 15,
      Dal: 15,
      Coconut: 15,
      Rava: 40,
      Sugar: 12,
      Oil: 8,
      Tomato: 20,
      Onion: 15,
    },
  ],
  [
    'Steamed rice, potato poriyal, vathal/puli kulambu, tomato rasam, fryums',
    { ...lunch, Potato: 90, Tomato: 45 },
  ],
  [
    'Masala sundal (30 g), elaichi tea & milk',
    { ...tea, Chickpea: 15, Coconut: 3 },
  ],
  [
    'Chapathi, kushka, paneer veg makhni gravy, jam',
    { ...base, Wheat: 70, Rice: 55, Paneer: 55, Carrot: 20, Milk: 20, Jam: 15 },
  ],
  [
    'Pongal & vada, sambar, coconut chutney, kichadi',
    { ...base, Rice: 60, Dal: 30, Urad: 20, Rava: 30, Coconut: 15, Oil: 14 },
  ],
  [
    'Steamed rice, carrot–beans–cabbage poriyal, moong dal, pepper rasam, appalam',
    { ...lunch, Carrot: 30, Beans: 30, Cabbage: 30, Dal: 35 },
  ],
  ['Boiled peanuts (30 g), tea & milk', { ...tea, Peanut: 25 }],
  [
    'Variety rice, boiled egg (1), veg kuruma, potato chips',
    {
      ...base,
      Rice: 105,
      Egg: 50,
      Potato: 45,
      Carrot: 30,
      Coconut: 10,
      Chips: 15,
    },
  ],
  [
    'Dosa, gothsu, kara chutney, white semiya',
    { ...base, Rice: 70, Urad: 20, Rava: 40, Tomato: 40 },
  ],
  [
    'Steamed rice, carrot–beans–cabbage kadambam, veg sambar, garlic rasam, fryums',
    { ...lunch, Carrot: 30, Beans: 30, Cabbage: 30, Dal: 25 },
  ],
  ['Masala pori (25 g) or bonda, elaichi tea & milk', { ...tea, Pori: 25 }],
  [
    'Parotta, chicken & mushroom gravy, banana (1)',
    { ...base, Maida: 110, Chicken: 75, Mushroom: 35, Banana: 100, Oil: 18 },
  ],
  [
    'Idli, thokku, coconut chutney, tomato semiya',
    { ...base, Rice: 60, Urad: 15, Rava: 40, Tomato: 40, Coconut: 15 },
  ],
  [
    'Steamed rice, keerai kootu, thattapayiru kulambu, lemon rasam, appalam',
    { ...lunch, Spinach: 70, Dal: 20, Chickpea: 25 },
  ],
  ['Veg puff (1), tea & milk', { ...tea, Puff: 80 }],
  [
    'Wheat dosa, tamarind rice, tomato sambar & chutney, pickle',
    { ...base, Wheat: 65, Rice: 55, Dal: 20, Tomato: 45, Coconut: 10 },
  ],
  [
    'Dosa, tomato gravy, garlic chutney, rava upma, idiyappam (1 for boys)',
    { ...base, Rice: 80, Urad: 18, Rava: 30, Tomato: 50 },
  ],
  [
    'Kushka & steamed rice, grilled chicken & cauliflower 65, plain kuruma, pacha puli rasam, appalam & sweet payasam',
    {
      ...lunch,
      Rice: 120,
      Chicken: 80,
      Cauliflower: 50,
      Milk: 60,
      Sugar: 15,
      Coconut: 10,
      Oil: 15,
    },
  ],
  ['Masala peanuts (30 g), ginger tea & milk', { ...tea, Peanut: 30 }],
  [
    'Mushroom biryani, onion raita, boiled egg (1), idiyappam (1 for girls)',
    { ...base, Rice: 120, Mushroom: 65, Curd: 60, Egg: 50 },
  ],
  [
    'Onion uthappam, sambar, beetroot chutney, kushka',
    { ...base, Rice: 100, Urad: 18, Onion: 45, Beetroot: 35, Dal: 15 },
  ],
  [
    'Steamed rice, beetroot poriyal, mixed sambar, paruppu rasam, appalam',
    { ...lunch, Beetroot: 80, Dal: 30, Carrot: 15 },
  ],
  ['Coconut bun (1), tea & milk', { ...tea, Bun: 75 }],
  [
    'Chapathi, mixed veg gravy, jam',
    {
      ...base,
      Wheat: 110,
      Carrot: 30,
      Beans: 30,
      Potato: 35,
      Coconut: 10,
      Jam: 15,
    },
  ],
  [
    'Maggi, chana masala, “full boil” (as printed), bread toast',
    { ...base, Noodles: 70, Chickpea: 35, Bread: 40 },
  ],
  sunday[0],
  ['Biscuits (1 pack), tea & milk', { ...tea, Biscuit: 50 }],
  [
    'Arisi paruppu sadam or dosa, curd/sambar, thuvaiyal/chutney',
    { ...base, Rice: 90, Dal: 30, Curd: 50, Coconut: 10 },
  ],
];
// Controlled proposals replace equal edible mass, subject to kitchen approval.
export const changes: Record<number, Slot> = {
  3: [
    'Chapathi, kushka, chickpea and vegetable gravy, jam',
    {
      ...base,
      Wheat: 70,
      Rice: 55,
      Chickpea: 55,
      Carrot: 20,
      Milk: 20,
      Jam: 15,
    },
  ],
  14: [
    'Guava (55 g), roasted gram (25 g), tea & milk',
    { ...tea, Guava: 55, Chickpea: 25 },
  ],
  22: [
    'Guava (50 g), roasted gram (25 g), tea & milk',
    { ...tea, Guava: 50, Chickpea: 25 },
  ],
};
export const items = Object.keys(inputs) as Item[];
export type Prices = Record<Item, number>;
export const prices = Object.fromEntries(
  items.map((i) => [i, inputs[i][0]]),
) as Prices;
export const goals = [
  [20, 12, 6],
  [30, 20, 8],
  [10, 4, 4],
  [28, 18, 8],
];
export function calculate(rotation: number, rate: Prices, alt = false) {
  return menu.map((entry, i) => {
    const [title, recipe] =
      i === 25 ? sunday[rotation] : alt && changes[i] ? changes[i] : entry;
    let cost = 0,
      kcal = 0,
      protein = 0,
      fibre = 0,
      carbs = 0,
      fat = 0,
      grams = 0;
    for (const key of Object.keys(recipe) as Item[]) {
      const g = recipe[key]!,
        [, yieldPct, k, p, f, c, a] = inputs[key];
      cost += (g * rate[key]) / (10 * yieldPct);
      kcal += (g * k) / 100;
      protein += (g * p) / 100;
      fibre += (g * f) / 100;
      carbs += (g * c) / 100;
      fat += (g * a) / 100;
      grams += g;
    }
    const [budget, proteinGoal, fibreGoal] = goals[i % 4];
    const points = scoreParts(
      { budget, proteinGoal, fibreGoal },
      { cost, protein, fibre },
    );
    return {
      title,
      recipe,
      cost,
      kcal,
      protein,
      fibre,
      carbs,
      fat,
      grams,
      points,
    };
  });
}

// Only count the produce represented in these classroom recipes.
const vegetables: Item[] = [
  'Tomato',
  'Onion',
  'Carrot',
  'Beans',
  'Cabbage',
  'Spinach',
  'Beetroot',
  'Cauliflower',
  'Mushroom',
];
const fruits: Item[] = ['Banana', 'Guava'];
export function coverage(rows: ReturnType<typeof calculate>) {
  if (!rows.length || rows.length % 4) throw new Error('Select complete days');
  const days = rows.length / 4;
  const grams = (keys: Item[]) =>
    rows.reduce(
      (s, r) => s + keys.reduce((g, k) => g + (r.recipe[k] ?? 0), 0),
      0,
    );
  const fruit = grams(fruits),
    veg = grams(vegetables);
  function mean(key: keyof (typeof rows)[number]['points']) {
    let sum = 0;
    for (const row of rows) {
      const n = row.points[key];
      if (n == null) return null;
      sum += n;
    }
    return sum / rows.length;
  }
  return {
    fruit,
    veg,
    fruitPct: fruit / days,
    vegPct: veg / (4 * days),
    produce: (fruit + veg) / (5 * days),
    nutrition: mean('nutrition'),
    protein: mean('protein'),
    fibre: mean('fibre'),
    budget: mean('cost'),
  };
}
