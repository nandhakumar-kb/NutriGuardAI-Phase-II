import { describe, expect, it } from 'vitest';
import { reviewPhotoText } from './photoLabel';

describe('photo label suggestions',()=>{
  it('suggests clear rows but leaves basis, ingredients and confirmation to the user',()=>{
    const d=reviewPhotoText('Nutrition per 100 g\nEnergy 320 kcal\nProtein: 8 g\nTotal Sugars 7.5g\nSodium 260 mg');
    expect(d.nutrients).toMatchObject({calories:'320',protein:'8',totalSugars:'7.5',sodium:'260'});
    expect(d).toMatchObject({basis:'',ingredients:'',confirmed:false,source:'photo'});
  });
  it('does not guess multiple columns, ambiguous units, qualifiers or duplicates',()=>{
    const d=reviewPhotoText('Protein 8 g 2 g\nSodium 0.3 g\nTrans fat <0.1 g\nTotal sugars 7%\nFibre 3 g\nFibre 2 g');
    expect(d.nutrients).toMatchObject({protein:'',sodium:'',transFat:'',totalSugars:'',fiber:''});
  });
});
