import { describe, expect, it } from 'vitest';
import { basketTotal, budgetOptions, packCost, pantryBalance, planWeek, shoppingNeeds, shoppingFit, scaleWeek, weeklyBasket, weeklyShopExample, type Quotes } from './weeklyShopModel';

describe('weekly shopping estimates', () => {
  it('uses a voluntary portion multiplier and keeps eggs in whole pieces', () => {
    const scaled = weeklyBasket(scaleWeek(planWeek('eggs'),1.25),1);
    expect(scaled.find(row=>row.key==='rice')?.amount).toBe(850);
    expect(scaled.find(row=>row.key==='egg')?.amount).toBe(9);
  });
  it('withholds shopping fit without a complete priced budget and explains points', () => {
    expect(shoppingFit(200,50,null)).toBeNull();
    expect(shoppingFit(200,50,true)).toEqual({total:81,plan:40,budget:35,pantry:6});
    expect(shoppingFit(100,120,true)).toBeNull();
  });
  it('makes seven days with four meals and uses eggs only when chosen', () => {
    const plan = planWeek('veg');
    expect(plan).toHaveLength(7);
    expect(plan.every(day => day.length === 4)).toBe(true);
    expect(weeklyBasket(plan, 1).some(row => row.key === 'egg')).toBe(false);
    expect(weeklyBasket(planWeek('eggs'), 1).find(row => row.key === 'egg')?.amount).toBe(6);
  });
  it('replaces dairy with soy yogurt and does not include eggs on the vegan plan', () => {
    const plan = planWeek('vegan');
    const basket = weeklyBasket(plan, 1);
    expect(basket.some(row => row.key === 'egg' || row.key === 'curd')).toBe(false);
    expect(basket.some(row => row.key === 'soyYogurt')).toBe(true);
    expect(plan.flat().some(item => /curd/.test(item.title))).toBe(false);
  });
  it('scales ingredient quantities with the household', () => {
    expect(weeklyBasket(planWeek('veg'), 3)).toEqual(weeklyBasket(planWeek('veg'),1).map(row => ({ ...row, amount: row.amount * 3 })));
    expect(weeklyBasket(planWeek('veg'),0)).toEqual([]);
  });
  it('rounds up packs, retaining paise without unpriced items as zero', () => {
    expect(packCost(1001,{ qty:'500', price:'49.95' },'g')).toEqual({ packs:3,cost:149.85,leftover:499 });
    expect(packCost(430,{ qty:'500', price:'49.95' },'g')).toEqual({ packs:1,cost:49.95,leftover:70 });
    expect(packCost(12.12,{ qty:'1.01',price:'5.25' },'g')).toEqual({ packs:12,cost:63,leftover:0 });
    expect(packCost(6,{ qty:'2.5', price:'10' },'pcs')).toBeNull();
    expect(packCost(10,{ qty:'0', price:'10' },'g')).toBeNull();
    expect(packCost(10,{ qty:'50', price:'' },'g')).toBeNull();
  });
  it('reports a partial subtotal but withholds the final total when price or delivery is unknown', () => {
    const basket = [{ key:'oats' as const, amount:501 },{ key:'rice' as const, amount:1000 }];
    const oats = { qty:'500', price:'50' };
    expect(basketTotal(basket,{ oats },'0')).toEqual({ subtotal:100, priced:1, total:null });
    const quotes = { oats, rice:{ qty:'1000',price:'20.50' } };
    expect(basketTotal(basket,quotes,'')).toEqual({ subtotal:120.5, priced:2, total:null });
    expect(basketTotal(basket,quotes,'29')).toEqual({ subtotal:120.5, priced:2, total:149.5 });
    expect(basketTotal([],{},'0').total).toBe(0);
    expect(basketTotal([],{},'').total).toBe(0);
  });
  it('subtracts partial stock in the ingredient unit and keeps excess out of the shopping list', () => {
    const balance = pantryBalance([{ key:'rice', amount:680 }, { key:'egg', amount:6 }], { rice:'250', egg:'10' });
    expect(balance).toEqual([
      { key:'rice', amount:680, used:250, invalid:false, remaining:430, surplus:0 },
      { key:'egg', amount:6, used:6, invalid:false, remaining:0, surplus:4 },
    ]);
    expect(shoppingNeeds(balance)).toEqual([{ key:'rice', amount:430 }]);
    expect(pantryBalance([{ key:'rice', amount:1.1 }], { rice:'1.01' })[0].remaining).toBe(0.09);
  });
  it('flags bad pantry entries instead of treating them as confirmed stock', () => {
    expect(pantryBalance([{ key:'egg', amount:6 }], { egg:'2.5' })[0].invalid).toBe(true);
    expect(pantryBalance([{ key:'rice', amount:10 }], { rice:'-1' })[0].invalid).toBe(true);
    expect(pantryBalance([{ key:'rice', amount:10 }], { rice:'' })[0].invalid).toBe(false);
  });
  it('updates the menu and weekly amounts together for the alternate while retaining the chosen diet', () => {
    const before = weeklyBasket(planWeek('vegan'), 1);
    const meals = planWeek('vegan', 'banana');
    const after = weeklyBasket(meals, 1);
    expect(after.some(row => row.key === 'guava' || row.key === 'egg' || row.key === 'curd')).toBe(false);
    expect(after.find(row=>row.key==='banana')?.amount).toBe(before.find(row=>row.key==='banana')!.amount + before.find(row=>row.key==='guava')!.amount);
    expect(meals.flat().some(m => m.title.includes('Banana') && m.title.includes('soy yogurt'))).toBe(true);
  });
  it('recommends only fully priced menu/store options and considers pantry stock in pack rounding', () => {
    const counts = weeklyBasket(planWeek('veg'), 1);
    const quotes: Quotes = Object.fromEntries(counts.map(row => [row.key, { qty:'500', price:row.key==='guava'?'100':'20' }]));
    const fees = ['29', ''];
    const ranked = budgetOptions('veg',1,{ banana:'400' },[quotes,{}],fees);
    expect(ranked).toHaveLength(2);
    expect(ranked[0]).toMatchObject({ fruit:'banana', store:0 });
    expect(ranked[0].total).toBeLessThan(ranked[1].total);
    const noGuavaQuote = { ...quotes, guava:undefined };
    expect(budgetOptions('veg',1,{},[noGuavaQuote,{}],fees)).toHaveLength(1);
    expect(budgetOptions('veg',1,{ banana:'invalid' },[quotes,{}],fees)).toEqual([]);
  });
  it('provides a full sample with a ₹60 swap that fits the sample budget', () => {
    const example = weeklyShopExample();
    const options = budgetOptions('veg', 1, example.pantry, example.quotes, example.fees);
    expect(options[0]).toEqual({ fruit:'banana',store:0,total:919 });
    expect(options.find(row=>row.fruit==='standard' && row.store===0)?.total).toBe(979);
    expect(options[0].total).toBeLessThan(Number(example.budget));
  });
});
