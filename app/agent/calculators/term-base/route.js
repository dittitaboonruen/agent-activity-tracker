// Benefits Plus 2025, PDF page 5. Main policy only.
const maxAge={5:59,10:55,15:50,20:45};
function calculateTerm({term,issueAge,gender,sumAssured,rawRates}){
 if(!Object.hasOwn(maxAge,term)||typeof term!=="number"||!Number.isInteger(issueAge)||issueAge<20||issueAge>maxAge[term]||!["ชาย","หญิง"].includes(gender)||!Number.isSafeInteger(sumAssured)||sumAssured<350000||sumAssured>50000000)throw new RangeError("Invalid Term inputs");
 const data=JSON.parse(rawRates||"null");
 if(!data?.rates||data.sourceVersion!=="BP2025 page 5")throw Error("Invalid rate configuration");
 for(const t of [5,10,15,20])for(const g of ["ชาย","หญิง"]){const a=data.rates[t]?.[g];if(!Array.isArray(a)||a.length!==maxAge[t]-19||a.some(v=>typeof v!=="number"||!Number.isFinite(v)||v<=1))throw Error("Invalid rate table");}
 const rate=data.rates[term][gender][issueAge-20],discountRate=sumAssured>=1000000?1:sumAssured>=500000?.5:0;
 // Convert each rate per thousand to hundredths before multiplication.
 const price=units=>Math.floor((sumAssured*units+500)/1000)/100;
 const grossUnits=Math.round(rate*100),discountUnits=discountRate*100;
 const standardPremium=price(grossUnits),annualPremium=price(grossUnits-discountUnits);
 const discount=(Math.round(standardPremium*100)-Math.round(annualPremium*100))/100;
 const money=n=>Math.round(n*100)/100;
 return {term,issueAge,sumAssured,standardPremium,discount,annualPremium,totalPremium:money(annualPremium*term),rows:Array.from({length:term},(_,i)=>({year:i+1,age:issueAge+i,premium:annualPremium,cumulative:money(annualPremium*(i+1)),coverage:sumAssured}))};
}

export const dynamic='force-dynamic';
const reply=(payload,status=200)=>Response.json(payload,{status,headers:{'Cache-Control':'private, no-store'}});
function calculate(body){
 return calculateTerm({term:body.term,issueAge:body.issueAge,gender:body.gender,sumAssured:body.sumAssured,rawRates:process.env.TERM_BASE_RATES_V1});
}
export async function POST(request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return reply({error:'Invalid origin'},403);
 if(!request.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Invalid format'},415);
 try{
  const body=await request.json();
  if(!body||typeof body.term!=='number')return reply({error:'Invalid input'},400);
  return reply(calculate(body));
 }catch(e){
  if(e instanceof RangeError || e instanceof SyntaxError)return reply({error:'Invalid input'},400);
  return reply({error:'Term rates unavailable'},503);
 }
}
export async function GET(){
 try{
  const examples=[[5,1000000,2370],[10,1000000,1900],[15,1000000,1900],[20,1000000,2000],[20,350000,1050],[20,500000,1250]];
  const ready=examples.every(([term,sumAssured,expected])=>calculate({term,sumAssured,issueAge:25,gender:'หญิง'}).annualPremium===expected);
  return reply({ready},ready?200:503);
 }catch{return reply({ready:false},503);}
}
