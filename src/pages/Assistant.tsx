import { Apple, ArrowRight, CalendarDays, ExternalLink, MessageCircle, RotateCcw, ScanLine, Tag, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { answerAssistantQuestion, assistantSuggestions, type AssistantAnswer, type AssistantResponse } from '@/features/assistant/answerQuestion';
import { ChefExpression, chefStateForAnswer } from '@/features/assistant/ChefExpression';

const maxLength = 240;
type Turn = { id:number; question:string; answer:AssistantAnswer };
const promptCards = [
  { label:'Compare two fruits', hint:'Fibre in orange vs pear', icon:Apple },
  { label:'Understand sugar', hint:'Total vs added sugars', icon:Tag },
  { label:'Compare my labels', hint:'Find the lower-sugar option', icon:ScanLine },
  { label:'Plan my meals', hint:'Ideas for this week', icon:CalendarDays },
];

export function FloatingChef() {
  const location = useLocation();
  const navigate = useNavigate();
  const open = new URLSearchParams(location.search).get('chef') === '1';
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const lastReply = useRef<HTMLDivElement>(null);
  const raf = useRef<number | undefined>(undefined);
  const [question,setQuestion] = useState('');
  const [turns,setTurns] = useState<Turn[]>([]);
  const [produceContext,setProduceContext] = useState<AssistantResponse['produceContext']>(null);
  const [working,setWorking] = useState(false);
  const lastAnswer = turns.at(-1)?.answer;
  const state = working ? 'working' : question.trim() ? 'listening' : lastAnswer ? chefStateForAnswer(lastAnswer) : 'ready';

  function changeOpen(next:boolean) {
    const search = new URLSearchParams(location.search);
    if(next) search.set('chef','1'); else search.delete('chef');
    navigate({pathname:location.pathname,search:search.toString(),hash:location.hash},{replace:true, preventScrollReset:true});
  }

  useEffect(() => {
    const node=dialog.current;
    if (!node) return;
    if(open && !node.open) {
      node.showModal();
      heading.current?.focus({preventScroll:true});
    } else if(!open && node.open) {
      node.close();
      trigger.current?.focus({preventScroll:true});
    }
  },[open]);
  useEffect(() => () => { if(raf.current !== undefined) cancelAnimationFrame(raf.current); },[]);
  useEffect(() => {
    if(open && turns.length && lastReply.current) lastReply.current.scrollIntoView({block:'nearest'});
  },[turns,open]);

  function send(raw:string) {
    const query=raw.trim().slice(0,maxLength);
    if(!query || raf.current!==undefined) return;
    setWorking(true);
    raf.current=requestAnimationFrame(() => {
      raf.current=requestAnimationFrame(() => {
        raf.current=undefined;
        const response=answerAssistantQuestion(query,produceContext);
        setProduceContext(response.produceContext);
        setTurns(current=>[...current.slice(-7),{id:(current.at(-1)?.id??0)+1,question:query,answer:response.answer}]);
        setQuestion('');
        setWorking(false);
      });
    });
  }
  function submit(event:FormEvent<HTMLFormElement>) {event.preventDefault(); send(question);}

  return <>
    <button type="button" ref={trigger} onClick={()=>changeOpen(true)} aria-label="Open Chef Leaf" aria-haspopup="dialog" aria-expanded={open} aria-controls="chef-leaf-panel"
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 z-40 inline-flex h-14 items-center gap-1 rounded-full border border-emerald-700 bg-emerald-950 pr-3 pl-1.5 text-sm font-bold text-white shadow-[0_6px_22px_#06382855] hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 sm:right-6">
      <img src="/phase-ii/chef/ready.webp" alt="" width="44" height="44" className="size-11 rounded-full bg-emerald-50 object-contain"/>
      <span>Chef Leaf</span><MessageCircle aria-hidden="true" className="size-4" />
    </button>

    <dialog id="chef-leaf-panel" ref={dialog} aria-labelledby="chef-leaf-heading"
      onCancel={event=>{event.preventDefault(); changeOpen(false);}}
      onClick={event=>{if(event.target===event.currentTarget) changeOpen(false);}}
      className="fixed top-auto right-2 bottom-2 left-2 m-0 max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-none overflow-hidden rounded-3xl border border-emerald-100 bg-white p-0 text-slate-950 shadow-2xl backdrop:bg-slate-950/40 sm:right-6 sm:bottom-6 sm:left-auto sm:w-[min(700px,calc(100%-3rem))] sm:max-h-[min(760px,calc(100dvh-3rem))]">
      <div className="flex max-h-[inherit] flex-col">
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-emerald-100 bg-linear-to-r from-emerald-50 to-white px-4 py-2 sm:px-5">
          <div><h2 id="chef-leaf-heading" ref={heading} tabIndex={-1} className="text-xl font-extrabold tracking-tight">Chef Leaf</h2>
            <p className="text-xs font-medium text-slate-600">NutriGuardAI food assistant</p></div>
          <button type="button" aria-label="Close Chef Leaf" onClick={()=>changeOpen(false)} className="grid size-11 shrink-0 place-items-center rounded-full border border-emerald-100 bg-white text-emerald-950 focus-visible:outline-2 focus-visible:outline-emerald-800"><X className="size-5" aria-hidden="true"/></button>
        </header>
        <div className="grid min-h-0 grid-cols-[minmax(62px,24%)_minmax(0,1fr)] overflow-y-auto overscroll-contain sm:grid-cols-[minmax(140px,31%)_minmax(0,1fr)]">
          <aside className="self-start bg-emerald-50/70 p-1.5 sm:p-3">
            <img src="/phase-ii/chef/full.webp" width="360" height="540" loading="lazy" alt="Chef Leaf, the green-haired anime chef in a white coat and red scarf" className="mx-auto block h-auto w-full max-w-48 rounded-xl border border-emerald-100 object-contain"/>
            <ChefExpression state={state} />
          </aside>
          <div className="min-w-0 px-2.5 pt-3 pb-5 sm:px-4">
            <p className="mb-2 text-sm font-bold text-emerald-950">What can I help with?</p>
            <ul className="grid gap-2 min-[520px]:grid-cols-2">
              {promptCards.map(({label,hint,icon:Icon},index)=><li key={label}>
                <button type="button" disabled={working} onClick={()=>send(assistantSuggestions[index])}
                  className="flex min-h-15 w-full items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-2 py-2 text-left text-emerald-950 hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-emerald-800 disabled:opacity-70">
                  <Icon className="size-4 shrink-0" aria-hidden="true"/><span><strong className="block text-xs font-extrabold sm:text-sm">{label}</strong><small className="block text-[11px] text-slate-700">{hint}</small></span>
                </button>
              </li>)}
            </ul>

            <form onSubmit={submit} className="mt-3" aria-label="Ask Chef Leaf a question">
              <label htmlFor="chef-question" className="text-sm font-bold text-emerald-950">Or type a question</label>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <input id="chef-question" value={question} onChange={e=>setQuestion(e.target.value)} readOnly={working} maxLength={maxLength} autoComplete="off" placeholder="e.g. Fibre in 80 g pear?"
                  aria-describedby="chef-privacy" className="min-h-11 min-w-0 flex-1 basis-28 rounded-xl border border-slate-400 px-2 text-base focus:outline-2 focus:outline-emerald-800"/>
                <button type="submit" disabled={working||!question.trim()} className="min-h-11 rounded-xl bg-emerald-800 px-3 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-emerald-800 disabled:bg-slate-200 disabled:text-slate-700">Ask</button>
              </div>
              <p id="chef-privacy" className="mt-1.5 text-[11px] text-slate-700">For this tab only. Don’t enter personal or health details. Not medical advice.</p>
            </form>

            {turns.length>0 && <button type="button" disabled={working} onClick={()=>{setTurns([]);setQuestion('');setProduceContext(null);}}
              className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-bold text-emerald-900 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-800"><RotateCcw className="size-4" aria-hidden="true"/> Clear chat</button>}

            <div className="mt-2 space-y-3" role="log" aria-live="polite" aria-relevant="additions" aria-label="Chef Leaf messages">
              {turns.map(({id,question:prompt,answer},index)=><div key={id} ref={index===turns.length-1?lastReply:undefined} className="min-w-0 space-y-2">
                <p className="ml-auto w-fit max-w-full whitespace-pre-wrap rounded-xl bg-emerald-100 px-3 py-2 text-sm font-semibold break-words text-emerald-950"><span className="sr-only">You: </span>{prompt}</p>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm leading-relaxed break-words text-slate-900">
                  <p><span className="sr-only">Chef Leaf: </span>{answer.text}</p>
                  {!!answer.details?.length && <ul className="mt-1 list-disc pl-4">{answer.details.map(detail=><li key={detail}>{detail}</li>)}</ul>}
                  {!!answer.sources?.length && <ul className="mt-1 flex flex-wrap gap-x-3">{answer.sources.map(source=><li key={source.name}><a href={source.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold text-emerald-900 underline">{source.name}<ExternalLink className="size-3" aria-hidden="true"/></a></li>)}</ul>}
                  {answer.action && <Link to={answer.action.url} className="inline-flex min-h-11 items-center gap-1 font-bold text-emerald-900 underline">{answer.action.name}<ArrowRight className="size-4" aria-hidden="true"/></Link>}
                </div>
              </div>)}
            </div>
          </div>
        </div>
      </div>
    </dialog>
  </>;
}
