import { NextResponse } from "next/server";
import { canUseLifetimeIncomeEducation } from "@/lib/lifetime-income-education-access";
import { calculateLifetimeDesign } from "@/lib/lifetime-income-design.mjs";
export const dynamic="force-dynamic";
export const runtime="nodejs";
function reply(body:unknown,status=200){return NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"}});}
export async function POST(request:Request){
 if(!(await canUseLifetimeIncomeEducation()))return reply({error:"ยังไม่เปิดให้คำนวณ"},404);
 if(request.headers.get("origin")!==new URL(request.url).origin)return reply({error:"Invalid origin"},403);
 try{
  const input=await request.json();
  if(input?.plan!=="lifetimeIncome"||typeof input.issueAge!=="number"||typeof input.sumAssured!=="number")return reply({error:"ข้อมูลไม่ถูกต้อง"},400);
  const result=calculateLifetimeDesign({issueAge:input.issueAge,gender:input.gender,sumAssured:input.sumAssured,rawRates:process.env.LIFETIME_INCOME_EDUCATION_RATES_JSON});
  // Public educational view only: no private quotes, raw rates, surrender or actual death benefit.
  const {plan,annualPremium,totalPremium,totalCash,maturity,dividendBasis,dividendIllustrative,premiumStatus,isSalesReady}=result;
  return reply({plan,annualPremium,totalPremium,totalCash,maturity,dividendBasis,dividendIllustrative,premiumStatus,isSalesReady,
   rows:result.rows.map(({year,ageStart,ageEnd,cash,maturity,premium,baseCoverage,dividends})=>({year,ageStart,ageEnd,cash,maturity,premium,baseCoverage,
    dividends:Object.fromEntries(Object.entries(dividends).map(([id,{cashDividend,terminalDeath,terminalMaturity}])=>[id,{cashDividend,terminalDeath,terminalMaturity}]))})),
   scenarios:result.scenarios.map(({id})=>({id}))});
 }catch(e){return e instanceof RangeError?reply({error:"กรุณาตรวจสอบอายุเต็มปี 1–65 ปี เพศ และทุนประกัน"},400):reply({error:"กรุณาตรวจสอบข้อมูลจาก AIA ONE (iPoS+)"},503);}
}
