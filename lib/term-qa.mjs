// Internal QA rate table is supplied only by the server environment.
const maxAge={5:59,10:55,15:50,20:45};
export function calculateTerm({term,issueAge,gender,sumAssured,rawRates}){
 if(!Object.hasOwn(maxAge,term)||typeof term!=="number"||!Number.isInteger(issueAge)||issueAge<20||issueAge>maxAge[term]||!["ชาย","หญิง"].includes(gender)||!Number.isSafeInteger(sumAssured)||sumAssured<350000||sumAssured>50000000)throw new RangeError("Invalid Term inputs");
 const data=JSON.parse(rawRates||"null");
 if(!data?.rates||typeof data.sourceVersion!=="string")throw Error("Invalid rate configuration");
 for(const t of [5,10,15,20])for(const g of ["ชาย","หญิง"]){const a=data.rates[t]?.[g];if(!Array.isArray(a)||a.length!==maxAge[t]-19||a.some(v=>typeof v!=="number"||!Number.isFinite(v)||v<=1))throw Error("Invalid rate table");}
 const rate=data.rates[term][gender][issueAge-20],discountRate=sumAssured>=1000000?1:sumAssured>=500000?.5:0;
 const money=n=>Math.round(n*100)/100;
 const standardPremium=money(sumAssured*rate/1000),discount=money(sumAssured*discountRate/1000),annualPremium=money(sumAssured*(rate-discountRate)/1000);
 return {term,issueAge,sumAssured,standardPremium,discount,annualPremium,totalPremium:money(annualPremium*term),source:data.sourceVersion,isSalesReady:false,rows:Array.from({length:term},(_,i)=>({year:i+1,age:issueAge+i,premium:annualPremium,cumulative:money(annualPremium*(i+1)),coverage:sumAssured}))};
}
