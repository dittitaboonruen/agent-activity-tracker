import test from "node:test";
import assert from "node:assert/strict";
import {calculateLifetimeDesign as calculate} from "../lib/lifetime-income-design.mjs";
// Synthetic test fixture: only previously confirmed iPoS+ anchors are represented.
const rates=Array(66).fill(900);
rates[28]=790;rates[35]=839;rates[41]=883;rates[42]=890;
const rawRates=JSON.stringify({sourceVersion:"SYNTHETIC QA FIXTURE",rates});
const calc=input=>calculate({...input,rawRates});
test("official exact brochure sample and four-figure comparison",()=>{
 const r=calc({issueAge:35,gender:"หญิง",sumAssured:119190});
 assert.equal(r.sourceMode,"brochure");assert.equal(r.annualPremium,100000);assert.equal(r.totalPremium,900000);assert.equal(r.totalGuaranteedSurvival,1261025);assert.equal(r.maturity,1072706);assert.equal(r.rows.length,64);assert.equal(r.rows[0].deathBenefit,119190);assert.equal(r.rows[1].dividends["2"].cashDividend,4768);assert.equal(r.rows[9].dividends["2"].terminalDeath,171633);assert.equal(r.rows.at(-1).dividends["2"].cashDividend,0);assert.equal(r.rows.at(-1).dividends["2"].terminalMaturity,3722288);assert.equal(r.scenarios[1].totalDividend,4963051);assert.equal(r.scenarios[1].totalSurvival,6224076);assert.equal(r.isSalesReady,false);
});
test("inferred QA dividends, no estimated actual death amounts for unverified cases",()=>{
 for(const input of [{issueAge:35,gender:"ชาย",sumAssured:100000},{issueAge:30,gender:"หญิง",sumAssured:500000},{issueAge:65,gender:"ชาย",sumAssured:100000}]){
  const r=calc(input);assert.notEqual(r.sourceMode,"brochure");assert.equal(r.dividendBasis,"inferredQa");assert.equal(r.rows[1].dividends["1"].cashDividend,input.sumAssured*.02);assert.equal(r.rows[9].dividends["2"].terminalDeath,input.sumAssured*1.44);assert.equal(r.rows[0].deathBenefit,null);assert.ok(r.scenarios[0].totalSurvival>0);assert.equal(r.rows[1].cash,input.sumAssured*.01);assert.equal(r.rows.at(-1).maturity,input.sumAssured*9);
 }
});
test("exact death amounts remain available but modeled dividends never mix with stale benchmark rows",()=>{
 const rawData=JSON.stringify({quotes:[{issueAge:40,gender:"หญิง",sumAssured:100000,annualPremium:90000,policyValues:{10:{deathBenefit:901000}},scenarios:{"1":{rows:{2:{cashDividend:1288},10:{terminalDeath:2000}},totalDividend:10000}}}]});
 const r=calc({issueAge:40,gender:"หญิง",sumAssured:100000,rawData});assert.equal(r.rows[1].dividends["1"].cashDividend,2000);assert.equal(r.rows[2].dividends["1"].cashDividend,2000);assert.equal(r.rows[9].dividends["1"].deathTotal,985000);assert.ok(r.scenarios[0].totalDividend>10000);
});
test("age and sum limits enforced",()=>assert.throws(()=>calc({issueAge:0,gender:"หญิง",sumAssured:100000}),RangeError));

