import { useId, useState } from 'react';
import { answerLabelQuestion, answerSources, labelQuestions, type LabelQuestion } from '../labelAnswers';
import type { LabelComparisonSnapshot } from '../labelReview';

export function LabelHelp({ slots, grams }: { slots: readonly (LabelComparisonSnapshot | null)[]; grams: number | null }) {
  const id = useId();
  const [question, setQuestion] = useState<LabelQuestion | null>(null);
  const answer = question ? answerLabelQuestion(question, slots, grams) : null;
  return (
    <section aria-labelledby={id} className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3 sm:p-4">
      <h3 id={id} className="font-bold text-slate-900">Ask about these labels</h3>
      <p className="mt-1 text-sm text-slate-700">Choose a question. Answers use the checked labels on this page or linked label guides.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {(Object.entries(labelQuestions) as [LabelQuestion,string][]).map(([key,label]) =>
          <button type="button" key={key} aria-pressed={question === key} onClick={() => setQuestion(key)}
            className="min-h-11 max-w-full rounded-xl border border-emerald-800 px-3 text-left text-sm text-emerald-950 aria-pressed:bg-emerald-100">
            {label}
          </button>
        )}
      </div>
      <div aria-live="polite" className="break-words text-sm text-slate-800">
        {answer && <>
          <p className="mt-3">{answer.text}</p>
          {answer.details && <ul className="mt-2 list-disc space-y-1 pl-5">{answer.details.map(detail => <li key={detail}>{detail}</li>)}</ul>}
          {answer.sources && <ul className="mt-2 space-y-1">{answer.sources.map(key => <li key={key}>
            <a href={answerSources[key].url} target="_blank" rel="noreferrer" className="text-emerald-900 underline">{answerSources[key].name}</a>
          </li>)}</ul>}
        </>}
      </div>
    </section>
  );
}
