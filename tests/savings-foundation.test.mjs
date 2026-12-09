import test from "node:test";
import assert from "node:assert/strict";
import {calculateSavingsFoundation as calc} from "../lib/savings-foundation.mjs";

test("Saving Sure matches brochure guaranteed totals and age boundaries",()=>{
  const r=calc({plan:"savingSure",issueAge:35,sumAssured:400000,annualPremium:101508});
  assert.equal(r.totalPremium,1015080);
  assert.equal(r.totalGuaranteedSurvival,3280000);
  assert.equal(r.rows[24].ageEnd,60);
  assert.equal(r.rows[24].cash,48000);
  assert.equal(r.rows.at(-1).maturity,400000);
  assert.equal(r.rows[3].deathBenefitFloor,426333.6);
  assert.equal(r.rows[3].deathBenefit,null);
});
test("9/99: guarantee schedule and no fabricated dividends",()=>{
  const r=calc({plan:"lifetimeIncome",issueAge:35,sumAssured:100000,annualPremium:85000});
  assert.equal(r.rows[0].cash,0);
  assert.equal(r.rows[1].cash,1000);
  assert.equal(r.rows[9].cash,1000);
  assert.equal(r.rows[10].cash,2000);
  assert.equal(r.rows[20].cash,3000);
  assert.equal(r.rows.at(-1).maturity,900000);
  assert.equal(r.rows[9].terminalDividend,null);
  assert.equal(r.isSalesReady,false);
});
test("Missing rate, ineligible age and low sum fail closed",()=>{
  assert.throws(()=>calc({plan:"lifetimeIncome",issueAge:35,sumAssured:100000}));
  assert.throws(()=>calc({plan:"savingSure",issueAge:51,sumAssured:100000,annualPremium:10000}));
  assert.throws(()=>calc({plan:"savingSure",issueAge:35,sumAssured:99999,annualPremium:10000}));
});
test("Verified rate injection",()=>{
  assert.equal(calc({plan:"savingSure",issueAge:35,sumAssured:400000,ratePer1000:253.77}).annualPremium,101508);
});
