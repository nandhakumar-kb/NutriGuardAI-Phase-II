import {FAQs} from './FAQs';
import {ScoreGuide} from '../features/hostel/ScoreGuide';
import { GuidePage } from './GuidePage';

const steps = [
  ['Read the original label', 'Use the nutrition panel and the complete ingredients list. Record which column and units you used.'],
  ['Verify before scoring', 'Check each required value. Missing, contradictory or unsupported inputs do not produce a score. The package score applies the project’s existing formula to the fields you verified.'],
  ['Compare the same weight', 'For two eligible package labels, save both from the review page and compare on a shared gram basis. A volume-only value is not automatically converted to weight.'],
  ['Open an explanation', 'The Assistant explains comparisons and terminology using checked fields or linked sources. Fresh Produce links directly to its USDA records.'],
];

export function HowItWorks() {
  return <GuidePage title="Help and methods" intro="Choose Supply to start a sample meal or save a service on this device.">
    <h2 id="method" className="scroll-mt-32 text-2xl font-bold">Menu targets</h2>
    <ScoreGuide/>
    <h2 className="text-2xl font-bold">Checking package labels</h2>
    <ol className="grid gap-3">
      {steps.map(([name, description], i) => <li key={name} className="flex gap-4 rounded-2xl border border-emerald-200 bg-white p-4 sm:p-5">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-950 font-bold text-white">{i + 1}</span>
        <div><h2 className="text-lg font-bold text-emerald-950">{name}</h2><p className="mt-1 leading-relaxed text-slate-700">{description}</p></div>
      </li>)}
    </ol>
  <FAQs/></GuidePage>;
}
