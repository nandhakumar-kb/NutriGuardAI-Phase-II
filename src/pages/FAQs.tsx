

const items = [
  ['Why is no score shown?', 'A required value, label basis or ingredient list could be missing. Check the original package and enter only what it says. A missing value is not zero.'],
  ['Can I compare foods with different serving sizes?', 'Yes, where both labels give compatible gram-based values and the serving weight is known. Save both checked labels on the Scan page, then use the comparison.'],
  ['Is the Assistant an AI chat?', 'Type a question about crops, menu costs or labels. Chef Leaf uses local rules and sample data. It cannot read your saved service records.'],
  ['Do I need an account or patient details?', 'No for the review and comparison demo. The current comparison and food log stay in the active page session. Do not upload personal or patient records.'],
  ['Does it tell me what to eat for diabetes?', 'No. It can explain and compare available label values, but it does not make medical or condition-specific recommendations.'],
];

export function FAQs() {
  return <section className="grid gap-3"><h2 id="questions" className="scroll-mt-32 text-2xl font-bold">Help and privacy</h2>
    {items.map(([question, response]) => <details key={question} className="rounded-2xl border border-emerald-200 bg-white p-4 sm:p-5">
      <summary className="cursor-pointer font-semibold text-emerald-950">{question}</summary><p className="mt-2 leading-relaxed text-slate-700">{response}</p>
    </details>)}
  </section>;
}
