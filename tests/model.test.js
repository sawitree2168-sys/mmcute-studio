import test from 'node:test';import assert from 'node:assert/strict';import {totals,monthly,csv} from '../model.js';
test('multiple products, discount, partial receipts and decimal balance',()=>{assert.deepEqual(totals({items:[{quantity:2,price:19.9},{quantity:1,price:35}],discount:4.8,payments:[{amount:20},{amount:10.1}]}),{gross:74.8,total:70,paid:30.1,balance:39.9});});
test('receipt month is independent of sale month; cancelled records are excluded',()=>{const sales=[{date:'2026-11-30',items:[{quantity:1,price:100}],payments:[{date:'2026-12-01',amount:60}]},{date:'2026-12-10',items:[{quantity:1,price:50}],payments:[{date:'2027-01-01',amount:10}]},{cancelled:true,date:'2026-12-01',items:[{quantity:1,price:900}],payments:[{date:'2026-12-01',amount:900}]}];assert.deepEqual(monthly(sales,[{date:'2026-12-02',amount:20}], '2026-12'),{sales:50,received:60,balance:40,spent:20,cash:40});});
test('CSV quotes fields, preserves Thai and neutralizes spreadsheet formula cells',()=>{const s=csv([['ภาษาไทย','a,b','a"b','=1+1']]);assert.equal(s,'\uFEFF"ภาษาไทย","a,b","a""b","\'=1+1"');});

import {cleanOcrText} from '../model.js';
test('OCR text joins spaced Thai letters and drops noise lines',()=>{
  const lines=cleanOcrText('1 : ข ้ อ ต ก ล ง ใน ห ้ อ ง เร ี ย น 9 ข้ อ ห ล ั ก\nลั ๕” RS -=\n= = 30D\nCr rules smart boy\n');
  assert.deepEqual(lines,['1 : ข้อตกลงในห้องเรียน 9 ข้อหลัก','Cr rules smart boy']);
});
