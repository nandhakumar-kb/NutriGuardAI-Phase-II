import { describe, expect, it } from 'vitest';
import { buildBatches, cleanNumber, estimateDemand, lunchDateStatus, newScenario, purchaseRow, reviewMetrics, saveLunchForecast, serviceReviewCSV, startNewLunch } from './hostelModel';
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

describe('dated pre-service forecast',()=>{
  const date='2026-12-15'; // Tuesday
  const now=new Date('2026-12-15T04:30:00.000Z');
  const plan={...newScenario(),capacity:150,confirmed:100,buffer:5};

  it('stores the date, UTC capture time, forecast and portions; changes to draft inputs cannot replace it',()=>{
    const saved=saveLunchForecast(plan,date,now);
    expect(saved.snapshot).toEqual({date,savedAt:'2026-12-15T04:30:00.000Z',diners:100,servings:105});
    const changed={...saved,confirmed:130,buffer:10,review:{...saved.review,served:120,short:2}};
    expect(estimateDemand(changed)).toMatchObject({forecast:130,planned:143});
    expect(saveLunchForecast(changed,'2026-12-22',now)).toBe(changed);
    expect(reviewMetrics(changed.review,changed.snapshot?.diners??null)).toMatchObject({actualDemand:122,absoluteError:22});
    const csv=serviceReviewCSV({snapshot:changed.snapshot??null,review:changed.review},1,false);
    expect(csv).toContain('Lunch service date,2026-12-15\r\nForecast saved at (UTC),2026-12-15T04:30:00.000Z');
    expect(csv).toContain('Forecast lunch diners,100\r\nPlanned servings,105');
    expect(csv).toContain('Absolute forecast error (people),22');
    expect(csv).not.toContain('Forecast lunch diners,130');
  });

  it('keeps older review data without inventing a saved forecast or letting a result backfill one',()=>{
    const legacy={...plan,review:{...plan.review,served:98,short:0,prep:2,unserved:5,plate:3}};
    expect(saveLunchForecast(legacy,date,now)).toBe(legacy);
    expect(reviewMetrics(legacy.review,null)).toMatchObject({actualDemand:98,absoluteError:null,waste:10});
    const csv=serviceReviewCSV({snapshot:null,review:legacy.review},1,false);
    expect(csv).toContain('Forecast status,No saved forecast\r\nForecast lunch diners,\r\nPlanned servings,');
    expect(csv).toContain('Absolute forecast error (people),\r\n');
  });

  it('validates date and meal readiness without mislabeling another weekday',()=>{
    expect(lunchDateStatus('2026-02-30',plan,now)).toBe('Choose a valid lunch date.');
    expect(lunchDateStatus('2026-12-16',plan,now)).toBe('Choose a Tuesday or change the menu day.');
    expect(saveLunchForecast(newScenario(),date,now).snapshot).toBeUndefined();
    expect(saveLunchForecast({...plan,confirmed:0,previous:[0,null,null]},date,now).snapshot?.diners).toBe(0);
  });

  it('cannot retrospectively save for a date already past in India',()=>{
    const afterMidnight=new Date('2026-12-15T18:31:00.000Z');
    expect(lunchDateStatus(date,plan,afterMidnight)).toContain('date has passed');
    expect(saveLunchForecast(plan,date,afterMidnight)).toBe(plan);
    expect(serviceReviewCSV({snapshot:saveLunchForecast(plan,date,now).snapshot!,review:plan.review},1,false)).toContain('Forecast status,Local forecast snapshot');
  });

  it('archives a lunch before clearing actuals, retains inputs, and protects the past service date',()=>{
    const saved=saveLunchForecast(plan,date,now);
    const completed={...saved,deliveryApproved:true,review:{...saved.review,served:102,short:1}};
    const next=startNewLunch(completed);
    expect(next).toMatchObject({snapshot:undefined,confirmed:100,deliveryApproved:false,review:{served:null,short:null}});
    expect(next.previousLunches).toEqual([{snapshot:completed.snapshot,review:completed.review}]);
    expect(saveLunchForecast(next,date,now)).toBe(next);
    expect(saveLunchForecast(next,'2026-12-22',now).snapshot?.date).toBe('2026-12-22');
  });
});
