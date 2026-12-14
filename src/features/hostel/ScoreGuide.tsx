export const plateSource =
  'https://nin.res.in/downloads/My%20plate%20for%20the%20day-english-09-10-2023.pdf#page=3';
export function ScoreGuide() {
  return (
    <>
      <p>
        Protein and fibre each use 100 × grams per plate ÷ target grams, capped
        at 100. The nutrition indicator averages these two percentages. It
        cannot grade overall health. Sodium, saturated fat, added sugar and
        micronutrients are incomplete.
      </p>
      <p>
        Budget fit is 100 within the limit, including a known zero cost.
        Otherwise it is 100 × budget ÷ cost. Ingredient cost sums edible grams ×
        ₹/kg ÷ (10 × usable yield in percent). A cheaper plate earns no extra
        nutrition points.
      </p>
      <p>
        These formulas and meal targets are project choices. See{' '}
        <a
          className="underline"
          href="https://www.who.int/news-room/fact-sheets/detail/healthy-diet"
        >
          WHO dietary guidance
        </a>{' '}
        and the{' '}
        <a
          className="underline"
          href="https://github.com/nandhakumar-kb/NutriGuardAI-Phase-II/blob/main/src/features/hostel/targets.ts"
        >
          calculation code
        </a>
        .
      </p>
    </>
  );
}
