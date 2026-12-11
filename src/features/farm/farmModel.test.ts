import { describe, expect, it } from 'vitest';
import {allocate, blankFarm, ingredientNeed, receiptStats, sampleFarm} from './farmModel';
describe('farm supply',()=>{
  it('links an edible recipe, usable stock and yield to a gross purchase need',()=>{
    expect(ingredientNeed(1092,70,90,10)).toBe(74.94);
    expect(ingredientNeed(50,20,100,5)).toBe(0);
    expect(ingredientNeed(50,20,0,5)).toBeNull();
  });
  it('allocates eligible food only, honours base, caps top-up by hostel need and reports unrouted kg',()=>{
    const x=allocate(sampleFarm())!;
    expect(x).toMatchObject({firm:100,topup:20,unrouted:25,ineligible:25,routed:250,net:1990,fallback:1000,vsQuote:990,hostelDelivered:1380});
    expect(allocate({...sampleFarm(),hostelLimit:105})?.topup).toBe(5);
  });
  it('reports shortage and does not assume a processor will buy',()=>{
    const x=allocate({...sampleFarm(),eligible:50,hostelLimit:40,processorConfirmed:false})!;
    expect(x).toMatchObject({firm:50,firmGap:50,overNeed:60,topup:0,processor:{kg:0}});
    expect(allocate({...sampleFarm(),eligible:305})).toBeNull();
  });
  it('does not calculate money without entered prices or a buyer',()=>{
    expect(allocate(blankFarm())).toBeNull();
    expect(allocate({...sampleFarm(),hostel:{kg:100,price:null,farmCost:2}})?.net).toBeNull();
  });
  it('does not confuse rejected food with weighed discard or quote with payment',()=>{
    expect(receiptStats({sent:100,accepted:95,paid:950,routeCost:100})).toEqual({rejected:5,net:850,netKg:8.95,invalidWeight:false});
    expect(receiptStats({sent:95,accepted:100,paid:1000,routeCost:50}).net).toBeNull();
  });
});
