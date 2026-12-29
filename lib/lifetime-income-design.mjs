import {calculateLifetimeV2} from "./lifetime-income-v2.mjs";
import {BROCHURE_ROWS,BROCHURE_TOTALS} from "./lifetime-income-brochure-sample.mjs";
const valid=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
const amount=v=>valid(v)?v:null;
const money=v=>Math.round((v+Number.EPSILON)*100)/100;
// Inferred from owner-supplied iPoS+ scenario 1 and public brochure examples; NOT an official AIA formula.
const DIVIDEND_RATES=[[2,5,8,10,12,14],[4,8,12,15,18,20],[5,10,15,18,21,23]];
const dividendRate=(year,j)=>year===1?0:DIVIDEND_RATES[j][Math.min(5,Math.floor((year-1)/5))];
// The QA endpoint injects the received standard annual rate table server-side.
// The complete table is never included in this source or returned to the browser.
export function parseLifetimeRateTable(rawRates){
 if(typeof rawRates!=="string"||!rawRates)throw Error("Lifetime rate table unavailable");
 let data;try{data=JSON.parse(rawRates);}catch{throw Error("Lifetime rate table invalid");}
 if(!data||typeof data.sourceVersion!=="string"||!data.sourceVersion.trim()||
   !Array.isArray(data.rates)||data.rates.length!==66||
   !data.rates.every(n=>Number.isSafeInteger(n)&&n>0))throw Error("Lifetime rate table invalid");
 return data;
}
export function calculateLifetimeDesign(input){
 // Reuse only the existing guaranteed benefit schedule and input validation.
 // Never use the legacy interpolated premium. Dividend model below is a QA-only inference.
 const b=calculateLifetimeV2({...input,rawData:undefined});
 const rateTable=parseLifetimeRateTable(input.rawRates);
 const brochure=input.issueAge===35&&input.gender==="หญิง"&&input.sumAssured===119190&&!input.reference;
 const rawPremium=money(input.sumAssured*rateTable.rates[input.issueAge]/1000);
 // Brochure sum assured is a displayed rounded reference; retain its printed quote.
 // Other sums are computed to satang; iPoS+ rounding remains a QA check.
 const premium=brochure?BROCHURE_TOTALS.annualPremium:rawPremium;
 const table=input.rawData?JSON.parse(input.rawData):{};
 const storedExact=input.reference===true?table.reference:(table.quotes||[]).find(q=>q.issueAge===input.issueAge&&q.gender===input.gender&&q.sumAssured===input.sumAssured);
 // Actual death benefit requires a matching verified quote. Non-brochure dividends are illustrative only.
 const exact=valid(storedExact?.annualPremium)&&money(storedExact.annualPremium)===premium?storedExact:undefined;
 const base=brochure?{...b,...BROCHURE_TOTALS,source:"AIA Brochure ก.ย. 2569 หน้า 8–9 — ตัวอย่างหญิง 35 ปี ทุน 119,190",premiumStatus:"brochureQuote",sourceMode:"brochure"}:
  {...b,annualPremium:premium,totalPremium:money(premium*9),premiumStatus:"verifiedRate",sourceMode:input.reference?"reference":"rate",source:rateTable.sourceVersion+(input.reference?" • กรณีอ้างอิง อายุ 51 ปี (เพศของข้อมูลผลประโยชน์เดิมยังไม่ยืนยัน)":" • อัตราชาย/หญิงร่วมกัน • รอเทียบการปัดเศษกับ iPoS+")};
 let cumulativeCash=0;
 const dividendAccum=[0,0,0];
 const rows=b.rows.map((r,i)=>{
  const mature=r.maturity>0;
  const ref=brochure?BROCHURE_ROWS[i]:null;
  const cash=ref?(mature?0:ref[0]):r.cash;
  const maturity=ref&&mature?ref[0]:r.maturity;
  cumulativeCash=money(cumulativeCash+cash);
  const deathBenefit=ref?ref[4]:amount(exact?.policyValues?.[r.year]?.deathBenefit);
  const dividends={};
  for(const id of ["1","2","3"]){
   const j=Number(id)-1;
   const modeledTerminal=money(dividendAccum[j]*3);
   const terminalDeath=r.year<10?0:ref?amount(ref[5+j]):modeledTerminal;
   const cashDividend=r.year===1||mature?0:ref?amount(ref[1+j]):money(input.sumAssured*dividendRate(r.year,j)/100);
   const terminalMaturity=!mature?0:ref?amount(ref[1+j]):modeledTerminal;
   // Terminal dividend uses ONLY prior policy years' ordinary dividends, never its own year or a prior terminal amount.
   if(!mature)dividendAccum[j]=money(dividendAccum[j]+(cashDividend??0));
   const deathTotal=deathBenefit!==null&&terminalDeath!==null?money(deathBenefit+terminalDeath):null;
   dividends[id]={cashDividend,terminalDeath,terminalMaturity,deathTotal};
  }
  // Do not output surrender amounts or an estimated actual death benefit.
  return {year:r.year,ageStart:r.ageStart,ageEnd:r.ageEnd,cash,maturity,cashPct:r.cashPct,premium:r.year<=9?base.annualPremium:0,
   cumulativePremium:money(Math.min(r.year,9)*base.annualPremium),cumulativeCash,baseCoverage:r.baseCoverage,deathBenefit,dividends};
 });
 const scenarios=["1","2","3"].map(id=>{
   const j=Number(id)-1,totalDividend=brochure?BROCHURE_TOTALS.totalDividend[j]:money(dividendAccum[j]+rows.at(-1).dividends[id].terminalMaturity);
   return {id,totalDividend,totalSurvival:totalDividend===null?null:money(base.totalGuaranteedSurvival+totalDividend),terminalMaturity:rows.at(-1).dividends[id].terminalMaturity};
 });
 return {plan:"lifetimeIncome",reference:b.reference,premiumStatus:base.premiumStatus,sourceMode:base.sourceMode,dividendIllustrative:true,dividendBasis:brochure?"brochure":"inferredQa",annualPremium:base.annualPremium,totalPremium:base.totalPremium,totalGuaranteedSurvival:base.totalGuaranteedSurvival,totalCash:base.totalCash,maturity:base.maturity,source:base.source,isSalesReady:false,rows,scenarios};
}
