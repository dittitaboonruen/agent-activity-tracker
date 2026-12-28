import test from "node:test";
import assert from "node:assert/strict";
import {calculateSavingSureEducation,savingSureEducationConfigured} from "../lib/saving-sure-education.mjs";
const rawRates=JSON.stringify({sourceVersion:"SYNTHETIC TEST ONLY",rates:Array(51).fill(253.77)});
test("Saving Sure education is closed by default and invalid config fails closed",()=>{
 assert.equal(savingSureEducationConfigured({SAVINGS_SURE_RATES_JSON:rawRates}),false);
 assert.equal(savingSureEducationConfigured({SAVING_SURE_EDUCATION_ENABLED:"1",SAVINGS_SURE_RATES_JSON:"bad"}),false);
 assert.equal(savingSureEducationConfigured({SAVING_SURE_EDUCATION_ENABLED:"1",SAVINGS_SURE_RATES_JSON:rawRates}),true);
});
for(const age of [1,25,35,50])for(const gender of ["ชาย","หญิง"])test("survival "+age+" "+gender,()=>{
 const r=calculateSavingSureEducation({issueAge:age,sumAssured:400000,gender,rawRates});
 assert.equal(r.annualPremium,101508);
 assert.equal(r.totalPremium,1015080);
 assert.equal(r.totalGuaranteedSurvival,3280000);
 assert.equal(r.rows.length,99-age);
 assert.equal(r.rows.at(-1).ageEnd,99);
 assert.equal(r.rows.at(-1).maturity,400000);
 assert.equal(r.rows.filter(x=>x.premium>0).length,10);
 assert.equal(r.rows.filter(x=>x.cash>0).length,39);
 assert.ok(r.rows.every(x=>!Object.keys(x).some(k=>/death|surrender/i.test(k))));
 assert.equal(r.isSalesReady,false);
});
test("invalid inputs and missing table fail closed",()=>{
 for(const [issueAge,sumAssured,gender] of [[0,100000,"หญิง"],[51,100000,"ชาย"],[35,99999,"หญิง"],[35,100000.5,"หญิง"],[35,50000001,"ชาย"],[35,100000,"other"]])assert.throws(()=>calculateSavingSureEducation({issueAge,sumAssured,gender,rawRates}),RangeError);
 assert.throws(()=>calculateSavingSureEducation({issueAge:35,sumAssured:400000,gender:"หญิง"}),/unavailable/);
});
