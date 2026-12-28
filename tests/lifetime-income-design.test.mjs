import test from "node:test";
import assert from "node:assert/strict";
import {calculateLifetimeDesign as calc} from "../lib/lifetime-income-design.mjs";
test("official exact brochure sample and four-figure comparison",()=>{
 const r=calc({issueAge:35,gender:"หญิง",sumAssured:119190});
 assert.equal(r.sourceMode,"brochure");assert.equal(r.annualPremium,100000);assert.equal(r.totalPremium,900000);assert.equal(r.totalGuaranteedSurvival,1261025);assert.equal(r.maturity,1072706);assert.equal(r.rows.length,64);assert.equal(r.rows[0].deathBenefit,119190);assert.equal(r.rows[1].dividends["2"].cashDividend,4768);assert.equal(r.rows[9].dividends["2"].terminalDeath,171633);assert.equal(r.rows.at(-1).dividends["2"].cashDividend,0);assert.equal(r.rows.at(-1).dividends["2"].terminalMaturity,3722288);assert.equal(r.scenarios[1].totalDividend,4963051);assert.equal(r.scenarios[1].totalSurvival,6224076);assert.equal(r.isSalesReady,false);
});
test("no interpolated dividends or death amounts for unverified cases",()=>{
 for(const input of [{issueAge:35,gender:"ชาย",sumAssured:100000},{issueAge:30,gender:"หญิง",sumAssured:500000},{issueAge:65,gender:"ชาย",sumAssured:100000}]){
  const r=calc(input);assert.notEqual(r.sourceMode,"brochure");assert.equal(r.rows[1].dividends["1"].cashDividend,null);assert.equal(r.rows[9].dividends["2"].terminalDeath,null);assert.equal(r.rows[0].deathBenefit,null);assert.equal(r.scenarios[0].totalSurvival,null);assert.equal(r.rows[1].cash,input.sumAssured*.01);assert.equal(r.rows.at(-1).maturity,input.sumAssured*9);
 }
});
test("exact private data still available but missing rows stay unknown",()=>{
 const rawData=JSON.stringify({quotes:[{issueAge:40,gender:"หญิง",sumAssured:100000,annualPremium:90000,policyValues:{10:{deathBenefit:901000}},scenarios:{"1":{rows:{2:{cashDividend:1288},10:{terminalDeath:2000}},totalDividend:10000}}}]});
 const r=calc({issueAge:40,gender:"หญิง",sumAssured:100000,rawData});assert.equal(r.rows[1].dividends["1"].cashDividend,1288);assert.equal(r.rows[2].dividends["1"].cashDividend,null);assert.equal(r.rows[9].dividends["1"].deathTotal,903000);assert.equal(r.scenarios[0].totalDividend,10000);
});
test("age and sum limits enforced",()=>assert.throws(()=>calc({issueAge:0,gender:"หญิง",sumAssured:100000}),RangeError));
