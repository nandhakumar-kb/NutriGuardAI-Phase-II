import { comparisonNutrients, foodSource, getComparisonAmounts, type ProduceFood } from './produceScore';

const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export function NutrientComparison({ foods, portionGrams }: { foods: readonly ProduceFood[]; portionGrams: number }) {
  return (
    <section className="mt-5 min-w-0 rounded-2xl border border-slate-200 bg-white p-3 sm:p-5" aria-labelledby="nutrient-comparison">
      <h2 id="nutrient-comparison" className="text-lg font-bold text-slate-950">Nutrients side by side</h2>
      <p className="mt-1 text-sm text-slate-700">Same weight, raw edible portion. Total sugars are part of carbohydrates, not an extra amount to add.</p>
      <table className="mt-3 w-full table-fixed border-collapse text-left text-sm text-slate-800" aria-labelledby="nutrient-comparison">
        <caption className="sr-only">Nutrients per 100 grams and per selected equal portion</caption>
        <thead><tr>
          <th scope="col" className="w-[30%] pb-2 pr-1 align-bottom">Nutrient</th>
          {foods.map(food => <th scope="col" className="break-words px-1 pb-2 align-bottom" key={food.id}>{food.name}</th>)}
        </tr></thead>
        <tbody>
          {comparisonNutrients.map(nutrient => (
            <tr className="border-t border-slate-200" key={nutrient.key}>
              <th scope="row" className="break-words py-2 pr-1 align-top">{nutrient.label}</th>
              {foods.map(food => {
                const { per100g, portion } = getComparisonAmounts(food, nutrient.key, portionGrams);
                return <td className="px-1 py-2 align-top" key={food.id}>
                  {per100g === null ? <span className="text-slate-600">Not available</span> : <>
                    <span className="block">{number.format(per100g)} g / 100 g</span>
                    <span className="block text-xs text-slate-600">{portion === null
                      ? 'Enter 1–1,000 g above'
                      : `${number.format(portion)} g / ${number.format(portionGrams)} g portion`}</span>
                    <a className="mt-1 inline-block text-xs font-semibold text-emerald-800 underline" target="_blank" rel="noreferrer"
                      aria-label={`USDA source for ${nutrient.label.toLowerCase()} in ${food.name}`}
                      href={nutrient.key === 'fibre' ? foodSource(food.id) : food.comparisonSource}>USDA source</a>
                  </>}
                </td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-slate-600">Not available means this pilot has no verified value for that cell, not zero. These amounts are not dietary or medical recommendations.</p>
    </section>
  );
}
