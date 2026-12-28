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
    // Saving Sure preliminary savings view: expose survival values only.
    // Preserve the old death-benefit model in version history; do not return
    // any estimated death benefit, floor, surrender value, or status.
    return reply({plan:result.plan,annualPremium:result.annualPremium,totalPremium:result.totalPremium,
      totalGuaranteedSurvival:result.totalGuaranteedSurvival,source:premium.source,isSalesReady:false,
      rows:result.rows.map(({year,ageStart,ageEnd,premium,cash,maturity,cumulativePremium,cumulativeCash})=>
        ({year,ageStart,ageEnd,premium,cash,maturity,cumulativePremium,cumulativeCash}))});
  } catch(e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg.includes("rate configuration") || msg.includes("rate table"))
      return reply({error:"ยังไม่ได้ตั้งค่าตารางเบี้ยส่วนตัวที่ตรวจสอบแล้ว"},503);
    return reply({error:"กรุณาตรวจสอบอายุ ทุนประกัน และเบี้ยรายปีที่กรอก"},400);
  }
}
