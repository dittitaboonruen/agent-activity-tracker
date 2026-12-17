import { NextResponse } from "next/server";
import { canAccessSavingsPreview } from "@/lib/savings-preview-access";
import { calculateSavingsFoundation } from "@/lib/savings-foundation.mjs";
import { calculateTerm } from "@/lib/term-qa.mjs";
import { calculateLifetimeV2 } from "@/lib/lifetime-income-v2.mjs";
import { resolvePreviewPremium } from "@/lib/savings-preview-config.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
function reply(body:unknown,status=200) {
  return NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"}});
}
export async function POST(request:Request) {
  if (!(await canAccessSavingsPreview())) return reply({error:"ไม่พบหน้าทดลองหรือไม่มีสิทธิ์"},404);
  // Same-origin POST only. No client names, storage, or external API calls.
  if (request.headers.get("origin") !== new URL(request.url).origin) return reply({error:"Invalid origin"},403);
  try {
    const input = await request.json();
    if (!input || !["savingSure","lifetimeIncome","term"].includes(input.plan) ||
        typeof input.issueAge !== "number" || typeof input.sumAssured !== "number")
      return reply({error:"ข้อมูลไม่ถูกต้อง"},400);
    if (input.plan === "term") return reply(calculateTerm({term:input.term,issueAge:input.issueAge,gender:input.gender,sumAssured:input.sumAssured,rawRates:process.env.TERM_QA_RATES_JSON}));
    if (input.plan === "lifetimeIncome") {
      const result = calculateLifetimeV2({issueAge:input.issueAge,gender:input.gender,sumAssured:input.sumAssured,reference:input.reference===true,rawData:process.env.LIFETIME_INCOME_V2_DATA_JSON});
      return reply({...result,rows:result.rows.map(row=>{
        const {year,ageStart,ageEnd,cash,maturity,cashPct,premium,cumulativePremium,cumulativeCash,baseCoverage,deathBenefit,dividends}=row as {year:number;ageStart:number;ageEnd:number;cash:number;maturity:number;cashPct:number;premium:number|null;cumulativePremium:number|null;cumulativeCash:number;baseCoverage:number;deathBenefit:number|null;dividends:Record<string,{cashDividend:number|null;terminalDeath:number|null;deathTotal:number|null}>};
        return {year,ageStart,ageEnd,cash,maturity,cashPct,premium,cumulativePremium,cumulativeCash,baseCoverage,deathBenefit,dividends:Object.fromEntries(Object.entries(dividends).map(([id,d])=>[id,{cashDividend:d.cashDividend,terminalDeath:d.terminalDeath,deathTotal:d.deathTotal}]))};
      })});
    }
    const premium = resolvePreviewPremium({plan:input.plan,issueAge:input.issueAge,sumAssured:input.sumAssured,
      annualPremium:input.annualPremium,rawRates:process.env.SAVINGS_SURE_RATES_JSON});
    const result = calculateSavingsFoundation({plan:input.plan,issueAge:input.issueAge,sumAssured:input.sumAssured,
      annualPremium:premium.annualPremium,ratePer1000:premium.ratePer1000});
    // Saving Sure only: exact brochure example (SU0215450, 21/09/2023, pp.6–7).
    // Years 11–24 are omitted from the brochure; never interpolate surrender values.
    const reference = input.issueAge===35 && input.sumAssured===400000 && input.gender==="หญิง" && result.annualPremium===101508;
    const surrenderEarly=[6400,72400,184400,286800,409200,502000,596800,694000,793600,895600];
    const surrenderLater=[1242800,1226800,1210800,1194800,1178800,1163600,1140400,1117600,1096000,1074800,1055200,1029600,1006000,984400,964400,946000,921600,898400,877200,857200,839600,815600,793600,772400,753200,735600,712400,690000,668400,648800,630800,607600,585200,563600,542800,520800,489200,448800,390800,400000];
    return reply({plan:result.plan,annualPremium:result.annualPremium,totalPremium:result.totalPremium,
      totalGuaranteedSurvival:result.totalGuaranteedSurvival,source:premium.source,isSalesReady:false,
      rows:result.rows.map(({year,ageStart,ageEnd,premium,cash,maturity,cumulativePremium,cumulativeCash,deathBenefitFloor})=>{
        const surrender=reference?(year<=10?surrenderEarly[year-1]:year>=25?surrenderLater[year-25]:undefined):undefined;
        return {year,ageStart,ageEnd,premium,cash,maturity,cumulativePremium,cumulativeCash,
          deathBenefit:typeof surrender==="number"?Math.max(deathBenefitFloor,surrender):null,
          deathBenefitFloor,deathStatus:typeof surrender==="number"?"brochureReference":"qaFloor"};
      })});
  } catch(e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg.includes("rate configuration") || msg.includes("rate table"))
      return reply({error:"ยังไม่ได้ตั้งค่าตารางเบี้ยส่วนตัวที่ตรวจสอบแล้ว"},503);
    return reply({error:"กรุณาตรวจสอบอายุ ทุนประกัน และเบี้ยรายปีที่กรอก"},400);
  }
}
