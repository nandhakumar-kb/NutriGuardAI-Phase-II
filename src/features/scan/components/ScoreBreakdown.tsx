import { Factory, FlaskConical, Flame, Leaf } from 'lucide-react';
import { getNutrient } from '@/utils/normalizeNutrient';
import { estimateNovaGroup } from '@/utils/scoring/novaClassifier';

interface ScoreBreakdownProps {
  product: any;
  scoreData: any;
  ageGroup: 'child' | 'teen' | 'adult' | 'elderly'; // NEW — no more silent child/adult mix-up
}

export function ScoreBreakdown({ product, scoreData, ageGroup }: ScoreBreakdownProps) {
  const ageScore = scoreData.ageWise[ageGroup];
  const comp = ageScore.components;
  const isProv = comp.A === null;

  const scale = ageScore.scale;
  const nova = estimateNovaGroup(product);
  const isEstimatedNova = product.nova === undefined;
  const wN = 0.35, wI = 0.20, wP = 0.15, wA = isProv ? 0 : 0.30;

  // These now match scoreCalculator.ts's actual formula:
  //   scale * (0.20*I + 0.15*P + 0.30*A) + 0.35*N_capped  [minus cliff penalty, shown separately]
  // instead of the previous `comp.X * weight` with no NOVA scale applied —
  // which only happened to be correct for NOVA 1 products.
  const valN = (comp.N * wN).toFixed(1);
  const valI = (comp.I * wI * scale).toFixed(1);
  const valP = (comp.P * wP * scale).toFixed(1);
  const valA = isProv ? '0.0' : (comp.A! * wA * scale).toFixed(1);

  const cliffPenalty = ageScore.cliffPenalty;

  const getPill = (valStr: string, maxStr: string) => {
    const score = parseFloat(valStr);
    const max = parseFloat(maxStr);
    const ratio = max > 0 ? score / max : 0;
    if (ratio >= 0.8) return { bg: 'bg-green-50 text-green-700', progress: 'bg-[#00a85a]', text: 'HIGH' };
    if (ratio >= 0.4) return { bg: 'bg-orange-50 text-orange-600', progress: 'bg-orange-500', text: 'NEUTRAL' };
    return { bg: 'bg-red-50 text-[#d32f2f]', progress: 'bg-[#d32f2f]', text: 'LOW' };
  };

  const totalSugar = getNutrient(product.nutrition, 'totalSugar');
  const sodium = getNutrient(product.nutrition, 'sodium');

  // Max contribution each pillar could add is its weight * scale (not just its
  // weight), since that's the actual ceiling given this product's NOVA tier —
  // showing the un-scaled weight as "max" would make a NOVA-4 product's low
  // Ingredients/Processing/Additives contributions look like a bug rather than
  // the intended structural penalty.
  const sections = [
    {
      id: 'Nutrition', title: 'Nutrition Pillar', weight: `${(wN * 100).toFixed(0)}%`,
      score: valN, max: (wN * 100).toFixed(1), icon: Flame, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100',
      desc: totalSugar > 15 || sodium > 400 ? 'High in saturated fat, sugar, and sodium.' : 'Balanced nutritional profile.'
    },
    {
      id: 'Ingredients', title: 'Ingredients Pillar', weight: `${(wI * 100).toFixed(0)}%`,
      score: valI, max: (wI * scale * 100).toFixed(1), icon: Leaf, color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-100',
      desc: comp.I > 80 ? 'High quality ingredients.' : 'Some refined ingredients and added sugar.'
    },
    {
      id: 'Processing', title: 'Processing Pillar', weight: `${(wP * 100).toFixed(0)}%`,
      score: valP, max: (wP * scale * 100).toFixed(1), icon: Factory, color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-100',
      desc: nova === 4 ? 'Ultra-processed level.' : 'Below the ultra-processed level.'
    },
    {
      id: 'Additives', title: 'Additives Pillar', weight: `${(wA * 100).toFixed(0)}%`,
      score: valA, max: (wA * scale * 100).toFixed(1), icon: FlaskConical, color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-100',
      desc: comp.A != null && comp.A > 80 ? 'Low additive penalty from the declared inputs.' : 'Additive contribution based on the declared inputs.'
    }
  ];

  return (
    <div className="bg-white border border-gray-100 rounded-3xl p-4 shadow-sm sm:p-8">

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-6 border-b border-gray-50 sm:mb-8">
        <div>
          <h3 className="font-bold text-gray-900 text-xl">Detailed Score Breakdown</h3>
          <p className="text-sm text-gray-500 mt-1">How this product's NutriGuard Score is calculated ({ageGroup})</p>
        </div>

        <div className="flex items-center gap-6">
           <div className="flex flex-col items-end">
              <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">Final Score</span>
              <span className="px-3 py-1 bg-orange-50 text-orange-700 text-xs font-bold rounded-full">Grade {ageScore.grade}</span>
           </div>

           <div className="relative w-16 h-16 rounded-full border-4 border-orange-100 flex items-center justify-center">
              <div className="absolute top-0 right-0 w-full h-full rounded-full border-4 border-orange-500 border-t-transparent border-l-transparent rotate-45"></div>
              <div className="flex flex-col items-center z-10">
                 <span className="text-2xl font-bold text-orange-600 leading-none">{ageScore.score}</span>
                 <span className="text-[9px] text-gray-500 font-bold mt-0.5">/ 100</span>
              </div>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {sections.map(sec => {
          const pill = getPill(sec.score, sec.max);
          const ratio = parseFloat(sec.max) > 0 ? (parseFloat(sec.score) / parseFloat(sec.max)) * 100 : 0;

          return (
            <div key={sec.id} className="border border-gray-100 rounded-2xl p-5 shadow-sm flex flex-col h-full bg-white">
              <div className="flex items-start gap-3 mb-6">
                 <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${sec.bg} ${sec.color}`}>
                   <sec.icon className="w-5 h-5" />
                 </div>
                 <div>
                    <h4 className="font-bold text-gray-900 text-sm">{sec.title}</h4>
                    <span className="text-[11px] text-gray-500 font-medium">Weight: {sec.weight}</span>
                 </div>
              </div>

              <div className="mt-auto">
                 <div className="flex items-baseline justify-end gap-1 mb-2">
                    <span className="text-xl font-bold text-gray-900">{sec.score}</span>
                    <span className="text-sm font-medium text-gray-400">/ {sec.max}</span>
                 </div>

                 <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden mb-4">
                    <div className={`h-full rounded-full ${pill.progress}`} style={{ width: `${ratio}%` }}></div>
                 </div>

                 <div className="flex flex-col items-start gap-2">
                    <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${pill.bg}`}>
                      {pill.text}
                    </span>
                    <p className="text-xs text-gray-600 leading-relaxed">{sec.desc}</p>
                 </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col md:flex-row gap-6">
         <div className="min-w-0 flex-1 bg-purple-50/50 border border-purple-100 rounded-xl p-4 flex flex-wrap items-center gap-3 sm:p-5">
            <div className="w-14 h-14 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
               <span className="text-[10px] font-bold text-purple-700 tracking-widest">NOVA</span>
            </div>
            <div className="min-w-0 basis-[calc(100%-3.5rem)] grow">
               <h4 className="font-bold text-purple-900 text-sm">Structural NOVA Penalty</h4>
               <p className="text-xs text-purple-700/70 mt-1">Applied to Ingredients, Processing, and Additives (not Nutrition, which is separately capped at 50 instead).</p>
            </div>
            <div className="bg-white/60 px-4 py-2 rounded-lg border border-purple-50 flex flex-col items-center">
               <span className="text-[10px] text-purple-700 font-medium mb-0.5">{isEstimatedNova ? 'Estimated processing level' : 'Processing level'}</span>
               <span className="font-bold text-purple-900 text-sm">{nova === 1 ? 'Unprocessed' : nova === 2 ? 'Culinary ingredient' : nova === 3 ? 'Processed' : 'Ultra-processed'}</span>
            </div>
            <div className="bg-purple-100/50 px-4 py-2 rounded-lg border border-purple-100 flex flex-col items-center">
               <span className="text-[10px] text-purple-600 font-medium mb-0.5">Penalty Applied</span>
               <span className="font-bold text-purple-900 text-sm">x{scale.toFixed(2)}</span>
            </div>
         </div>

         <div className="md:w-1/3 bg-gray-50/80 border border-gray-100 rounded-xl p-5 flex flex-col justify-center">
            <h4 className="font-bold text-gray-900 text-sm mb-1.5">How it works</h4>
            <p className="text-xs text-gray-600 leading-relaxed">
              Nutrition + (scaled) Ingredients + Processing + Additives{cliffPenalty > 0 ? ` − a ${cliffPenalty}-point Danger Cliff penalty` : ''} = {ageScore.score}.
            </p>
         </div>
      </div>

    </div>
  );
}