test("owner confirmed male 41 and female 28 exact tuples correct premiums for all nine years",()=>{
 for(const [issueAge,gender,annualPremium] of [[41,"ชาย",88300],[28,"หญิง",79000]]){
  const r=calc({issueAge,gender,sumAssured:100000});
  assert.equal(r.annualPremium,annualPremium);
  assert.equal(r.totalPremium,annualPremium*9);
  assert.equal(r.premiumStatus,"verifiedRate");
  assert.equal(r.rows.filter(z=>z.premium>0).length,9);
  assert.ok(r.rows.slice(0,9).every((z,i)=>z.premium===annualPremium&&z.cumulativePremium===(i+1)*annualPremium));
  assert.ok(r.rows.slice(9).every(z=>z.premium===0&&z.cumulativePremium===annualPremium*9));
  assert.ok(r.scenarios[0].totalDividend>0);
  assert.equal(r.rows[0].deathBenefit,null);
 }
});
test("shared rate applies by age to both genders and all sums",()=>{
 for(const input of [{issueAge:41,gender:"หญิง",sumAssured:100000},{issueAge:28,gender:"ชาย",sumAssured:100000},{issueAge:41,gender:"ชาย",sumAssured:200000},{issueAge:42,gender:"ชาย",sumAssured:100000}]){
  const r=calc(input);assert.equal(r.premiumStatus,"verifiedRate");assert.equal(r.sourceMode,"rate");assert.equal(r.annualPremium,Math.round(input.sumAssured*rates[input.issueAge]/10)/100);
 }
});
test("stale private scenario rows with different premium not applied to corrected quote",()=>{
 const rawData=JSON.stringify({quotes:[{issueAge:41,gender:"ชาย",sumAssured:100000,annualPremium:88212.5,policyValues:{1:{deathBenefit:100000}},scenarios:{"1":{totalDividend:5000,rows:{2:{cashDividend:500}}}}}]});
 const r=calc({issueAge:41,gender:"ชาย",sumAssured:100000,rawData});
 assert.equal(r.annualPremium,88300);assert.equal(r.rows[0].deathBenefit,null);assert.equal(r.rows[1].dividends["1"].cashDividend,2000);assert.ok(r.scenarios[0].totalDividend>0);
});

test("all 65 supported ages, both genders, several sums and nine paid years",()=>{
 for(let age=1;age<=65;age++)for(const gender of ["ชาย","หญิง"])for(const sumAssured of [100000,100001,250000,1000000]){
  const r=calc({issueAge:age,gender,sumAssured});
  const p=Math.round(sumAssured*rates[age]/10)/100;
  assert.equal(r.annualPremium,p);
  assert.equal(r.totalPremium,Math.round(p*900)/100);
  assert.equal(r.rows.filter(x=>x.premium>0).length,9);
  assert.equal(r.rows.at(-1).cumulativePremium,r.totalPremium);
  assert.equal(r.rows.at(-1).maturity,sumAssured*9);
  assert.ok(!("rates" in r)&&!("rateTable" in r));
 }
});
test("missing or invalid rates fail closed rather than estimate",()=>{
 for(const rawRates of [undefined,"bad",JSON.stringify({sourceVersion:"fixture",rates:Array(65).fill(900)})]){
  assert.throws(()=>calculate({issueAge:28,gender:"หญิง",sumAssured:100000,rawRates}),/rate table/);
 }
});

test("scenario 1 matches all 58 supplied iPoS+ rows for age 41 sum 100k",()=>{
 const r=calc({issueAge:41,gender:"ชาย",sumAssured:100000});
 const expectedTD=[0,0,0,0,0,0,0,0,0,84000,99000,123000,147000,171000,195000,219000,249000,279000,309000,339000,369000,405000,441000,477000,513000,549000,...Array.from({length:32},(_,i)=>591000+i*42000)];
 assert.equal(r.rows.length,58);assert.equal(expectedTD.length,58);
 for(const [i,row] of r.rows.entries()){
 const d=row.dividends["1"];assert.equal(d.terminalDeath,expectedTD[i]);
 const expected=i===0||i===57?0:i<=4?2000:i<=9?5000:i<=14?8000:i<=19?10000:i<=24?12000:14000;
 assert.equal(d.cashDividend,expected);assert.equal(row.baseCoverage,Math.min(i+1,9)*100000);
 }
 assert.equal(r.rows.at(-1).dividends["1"].terminalMaturity,1893000);assert.equal(r.rows.at(-1).dividends["1"].cashDividend,0);assert.equal(r.rows.at(-1).baseCoverage+1893000,2793000);
 assert.equal(r.rows[9].dividends["2"].terminalDeath,144000);assert.equal(r.rows[9].dividends["3"].terminalDeath,180000);
});