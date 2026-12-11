import type { AssistantAnswer } from './answerQuestion';

const labels = {
  ready:'Ready', listening:'Listening', clarifying:'Needs a detail', thinking:'Reading your question',
  working:'Working', comparing:'Comparing', recommendation:'Suggested option', caution:'Heads up', success:'Done',
} as const;
export type ChefState = keyof typeof labels;

export function chefStateForAnswer(answer: AssistantAnswer): ChefState {
  if (/I can explain label values, but|I can’t|I don’t have/i.test(answer.text)) return 'caution';
  if (/give me the weight|enter one equal|enter a portion|ask about one nutrient|name another|compare up to two/i.test(answer.text)) return 'clarifying';
  if (answer.action?.url === '/produce' && (answer.details?.length ?? 0) >= 2) return 'comparing';
  return 'recommendation';
}

export function ChefExpression({state}: {state:ChefState}) {
  return <div className="min-w-16 shrink-0 text-center">
    <img src={`/phase-ii/chef/${state}.webp`} width="72" height="72" className="mx-auto size-[72px] object-contain sm:size-24" alt="" />
    <span className="block text-xs font-semibold text-emerald-900" role="status">{labels[state]}</span>
  </div>;
}
