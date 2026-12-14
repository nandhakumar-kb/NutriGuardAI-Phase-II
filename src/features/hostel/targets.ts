// Both planners use the same percentages. An absent target disables only its metric.
type Target = number | null;
export function targetScores(
  goals: { budget: Target; proteinGoal: Target; fibreGoal: Target },
  dish: { cost: number; protein: number; fibre: number },
) {
  function percent(value: number, target: Target, ceiling = false) {
    if (
      target == null ||
      !Number.isFinite(target) ||
      target < 0.01 ||
      !Number.isFinite(value) ||
      value < 0
    )
      return null;
    if (ceiling && value <= target) return 100;
    return 100 * Math.min(1, ceiling ? target / value : value / target);
  }
  const cost = percent(dish.cost, goals.budget, true);
  const protein = percent(dish.protein, goals.proteinGoal);
  const fibre = percent(dish.fibre, goals.fibreGoal);
  const nutrition =
    protein == null || fibre == null ? null : (protein + fibre) / 2;
  return { cost, protein, fibre, nutrition };
}
