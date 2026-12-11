import { useState } from 'react';
import { ScanLine } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { phaseOneScanUrl } from '../scanLinks';
import { createLabelComparisonSnapshot, createLabelDraft, createVerifiedLabelProduct, type LabelComparisonSnapshot } from '../labelReview';
import { LabelReview } from './LabelReview';
import { PackagedComparison } from './PackagedComparison';
import { FoodLog } from './FoodLog';

const labelCategories = [
  'Biscuits', 'Chips & Snacks', 'Chocolates', 'Cream Biscuits', 'Dairy Drinks', 'Drinks',
  'Health Drinks', 'Ice Cream', 'Milk', 'Milkshakes', 'Muesli & Cereals', 'Protein Bars', 'Seeds', 'Other',
];

export function UploadBox({ onUploadSuccess }: { onUploadSuccess: (productId: 'custom') => void }) {
  const [comparison,setComparison]=useState<[LabelComparisonSnapshot|null,LabelComparisonSnapshot|null]>([null,null]);
  const [savedSlot,setSavedSlot]=useState<number|null>(null);
  const [draft,setDraft]=useState(()=>createLabelDraft('manual'));
  const setDynamicProduct=useAppStore(state=>state.setDynamicProduct);

  function verify() {
    const product=createVerifiedLabelProduct(draft);
    if (!product) return;
    setDynamicProduct(product);
    onUploadSuccess('custom');
  }
  function saveComparison() {
    const item=createLabelComparisonSnapshot(draft);
    const index=comparison.findIndex(slot=>slot===null);
    if(!item||index<0)return;
    setComparison(index===0?[item,comparison[1]]:[comparison[0],item]);
    setSavedSlot(index);
    setDraft(createLabelDraft('manual'));
  }
  function removeComparison(index:number){
    setComparison(index===0?[null,comparison[1]]:[comparison[0],null]);
    setSavedSlot(null);
  }

  return <>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-2">
      <p className="text-sm text-slate-700">Keep the package beside you and type the values shown on its label.</p>
      <a href={phaseOneScanUrl} target="_blank" rel="noopener noreferrer" title="Opens Phase I in a new tab" className="inline-flex min-h-11 items-center gap-2 font-semibold text-emerald-900 underline underline-offset-4"><ScanLine className="size-4" aria-hidden="true"/> Open Phase I photo scanner</a>
    </div>
    <LabelReview draft={draft} categories={labelCategories} onChange={setDraft} onVerify={verify}
      onSaveComparison={saveComparison} comparisonFull={comparison.every(Boolean)} />
    <PackagedComparison slots={comparison} savedSlot={savedSlot} onRemove={removeComparison} />
    <FoodLog slots={comparison} shared />
  </>;
}
