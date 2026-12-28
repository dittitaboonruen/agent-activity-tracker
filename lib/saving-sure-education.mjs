// Saving Sure educational survival-only calculator. No private rate values in source.
export function parseSavingSureEducationRates(raw) {
 if(typeof raw!=="string"||!raw)return null;
 try {
  const table=JSON.parse(raw);
  if(!table||typeof table.sourceVersion!=="string"||!table.sourceVersion.trim()||!Array.isArray(table.rates)||table.rates.length!==51||!table.rates.every(n=>typeof n==="number"&&Number.isFinite(n)&&n>0))return null;
  return table;
 } catch {return null;}
}
export function savingSureEducationConfigured(env) {
 return env.SAVING_SURE_EDUCATION_ENABLED==="1"&&!!parseSavingSureEducationRates(env.SAVINGS_SURE_RATES_JSON);
}
const money=n=>Math.round((n+Number.EPSILON)*100)/100;
export function calculateSavingSureEducation({issueAge,sumAssured,gender,rawRates}) {
 if(!Number.isInteger(issueAge)||issueAge<1||issueAge>50||!Number.isSafeInteger(sumAssured)||sumAssured<100000||sumAssured>50000000||!["ชาย","หญิง"].includes(gender))throw new RangeError("Invalid inputs");
 const table=parseSavingSureEducationRates(rawRates);
 if(!table)throw new Error("Saving Sure rates unavailable");
 const annualPremium=money(sumAssured*table.rates[issueAge]/1000);
 if(!Number.isFinite(annualPremium)||annualPremium<=0)throw new Error("Saving Sure rates unavailable");
 let cumulativePremium=0,cumulativeCash=0;
 const rows=[];
 for(let year=1;year<=99-issueAge;year++){
  const ageStart=issueAge+year-1,ageEnd=ageStart+1;
  const premium=year<=10?annualPremium:0;
  cumulativePremium=money(cumulativePremium+premium);
  const pct=ageEnd<60||ageEnd===99?0:ageEnd<=65?12:ageEnd<=70?14:ageEnd<=75?16:ageEnd<=80?18:ageEnd<=85?20:ageEnd<=90?22:ageEnd<=95?24:26;
  const cash=money(sumAssured*pct/100),maturity=ageEnd===99?sumAssured:0;
  cumulativeCash=money(cumulativeCash+cash);
  rows.push({year,ageStart,ageEnd,premium,cash,maturity,cumulativePremium,cumulativeCash});
 }
 return {plan:"savingSure",source:table.sourceVersion,annualPremium,totalPremium:cumulativePremium,totalGuaranteedSurvival:money(cumulativeCash+rows.at(-1).maturity),rows,isSalesReady:false};
}
