import { createLabelDraft, labelFields, type LabelNutrient } from './labelReview';

const names: Record<LabelNutrient, string> = {
  calories:'(?:energy|calories)(?:\\s+value)?', protein:'protein', totalSugars:'total sugars?',
  saturatedFat:'saturated fats?', transFat:'trans fats?', sodium:'sodium', totalFat:'total fats?',
  addedSugars:'added sugars?', carbohydrates:'(?:total )?carbohydrates?', fiber:'(?:dietary )?fib(?:re|er)',
  calcium:'calcium', cholesterol:'cholesterol', caffeine:'caffeine',
};
const patterns = labelFields.map(({key,unit}) => ({
  key, exact:new RegExp('^'+names[key]+'\\s*[:=–-]?\\s*(\\d{1,5}(?:\\.\\d{1,3})?)\\s*'+unit+'\\s*$', 'i'),
  any:new RegExp('^'+names[key]+'(?:\\b|\\s|:)', 'i'),
}));

/** Accept clear, unit-labelled rows only. Do not guess a column, unit, or missing value. */
export function reviewPhotoText(text: string) {
  const rows = text.normalize('NFKC').split(/\r?\n/).slice(0,300).map(line=>line.trim());
  const nutrition:Partial<Record<LabelNutrient,string>> = {};
  for(const {key,exact,any} of patterns){
    const matches=rows.filter(row=>any.test(row));
    if(matches.length!==1)continue;
    const value=matches[0].match(exact)?.[1];
    if(value!==undefined)nutrition[key]=value;
  }
  return createLabelDraft('photo',{nutrition});
}
