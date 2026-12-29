// Preview-only. Proportional QA estimates are explicitly distinguished from verified quotes.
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
  // Brochure p.8–9: female age 35, premium 100,000 for displayed SA 119,190.
  // Preserve the exact brochure example; use rounded rate 839 for proportional QA only.
  const brochure=issueAge===35&&gender==="หญิง";
  const age51=issueAge===51&&validMoney(data.reference?.annualPremium)&&data.reference.annualPremium>0;
  const verified=validMoney(exact?.annualPremium)&&exact.annualPremium>0;
  const brochureExact=brochure&&sumAssured===119190&&!ref;
  // User-approved internal QA model: interpolation and extrapolation only.
  // No sex adjustment can be inferred from the two available anchors.
  // AIA comparison confirmed by QA owner 15 Dec 2026: male 35, SA 100k, premium 83,900.
  const male35=issueAge===35&&gender==="ชาย";
  const male35Exact=male35&&sumAssured===100000;
  const anchor35=83900;
  const anchor51=age51?data.reference.annualPremium:95400;
  const modelRate=anchor35+(issueAge-35)*(95400-anchor35)/16;
  const premium=verified?exact.annualPremium:rate?money(sumAssured*rate.ratePer1000/1000):brochureExact?100000:brochure||male35?money(sumAssured*839/1000):age51?money(sumAssured*anchor51/100000):money(sumAssured*modelRate/100000);
  const premiumStatus=verified?(ref?"reference":"verifiedQuote"):rate?"verifiedRate":male35Exact?"qaConfirmedQuote":brochureExact?"brochureQuote":premium!==null?"qaEstimate":"missing";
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
      const factors=year<=5?[.02,.04,.05]:year<=10?[.05,.08,.10]:year<=15?[.08,.12,.15]:year<=20?[.10,.15,.18]:year<=25?[.12,.18,.21]:[.14,.20,.23];
      // Patterns observed in brochure and early iPOS rows; illustrative, not official factors.
      const cashDividend=year===1?0:amount(row?.cashDividend)??(!mature?money(sumAssured*factors[Number(s.id)-1]):null);
      const terminalDeath=year<10?0:amount(row?.terminalDeath);
      const terminalSurrender=year<10?0:amount(row?.terminalSurrender);
      dividends[s.id]={cashDividend,terminalDeath,terminalSurrender,minimum:0,deathTotal:deathBenefit!==null&&terminalDeath!==null?money(deathBenefit+terminalDeath):null,surrenderTotal:surrenderValue!==null&&terminalSurrender!==null?money(surrenderValue+terminalSurrender):null};
    }
    rows.push({year,ageStart,ageEnd,cash,maturity,cashPct,premium:paid,cumulativePremium:premium===null?null:cumulativePremium,cumulativeCash,baseCoverage,deathBenefit,surrenderValue,dividends});
  }
  const guaranteed=money(cumulativeCash+rows.at(-1).maturity);
  return {plan:"lifetimeIncome",reference:ref,premiumStatus,dividendIllustrative:true,annualPremium:premium,totalPremium:premium===null?null:money(premium*9),totalGuaranteedSurvival:guaranteed,totalCash:cumulativeCash,maturity:rows.at(-1).maturity,rows,scenarios:scenarios.map(s=>({id:s.id,totalDividend:s.totalDividend,totalSurvival:s.totalDividend===null?null:money(guaranteed+s.totalDividend)})),source:ref?"AIA QA reference — age 51, sum 100,000; gender unverified":premiumStatus==="qaEstimate"?(brochure?"ประมาณการ Rate 839 จาก Brochure หญิงอายุ 35 ปี":male35?"ประมาณการ Rate 839 จาก AIA ชายอายุ 35 ปี":"แบบจำลอง QA จากอายุ 35 และ 51 ปี (ยังไม่แยกเพศ; นอกช่วงเป็น extrapolation)") :premiumStatus==="qaConfirmedQuote"?"AIA QA confirmed: ชาย 35 ปี ทุน 100,000 เบี้ย 83,900 (15 ธ.ค. 2569)":premiumStatus==="brochureQuote"?"Brochure หน้า 8–9 หญิงอายุ 35 ปี":premium===null?"ยังไม่มีอัตราเบี้ยอ้างอิงสำหรับอายุและเพศนี้":typeof data.sourceVersion==="string"?data.sourceVersion:"Private verified data",isSalesReady:false};
}
