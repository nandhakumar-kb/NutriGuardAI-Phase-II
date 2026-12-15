import type { AssistantAnswer } from './answerQuestion';
import { calculate, prices, coverage } from '../../campus/model';

const market = { name: 'Open Market', url: '/workspace?stage=market' };
const menu = {
  name: 'Check sample calculations',
  url: '/workspace?tool=kpr&view=scores',
};
const money = (value: number) => '₹' + value.toFixed(2);

export function supplyAnswer(q: string): AssistantAnswer | undefined {
  const pair = q.match(
    /^(\d+(?:\.\d+)?)\s*kg booked[, ]+(\d+(?:\.\d+)?)\s*kg accepted[?.! ]*$/,
  );
  if (pair) {
    const delta = Math.round((Number(pair[1]) - Number(pair[2])) * 1000) / 1000;
    return {
      text:
        delta === 0
          ? 'Accepted weight matches the booking.'
          : Math.abs(delta) +
            ' kg ' +
            (delta > 0
              ? 'short of the booking. Check stock before requesting a top-up.'
              : 'above the booking. Check the extra quantity separately.'),
      action: market,
    };
  }
  if (/\b(?:kpr(?:iet)?|hostel menu|campus menu)\b/.test(q)) {
    const week = Number(q.match(/week\s*([123])\b/)?.[1] ?? 1);
    const a = calculate(week - 1, prices),
      b = calculate(week - 1, prices, true);
    const days = [
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
      'saturday',
      'sunday',
    ];
    const meals = ['breakfast', 'lunch', 'snack', 'dinner'];
    const day = days.findIndex((d) => q.includes(d)),
      meal = meals.findIndex((m) => q.includes(m));
    const pick = (list: typeof a) =>
      list.filter(
        (_, i) =>
          (day < 0 || Math.floor(i / 4) === day) &&
          (meal < 0 || i % 4 === meal),
      );
    const total = (list: typeof a) =>
      pick(list).reduce((s, r) => s + r.cost, 0);
    const intro =
      'KPRIET Week ' + week + ' example · default portions and prices. ';
    if (/health|score|nutrition|fibre|coverage/.test(q)) {
      const l = coverage(a),
        r = coverage(b);
      return {
        text:
          intro +
          'Whole week, current → proposed. Fruit and vegetable coverage ' +
          l.produce.toFixed(2) +
          '% → ' +
          r.produce.toFixed(2) +
          '%. Overall health is ungraded.',
        details: [
          'Protein and fibre fit ' +
            l.nutrition?.toFixed(2) +
            '% → ' +
            r.nutrition?.toFixed(2) +
            '%.',
          'Budget fit ' +
            l.budget?.toFixed(2) +
            '% → ' +
            r.budget?.toFixed(2) +
            '%.',
        ],
        action: menu,
      };
    }
    const daily = day < 0 && /daily|per day|a day/.test(q);
    const count = daily ? 7 : 1;
    return {
      text:
        intro +
        (day >= 0 ? days[day] : daily ? 'Daily average' : 'Week total') +
        ' · ' +
        (meals[meal] ?? 'all meals') +
        ' per student. Current ' +
        money(total(a) / count) +
        ', proposed ' +
        money(total(b) / count) +
        '.',
      details: pick(a).length === 1 ? [pick(a)[0].title] : undefined,
      action: menu,
    };
  }
  if (
    /\b(?:bookings?|booked|quote|farmer|crop|harvest|delivery|top-up|accepted|shortage|fixed price)\b/.test(
      q,
    )
  )
    return {
      text: 'List a crop, then send a quote. Confirming a booking records the agreed rate on this device. Only accepted deliveries count in the kitchen. For a gap check, type “20 kg booked, 15 kg accepted”.',
      action: market,
    };
  if (/\b(?:waste|leftovers|servings)\b/.test(q))
    return {
      text: 'In Review, record servings and shortages, then weigh edible food left in pans and on plates separately. Add both weights for total edible waste.',
      action: { name: 'Open Review', url: '/workspace?stage=review' },
    };
  if (/budget (?:fit|score)|nutrition score|health score/.test(q))
    return {
      text: 'Budget fit is 100% within budget. Above budget it is 100 × limit ÷ cost. Protein and fibre fit averages the two percentages of target reached, each capped at 100%. Overall health is ungraded.',
      action: menu,
    };
  if (/^(hi|hello|hey|help)[!.? ]*$/.test(q))
    return {
      text: 'Hi! Ask about a KPRIET meal cost, a farmer quote or the fibre in two fruits.',
    };
}
