import { ArrowRight, ExternalLink, MessageCircle, RotateCcw, ScanLine } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  answerAssistantQuestion, assistantSuggestions, type AssistantAnswer, type AssistantResponse,
} from '@/features/assistant/answerQuestion';

const maxLength = 240;
type Turn = { id: number; question: string; answer: AssistantAnswer };

export function Assistant() {
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [produceContext, setProduceContext] = useState<AssistantResponse['produceContext']>(null);

  function send(raw: string) {
    const query = raw.trim().slice(0, maxLength);
    if (!query) return;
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
    <div className="min-h-screen bg-[#fffdf8] pb-16">
      <Helmet><title>Food Assistant | NutriGuardAI</title></Helmet>
      <div className="mx-auto w-full max-w-5xl px-4 pt-8 sm:px-6 sm:pt-12">
        <header className="rounded-3xl border border-emerald-900 bg-emerald-950 p-6 text-white sm:p-9">
          <p className="flex items-center gap-2 text-sm font-semibold text-emerald-100">
            <MessageCircle className="size-4" aria-hidden="true" /> NutriGuardAI · Food Assistant
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">Ask a food question</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-emerald-50 sm:text-base">Understand a label, compare two fruits or vegetables, or find the right tool for your weekly shop.</p>
        </header>

        <section className="mt-5 min-w-0 rounded-3xl border border-emerald-200 bg-white p-4 sm:p-6" aria-labelledby="food-chat">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="food-chat" className="text-xl font-bold text-emerald-950">Food chat</h2>
            {turns.length > 0 && <button
              type="button"
              onClick={() => { setTurns([]); setQuestion(''); setProduceContext(null); }}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-emerald-900 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-800"
            >
              <RotateCcw className="size-4" aria-hidden="true" /> Clear chat
            </button>}
          </div>
          <p className="mt-1 text-sm text-slate-700">Answers come from this app’s data and linked sources. This is not a general AI chatbot.</p>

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
                className="min-h-12 min-w-0 flex-1 rounded-xl border border-slate-400 px-3 text-base text-slate-900 placeholder:text-slate-600 focus:outline-2 focus:outline-emerald-800"
                aria-describedby="food-question-privacy"
              />
              <button type="submit" disabled={!question.trim()} className="min-h-12 rounded-xl bg-emerald-800 px-6 text-sm font-bold text-white hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 disabled:bg-slate-200 disabled:text-slate-700">
                Ask
              </button>
            </div>
            <p id="food-question-privacy" className="mt-2 text-xs leading-relaxed text-slate-700">Chat stays on this page and clears when you leave or reload. Don’t enter health or personal details.</p>
          </form>

          <div className="mt-5">
            <p className="text-sm font-semibold text-emerald-950">Try a question</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {assistantSuggestions.map(suggestion => <button
                type="button" key={suggestion} onClick={() => send(suggestion)}
                className="min-h-11 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-left text-sm font-semibold text-emerald-950 hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-emerald-800"
              >{suggestion}</button>)}
            </div>
          </div>
        </section>

        <aside className="mt-5 rounded-2xl border border-emerald-200 bg-white p-4 text-sm leading-relaxed text-slate-800">
          <h2 className="flex items-center gap-2 font-bold text-emerald-950"><ScanLine className="size-4" aria-hidden="true" /> Comparing your own packages?</h2>
          <p className="mt-2">Check two labels on the Scan page. Their values aren’t carried into this chat, so use the live answers beside the comparison.</p>
          <Link to="/scan" className="mt-1 inline-flex min-h-11 items-center gap-2 font-bold text-emerald-900 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-emerald-800">Open label check <ArrowRight className="size-4" aria-hidden="true" /></Link>
        </aside>
      </div>
    </div>
  );
}
