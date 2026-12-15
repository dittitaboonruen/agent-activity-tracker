// Preview-only calculation. Missing private data is null, never estimated.
const money=n=>Math.round((n+Number.EPSILON)*100)/100;
const validMoney=n=>typeof n==="number"&&Number.isFinite(n)&&n>=0;
const amount=n=>validMoney(n)?n:null;
const read=raw=>{if(!raw)return {};const o=JSON.parse(raw);if(!o||typeof o!=="object"||Array.isArray(o))throw Error("Invalid 9/99 data configuration");return o;};
export function calculateLifetimeV2({issueAge,gender,sumAssured,reference=false,rawData}){
  if(!Number.isInteger(issueAge)||issueAge<1||issueAge>65||!["ชาย","หญิง"].includes(gender)||!Number.isSafeInteger(sumAssured)||sumAssured<100000||sumAssured>50000000)throw RangeError("Invalid lifetime input");
  const data=read(rawData);
  const ref=reference===true&&issueAge===51&&sumAssured===100000;
  if(reference&&!ref)throw RangeError("Reference case must match AIA sample");
  const exact=ref?data.reference:(data.quotes||[]).find(q=>q.issueAge===issueAge&&q.gender===gender&&q.sumAssured===sumAssured);
  const rate=!ref&&(data.rates||[]).find(r=>r.issueAge===issueAge&&r.gender===gender&&r.linearConfirmed===true&&validMoney(r.ratePer1000)&&r.ratePer1000>0);
  const premium=validMoney(exact?.annualPremium)&&exact.annualPremium>0?exact.annualPremium:rate?money(sumAssured*rate.ratePer1000/1000):null;
  const scenarios=["1","2","3"].map(id=>({id,totalDividend:amount(exact?.scenarios?.[id]?.totalDividend),rows:exact?.scenarios?.[id]?.rows||{}}));
  const rows=[];let cumulativeCash=0,cumulativePremium=0;
  for(let year=1;year<=99-issueAge;year++){
    const ageStart=issueAge+year-1,ageEnd=ageStart+1,mature=ageEnd===99;
    const cashPct=mature||year===1?0:year<=10?1:year<=20?2:3;
    const cash=money(sumAssured*cashPct/100),maturity=mature?money(sumAssured*9):0;
    const paid=year<=9?premium:0;
    if(paid!==null)cumulativePremium=money(cumulativePremium+paid);
    const baseCoverage=money(sumAssured*Math.min(year,9));
    const surrenderValue=amount(exact?.policyValues?.[year]?.surrenderValue);
    const verifiedDeath=amount(exact?.policyValues?.[year]?.deathBenefit);
    const deathFloor=premium===null?null:money(Math.max(baseCoverage,cumulativePremium*1.01-cumulativeCash));
    const deathBenefit=verifiedDeath!==null?verifiedDeath:surrenderValue!==null&&deathFloor!==null?Math.max(deathFloor,surrenderValue):null;
    cumulativeCash=money(cumulativeCash+cash);
    const dividends={};
    for(const s of scenarios){
      const row=s.rows[year];
      const cashDividend=year===1?0:amount(row?.cashDividend);
      const terminalDeath=year<10?0:amount(row?.terminalDeath);
      const terminalSurrender=year<10?0:amount(row?.terminalSurrender);
      dividends[s.id]={cashDividend,terminalDeath,terminalSurrender,minimum:0,deathTotal:deathBenefit!==null&&terminalDeath!==null?money(deathBenefit+terminalDeath):null,surrenderTotal:surrenderValue!==null&&terminalSurrender!==null?money(surrenderValue+terminalSurrender):null};
    }
    rows.push({year,ageStart,ageEnd,cash,maturity,cashPct,premium:paid,cumulativePremium:premium===null?null:cumulativePremium,cumulativeCash,baseCoverage,deathBenefit,surrenderValue,dividends});
  }
  const guaranteed=money(cumulativeCash+rows.at(-1).maturity);
  return {plan:"lifetimeIncome",reference:ref,annualPremium:premium,totalPremium:premium===null?null:money(premium*9),totalGuaranteedSurvival:guaranteed,totalCash:cumulativeCash,maturity:rows.at(-1).maturity,rows,scenarios:scenarios.map(s=>({id:s.id,totalDividend:s.totalDividend,totalSurvival:s.totalDividend===null?null:money(guaranteed+s.totalDividend)})),source:ref?"AIA QA reference — age 51, sum 100,000; gender unverified":premium===null?"No verified premium for selected age, gender and sum":typeof data.sourceVersion==="string"?data.sourceVersion:"Private verified data",isSalesReady:false};
}
