import { describe, expect, it } from 'vitest';
import { buildBatches, cleanNumber, estimateDemand, newScenario, purchaseRow, reviewMetrics } from './hostelModel';
describe('hostel baseline forecast',()=>{
  it('uses the median, a confirmation floor and a whole-serving buffer',()=>{
    const input = newScenario(true);
    expect(estimateDemand(input)).toEqual({median:1040, forecast:1040, planned:1092, remaining:52, overflow:0, ready:true});
    expect(estimateDemand({...input,confirmed:1120,capacity:1100})).toMatchObject({forecast:1120,planned:1176,overflow:76});
  });
  it('does not infer no demand from blank attendance',()=>{
    expect(estimateDemand({...newScenario(),capacity:1000})).toMatchObject({ready:false,planned:0});
    expect(estimateDemand({...newScenario(),capacity:1000,previous:[null,0,null]})).toMatchObject({ready:true,planned:0});
    expect(cleanNumber('',1000)).toBeNull();
    expect(estimateDemand({...newScenario(),capacity:1000,confirmed:100,buffer:10}).planned).toBe(110);
  });
});
describe('hostel procurement',()=>{
  const rice = newScenario(true).stock.rice;
  const fruit = newScenario(true).stock.fruit;
  it('uses pantry, preserves full commitments and never invents rates',()=>{
    expect(purchaseRow(1092,rice)).toMatchObject({required:76.44,target:51.44,backupUsed:0,surplus:3.56,cost:2640,shortage:0});
    expect(purchaseRow(1092,{...rice,basePrice:null})?.cost).toBeNull();
  });
  it('converts edible weights, caps backup at available and shows a shortage',()=>{
    expect(purchaseRow(1092,fruit)).toMatchObject({required:101.4,backupUsed:26.4,shortage:0});
    expect(purchaseRow(1092,{...fruit,backup:10})).toMatchObject({backupUsed:10,shortage:16.4,cost:null});
    expect(purchaseRow(1092,{...fruit,yieldPct:0})).toBeNull();
  });
});
describe('meal waves and service quality',()=>{
  it('keeps a partial final batch and handles missing capacity',()=>{
    expect(buildBatches(1092,300)).toEqual({count:4,first:300,last:192});
    expect(buildBatches(1092,0)).toEqual({count:0,first:0,last:0});
  });
  it('reports waste, costs and shortage separately without assuming missing weights are zero',()=>{
    const r=newScenario(true).review;
    expect(reviewMetrics(r,1040)).toEqual({waste:24,wastePer100:2.32,actualDemand:1036,absoluteError:4,costPerMeal:9.17});
    expect(reviewMetrics({...r,prep:null,short:null},1040)).toMatchObject({waste:null,wastePer100:null,actualDemand:null,absoluteError:null});
    expect(reviewMetrics({...r,short:50},1040)).toMatchObject({actualDemand:1086,absoluteError:46});
  });
});
