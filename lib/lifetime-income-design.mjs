import {calculateLifetimeV2} from "./lifetime-income-v2.mjs";
import {BROCHURE_ROWS,BROCHURE_TOTALS} from "./lifetime-income-brochure-sample.mjs";
const valid=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
const amount=v=>valid(v)?v:null;
const money=v=>Math.round((v+Number.EPSILON)*100)/100;
// Exact iPoS+ comparison values reported by the QA owner on 28 Dec 2026.
// Restrict to the stated age, gender, and sum assured; never extrapolate these
// into a universal rate or use them for other ages/sexes/sums.
const ownerConfirmedQuotes=Object.freeze([
 {issueAge:41,gender:"ชาย",sumAssured:100000,annualPremium:88300},
 {issueAge:28,gender:"หญิง",sumAssured:100000,annualPremium:79000}
]);
export function calculateLifetimeDesign(input){
 const b=calculateLifetimeV2(input);
 const brochure=input.issueAge===35&&input.gender==="หญิง"&&input.sumAssured===119190&&!input.reference;
 const table=input.rawData?JSON.parse(input.rawData):{};
 const confirmed=!input.reference?ownerConfirmedQuotes.find(q=>q.issueAge===input.issueAge&&q.gender===input.gender&&q.sumAssured===input.sumAssured):undefined;
 const storedExact=input.reference===true?table.reference:(table.quotes||[]).find(q=>q.issueAge===input.issueAge&&q.gender===input.gender&&q.sumAssured===input.sumAssured);
 // Retain scenario/death rows only if their underlying premium matches this quote.
 const exact=confirmed&&storedExact?.annualPremium!==confirmed.annualPremium?undefined:storedExact;
 const base=brochure?{...b,...BROCHURE_TOTALS,source:"AIA Brochure ก.ย. 2569 หน้า 8–9 — ตัวอย่างหญิง 35 ปี ทุน 119,190",premiumStatus:"brochureQuote",sourceMode:"brochure"}:confirmed?{...b,annualPremium:confirmed.annualPremium,totalPremium:confirmed.annualPremium*9,premiumStatus:"qaConfirmedQuote",sourceMode:"quote",source:"iPoS+ ตามผลเทียบที่คุณไนส์แจ้ง 28 ธ.ค. 2569 — เฉพาะอายุ "+confirmed.issueAge+" ปี / "+confirmed.gender+" / ทุน 100,000"}:{...b,sourceMode:input.reference?"reference":b.premiumStatus==="qaEstimate"?"estimate":"quote"};
 let cumulativeCash=0;
 const rows=b.rows.map((r,i)=>{
  const mature=r.maturity>0;
  const ref=brochure?BROCHURE_ROWS[i]:null;
  const cash=ref?(mature?0:ref[0]):r.cash;
  const maturity=ref&&mature?ref[0]:r.maturity;
  cumulativeCash=money(cumulativeCash+cash);
  const deathBenefit=ref?ref[4]:amount(exact?.policyValues?.[r.year]?.deathBenefit);
  const dividends={};
  for(const id of ["1","2","3"]){
   const j=Number(id)-1,q=exact?.scenarios?.[id]?.rows?.[r.year];
   const terminalDeath=r.year<10?0:ref?amount(ref[5+j]):amount(q?.terminalDeath);
   const cashDividend=r.year===1||mature?0:ref?amount(ref[1+j]):amount(q?.cashDividend);
   const terminalMaturity=!mature?0:ref?amount(ref[1+j]):amount(q?.terminalMaturity);
   const deathTotal=deathBenefit!==null&&terminalDeath!==null?money(deathBenefit+terminalDeath):null;
   dividends[id]={cashDividend,terminalDeath,terminalMaturity,deathTotal};
  }
  // Do not output surrender amounts, death floors or estimated cash dividends.
  return {year:r.year,ageStart:r.ageStart,ageEnd:r.ageEnd,cash,maturity,cashPct:r.cashPct,premium:(brochure||confirmed)?(r.year<=9?base.annualPremium:0):r.premium,
   cumulativePremium:(brochure||confirmed)?Math.min(r.year,9)*base.annualPremium:r.cumulativePremium,cumulativeCash,baseCoverage:r.baseCoverage,deathBenefit,dividends};
 });
 const scenarios=["1","2","3"].map(id=>{
   const j=Number(id)-1,totalDividend=brochure?BROCHURE_TOTALS.totalDividend[j]:amount(exact?.scenarios?.[id]?.totalDividend);
   return {id,totalDividend,totalSurvival:totalDividend===null?null:money(base.totalGuaranteedSurvival+totalDividend),terminalMaturity:rows.at(-1).dividends[id].terminalMaturity};
 });
 return {plan:"lifetimeIncome",reference:b.reference,premiumStatus:base.premiumStatus,sourceMode:base.sourceMode,dividendIllustrative:true,annualPremium:base.annualPremium,totalPremium:base.totalPremium,totalGuaranteedSurvival:base.totalGuaranteedSurvival,totalCash:base.totalCash,maturity:base.maturity,source:base.source,isSalesReady:false,rows,scenarios};
}
