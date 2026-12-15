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
  const concerned = state === 'caution' || state === 'clarifying';
  const busy = state === 'thinking' || state === 'working';
  const curious = state === 'listening' || state === 'comparing';
  return (
    <span className="relative block size-12 shrink-0">
      <svg viewBox="0 0 80 80" aria-hidden="true" className="size-full">
        <g
          stroke="#104736"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <path
            fill="#89c846"
            d="M10 46C3 19 71 13 70 46L76 59 62 58 64 70 48 65 20 70 20 60 5 61Z"
          />
          <ellipse cx="40" cy="48" rx="26" ry="24" fill="#ffe0bb" />
          <path
            fill="#81b733"
            d="M13 47Q15 22 65 27L67 44 51 33 48 41 41 34Q34 44 28 44L30 37Z"
          />
          <path
            fill="white"
            d="M18 31C0 27 7 5 26 10 33 -2 51 1 55 10 75 4 79 28 62 31L62 34Q40 28 18 34Z"
          />
          <path fill="#8fc83c" d="M36 25Q31 13 50 12Q49 25 36 25Z" />
          <g stroke="none" fill="#f29880">
            <ellipse cx="23" cy="57" rx="5" ry="3" />
            <ellipse cx="57" cy="57" rx="5" ry="3" />
          </g>
          {busy ? (
            <path d="M24 50h9m14 0h9" />
          ) : (
            <g fill="#163b30" transform={curious ? 'translate(1 -2)' : ''}>
              {[29, 51].map((x) => (
                <g key={x}>
                  <ellipse cx={x} cy="50" rx="3" ry={curious ? 5 : 4} />
                  <circle
                    cx={x + 1}
                    cy="48"
                    r="1.6"
                    stroke="none"
                    fill="white"
                  />
                </g>
              ))}
            </g>
          )}
          {concerned && <path d="M24 44l8 -3m16 0l8 3" fill="none" />}
          {curious || busy ? (
            <circle cx="40" cy="60" r="3" fill="#a23549" />
          ) : (
            <path
              fill={concerned ? 'none' : '#d56568'}
              d={concerned ? 'M35 62q5 -5 10 0' : 'M33 58Q40 69 47 58Z'}
            />
          )}
        </g>
      </svg>
      <span className="sr-only" role="status">
        {labels[state]}
      </span>
    </span>
  );
}
