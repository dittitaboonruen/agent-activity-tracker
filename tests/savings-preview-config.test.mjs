import test from "node:test";
import assert from "node:assert/strict";
import {previewEnabled,parseSavingSureRates,resolvePreviewPremium} from "../lib/savings-preview-config.mjs";
const input={plan:"savingSure",issueAge:35,sumAssured:400000};
const synthetic=JSON.stringify({sourceVersion:"Synthetic QA only",rates:Array.from({length:51},(_,i)=>100+i)});
test("preview flags fail closed, including production",()=>{
  assert.equal(previewEnabled({SAVINGS_PREVIEW_ENABLED:"1",VERCEL_ENV:"production"}),false);
  assert.equal(previewEnabled({SAVINGS_PREVIEW_ENABLED:"1",VERCEL_ENV:"preview"}),true);
  assert.equal(previewEnabled({SAVINGS_PREVIEW_ENABLED:"1",NODE_ENV:"development"}),true);
  assert.equal(previewEnabled({VERCEL_ENV:"preview"}),false);
  assert.equal(previewEnabled({SAVINGS_PREVIEW_ENABLED:"1",NODE_ENV:"production"}),false);
});
test("table required to be complete, positive and versioned",()=>{
  assert.equal(parseSavingSureRates(undefined),null);
  assert.equal(parseSavingSureRates(synthetic).rates.length,51);
  for(const raw of ["{",JSON.stringify({rates:[1]}),JSON.stringify({sourceVersion:"x",rates:Array(51).fill(-1)})]) assert.throws(()=>parseSavingSureRates(raw));
});
test("public sample only when private table absent; age lookup otherwise",()=>{
  assert.equal(resolvePreviewPremium(input).annualPremium,101508);
  assert.throws(()=>resolvePreviewPremium({...input,issueAge:34}));
  assert.equal(resolvePreviewPremium({...input,rawRates:synthetic}).ratePer1000,135);
  assert.throws(()=>resolvePreviewPremium({...input,rawRates:"{"}));
});
test("9/99 requires manually entered annual premium, not Saving Sure rates",()=>{
  const p={plan:"lifetimeIncome",issueAge:35,sumAssured:119190,rawRates:synthetic};
  assert.throws(()=>resolvePreviewPremium(p));
  assert.equal(resolvePreviewPremium({...p,annualPremium:100000}).annualPremium,100000);
  assert.throws(()=>resolvePreviewPremium({...p,annualPremium:"100000"}));
});
test("validate product, age and sum without silent fallback",()=>{
  for(const bad of [{plan:"__proto__"},{issueAge:0},{issueAge:51},{sumAssured:99999},{sumAssured:100000.5}]) assert.throws(()=>resolvePreviewPremium({...input,...bad,rawRates:synthetic}));
});
