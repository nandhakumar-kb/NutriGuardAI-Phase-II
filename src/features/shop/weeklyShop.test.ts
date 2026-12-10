import { describe, expect, it } from 'vitest';
import { basketTotal, packCost, planWeek, weeklyBasket } from './weeklyShopModel';

describe('weekly shopping estimates', () => {
  it('makes seven days with four meals and uses eggs only when chosen', () => {
    const plan = planWeek(false);
    expect(plan).toHaveLength(7);
    expect(plan.every(day => day.length === 4)).toBe(true);
    expect(weeklyBasket(plan, 1).some(row => row.key === 'egg')).toBe(false);
    expect(weeklyBasket(planWeek(true), 1).find(row => row.key === 'egg')?.amount).toBe(6);
  });
  it('scales ingredient quantities with the household', () => {
    expect(weeklyBasket(planWeek(false), 3)).toEqual(weeklyBasket(planWeek(false),1).map(row => ({ ...row, amount: row.amount * 3 })));
    expect(weeklyBasket(planWeek(false),0)).toEqual([]);
  });
  it('rounds up packs, retaining paise without unpriced items as zero', () => {
    expect(packCost(1001,{ qty:'500', price:'49.95' },'g')).toEqual({ packs:3,cost:149.85 });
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
  });
});
