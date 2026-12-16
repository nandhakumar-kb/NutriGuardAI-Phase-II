import type { AssistantAnswer } from './answerQuestion';

const labels = {
  ready: 'Ready',
  listening: 'Listening',
  clarifying: 'Needs a detail',
  thinking: 'Reading your question',
  working: 'Working',
  comparing: 'Comparing',
  recommendation: 'Suggested option',
  caution: 'Heads up',
  success: 'Done',
} as const;
export type ChefState = keyof typeof labels;

export function chefStateForAnswer(answer: AssistantAnswer): ChefState {
  if (/I can explain label values, but|I can’t|I don’t have/i.test(answer.text))
    return 'caution';
  if (
    /give me the weight|enter one equal|enter a portion|ask about one nutrient|name another|compare up to two/i.test(
      answer.text,
    )
  )
    return 'clarifying';
  if (answer.action?.url === '/produce' && (answer.details?.length ?? 0) >= 2)
    return 'comparing';
  return 'recommendation';
}

export function ChefExpression({ state }: { state: ChefState }) {
  // Centre the face in each original portrait while keeping the body out of view.
  const left: Record<ChefState, number> = {
    ready: 56, listening: 56, clarifying: 53, thinking: 57, working: 50,
    comparing: 48, recommendation: 57, caution: 55, success: 52,
  };
  return (
    <span className="relative block size-12 shrink-0 overflow-hidden rounded-full bg-emerald-50">
      <img
        src={`/phase-ii/chef/${state}.webp`}
        alt=""
        className="absolute max-w-none"
        style={{
          width: '190%',
          height: 'auto',
          top: '-16%',
          left: '50%',
          transform: `translateX(-${left[state]}%)`,
        }}
      />
      <span className="sr-only" role="status">{labels[state]}</span>
    </span>
  );
}
