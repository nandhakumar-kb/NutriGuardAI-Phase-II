import type { ProduceFood } from './produceScore';

// USDA FoodData Central, SR Legacy. Values per 100 g, raw edible portion.
export const produceFoods: readonly ProduceFood[] = [
  {
    "id": 171688,
    "name": "Apple (with skin)",
    "description": "Apples, raw, with skin (Includes foods for USDA's Food Distribution Program)",
    "kind": "Fruit",
    "basis": "raw-100g",
    "fibre": 2.4,
    "vitaminC": 4.6
  },
  {
    "id": 173944,
    "name": "Banana",
    "description": "Bananas, raw",
    "kind": "Fruit",
    "basis": "raw-100g",
    "fibre": 2.6,
    "vitaminC": 8.7
  },
  {
    "id": 169097,
    "name": "Orange",
    "description": "Oranges, raw, all commercial varieties",
    "kind": "Fruit",
    "basis": "raw-100g",
    "fibre": 2.4,
    "vitaminC": 53.2,
    "carbohydrates": 11.75,
    "totalSugars": 9.35,
    "comparisonSource": "https://www.ars.usda.gov/ARSUserFiles/80400535/Data/SR/SR28/reports/sr28fg09.pdf#page=599"
  },
  {
    "id": 173044,
    "name": "Common guava",
    "description": "Guavas, common, raw",
    "kind": "Fruit",
    "basis": "raw-100g",
    "fibre": 5.4,
    "vitaminC": 228
  },
  {
    "id": 169910,
    "name": "Mango",
    "description": "Mangos, raw",
    "kind": "Fruit",
    "basis": "raw-100g",
    "fibre": 1.6,
    "vitaminC": 36.4
  },
  {
    "id": 169118,
    "name": "Pear",
    "description": "Pears, raw",
    "kind": "Fruit",
    "basis": "raw-100g",
    "fibre": 3.1,
    "vitaminC": 4.3,
    "carbohydrates": 15.23,
    "totalSugars": 9.75,
    "comparisonSource": "https://www.ars.usda.gov/ARSUserFiles/80400535/Data/SR/SR28/reports/sr28fg09.pdf#page=707"
  },
  {
    "id": 170393,
    "name": "Carrot",
    "description": "Carrots, raw",
    "kind": "Vegetable",
    "basis": "raw-100g",
    "fibre": 2.8,
    "vitaminC": 5.9
  },
  {
    "id": 170379,
    "name": "Broccoli",
    "description": "Broccoli, raw",
    "kind": "Vegetable",
    "basis": "raw-100g",
    "fibre": 2.6,
    "vitaminC": 89.2
  },
  {
    "id": 168462,
    "name": "Spinach",
    "description": "Spinach, raw",
    "kind": "Vegetable",
    "basis": "raw-100g",
    "fibre": 2.2,
    "vitaminC": 28.1
  },
  {
    "id": 170457,
    "name": "Tomato",
    "description": "Tomatoes, red, ripe, raw, year round average",
    "kind": "Vegetable",
    "basis": "raw-100g",
    "fibre": 1.2,
    "vitaminC": 13.7
  },
  {
    "id": 168409,
    "name": "Cucumber (with peel)",
    "description": "Cucumber, with peel, raw",
    "kind": "Vegetable",
    "basis": "raw-100g",
    "fibre": 0.5,
    "vitaminC": 2.8
  }
];
