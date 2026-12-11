import { ArrowRight, ExternalLink, MessageCircle, RotateCcw, ScanLine } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  answerAssistantQuestion, assistantSuggestions, type AssistantAnswer, type AssistantResponse,
} from '@/features/assistant/answerQuestion';

import { ChefExpression, chefStateForAnswer } from '@/features/assistant/ChefExpression';

const maxLength = 240;
type Turn = { id: number; question: string; answer: AssistantAnswer };

export function Assistant() {
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [produceContext, setProduceContext] = useState<AssistantResponse['produceContext']>(null);

  const [working, setWorking] = useState(false);
  const raf = useRef<number | undefined>(undefined);
  useEffect(() => () => { if (raf.current !== undefined) cancelAnimationFrame(raf.current); }, []);
  const lastAnswer = turns.at(-1)?.answer;
  const state = working ? 'working' : question.trim() ? 'listening' : lastAnswer ? chefStateForAnswer(lastAnswer) : 'ready';

  function send(raw: string) {
    const query = raw.trim().slice(0, maxLength);
    if (!query || raf.current !== undefined) return;
    setWorking(true);
    raf.current = requestAnimationFrame(() => {
      raf.current = requestAnimationFrame(() => {
        raf.current = undefined;
        setWorking(false);
        respond(query);
      });
    });
  }

  function respond(query: string) {
    const response = answerAssistantQuestion(query, produceContext);
    setProduceContext(response.produceContext);
    setTurns(current => [...current.slice(-7), {
      id: (current.at(-1)?.id ?? 0) + 1, question: query, answer: response.answer,
    }]);
    setQuestion('');
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send(question);
  }

  return (
    <div className="min-h-screen bg-white pb-16">
      <Helmet><title>Food Assistant | NutriGuardAI</title></Helmet>
      <div className="mx-auto w-full max-w-5xl px-4 pt-8 sm:px-6 sm:pt-12">
        <header className="relative grid grid-cols-[1fr_72px] items-center gap-2 overflow-hidden rounded-2xl border border-rose-100 border-l-4 border-l-rose-700 bg-linear-to-r from-rose-50 to-white px-5 py-3 text-slate-950 sm:grid-cols-[1fr_110px] sm:px-7">
          <div><p className="flex items-center gap-2 text-xs font-semibold text-rose-800">
            <MessageCircle className="size-4" aria-hidden="true" /> FOOD ASSISTANT
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">Ask Chef Leaf</h1>
          <p className="mt-1 text-sm text-slate-700">Labels · Produce · Shopping</p></div><ChefExpression state={state} />
        </header>

        <section className="mt-5 min-w-0 rounded-3xl border border-emerald-200 bg-white p-4 sm:p-6" aria-labelledby="food-chat">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="food-chat" className="text-xl font-bold text-emerald-950">Food chat</h2>
            {turns.length > 0 && <button
              type="button"
              disabled={working} onClick={() => { setTurns([]); setQuestion(''); setProduceContext(null); }}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-emerald-900 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-800"
            >
              <RotateCcw className="size-4" aria-hidden="true" /> Clear chat
            </button>}
          </div>
          <p className="mt-1 text-sm text-slate-700">App data and linked sources · Not medical advice</p>

          <div className="mt-4 space-y-4" role="log" aria-live="polite" aria-relevant="additions" aria-label="Food chat messages">
            {turns.map(({ id, question: prompt, answer }) => (
              <div key={id} className="min-w-0 space-y-2">
                <p className="ml-auto w-fit max-w-[94%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-emerald-100 px-4 py-2 text-sm font-semibold break-words text-emerald-950">
                  <span className="sr-only">You: </span>{prompt}
                </p>
                <div className="max-w-[96%] rounded-2xl rounded-bl-sm border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed break-words text-slate-900">
                  <p><span className="sr-only">NutriGuardAI: </span>{answer.text}</p>
                  {answer.details?.length ? <ul className="mt-2 list-disc space-y-1 pl-5">
                    {answer.details.map(detail => <li key={detail}>{detail}</li>)}
                  </ul> : null}
                  {answer.sources?.length ? <ul className="mt-2 flex flex-wrap gap-x-4">
                    {answer.sources.map(source => <li key={source.name}>
                      <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold text-emerald-900 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-emerald-800">
                        {source.name} <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                    </li>)}
                  </ul> : null}
                  {answer.action && <Link to={answer.action.url} className="mt-1 inline-flex min-h-11 items-center gap-1 font-bold text-emerald-900 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-emerald-800">
                    {answer.action.name} <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={submit} className="mt-5" aria-label="Ask the Food Assistant">
            <label htmlFor="food-question" className="text-sm font-bold text-emerald-950">Your question</label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                id="food-question"
                name="question"
                value={question}
                onChange={event => setQuestion(event.target.value)}
                maxLength={maxLength}
                placeholder="e.g. How much fibre is in 80 g of pear?"
                autoComplete="off"
                readOnly={working}
                className="min-h-12 min-w-0 flex-1 rounded-xl border border-slate-400 px-3 text-base text-slate-900 placeholder:text-slate-600 focus:outline-2 focus:outline-emerald-800"
                aria-describedby="food-question-privacy"
              />
              <button type="submit" disabled={working || !question.trim()} className="min-h-12 rounded-xl bg-emerald-800 px-6 text-sm font-bold text-white hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 disabled:bg-slate-200 disabled:text-slate-700">
                Ask
              </button>
            </div>
            <p id="food-question-privacy" className="mt-2 text-xs leading-relaxed text-slate-700">Session only · Don’t enter personal or health details.</p>
          </form>

          <div className="mt-5">
            <p className="text-sm font-semibold text-emerald-950">Try a question</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {assistantSuggestions.map(suggestion => <button
                type="button" disabled={working} key={suggestion} onClick={() => send(suggestion)}
                className="min-h-11 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-left text-sm font-semibold text-emerald-950 hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-emerald-800"
              >{suggestion}</button>)}
            </div>
          </div>
        </section>

        <aside className="mt-5 rounded-2xl border border-emerald-200 bg-white p-4 text-sm leading-relaxed text-slate-800">
          <h2 className="flex items-center gap-2 font-bold text-emerald-950"><ScanLine className="size-4" aria-hidden="true" /> Comparing your own packages?</h2>
          <p className="mt-2">Use the answers beside the label comparison.</p>
          <Link to="/scan" className="mt-1 inline-flex min-h-11 items-center gap-2 font-bold text-emerald-900 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-emerald-800">Open label check <ArrowRight className="size-4" aria-hidden="true" /></Link>
        </aside>
      </div>
    </div>
  );
}
