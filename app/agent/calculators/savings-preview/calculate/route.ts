import { NextResponse } from "next/server";
import { canAccessSavingsPreview } from "@/lib/savings-preview-access";
import { calculateSavingsFoundation } from "@/lib/savings-foundation.mjs";
import { calculateTerm } from "@/lib/term-qa.mjs";
import { calculateLifetimeV2 } from "@/lib/lifetime-income-v2.mjs";
import { resolvePreviewPremium } from "@/lib/savings-preview-config.mjs";
import { estimateUniversalDeathBenefit } from "@/lib/saving-sure-universal-qa.mjs";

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
    // Years 11–24 are omitted from the brochure. Do not invent verified surrender values.
    // V1.6: a separately labeled experimental death-benefit fit for years 18–24 only.
    // For other sums, only scale the same female entry age and proportional premium.
    // This is an unverified QA estimate, not an official surrender-rate table.
    const proportionalPremium = Math.round((101508 * input.sumAssured / 400000 + Number.EPSILON) * 100) / 100;
    const sameBrochureBasis = input.issueAge===35 && input.gender==="หญิง" &&
      Number.isSafeInteger(input.sumAssured) && result.annualPremium===proportionalPremium;
    const reference = sameBrochureBasis && input.sumAssured===400000;
    // Female issue ages 25 and 35 agree at displayed ages 71–98 in the supplied AIA examples.
    // Reuse the existing female brochure basis by attained age (no additional rate array).
    // Other issue ages and scaling the age-25 example to different sums remain unverified.
    const sharedFemale25Basis = input.issueAge===25 && input.gender==="หญิง" &&
      Number.isSafeInteger(input.sumAssured) &&
      result.annualPremium===Math.round((19253 * input.sumAssured / 100000 + Number.EPSILON)*100)/100;
    // Male age-35 sample: reuse existing age-15 basis for attained ages 71–98.
    // The earlier difference is an empirical piecewise cubic QA fit, NOT a general AIA actuarial formula.
    // Do not apply outside the verified issue age and proportional premium basis.
    const sameMaleBasis = input.issueAge===35 && input.gender==="ชาย" &&
      Number.isSafeInteger(input.sumAssured) && result.annualPremium===proportionalPremium;
    const surrenderEarly=[6400,72400,184400,286800,409200,502000,596800,694000,793600,895600];
    const surrenderLater=[1242800,1226800,1210800,1194800,1178800,1163600,1140400,1117600,1096000,1074800,1055200,1029600,1006000,984400,964400,946000,921600,898400,877200,857200,839600,815600,793600,772400,753200,735600,712400,690000,668400,648800,630800,607600,585200,563600,542800,520800,489200,448800,390800,400000];
    // Exact supplied AIA QA screenshot: issue age 15, sum 100,000, annual premium 14,607.
    // Gender is not explicitly shown in the screenshot; label this as an illustrative reference,
    // not a verified gender-specific schedule or a general surrender-value model.
    const screenReference=input.issueAge===15 && input.sumAssured===100000 && result.annualPremium===14607;
    const screenDeathByAge35=[154300,158100,161900,165900,170000,174300,178600,183100,187700,192400,197300,202300,207500,212900,218400,224100,230000,236200,242600,249200,256100,263300,270800,278600,274900,271300,267900,264700,261800,259200,254800,250600,246500,242700,239200,234000,229100,224500,220300,216600,211400,206500,202100,198200,194800,189900,185400,181300,177600,174300,169400,164800,160300,156200,152600,147600,142800,138200,133600,128800,121500,111900,100000,100000];
    return reply({plan:result.plan,annualPremium:result.annualPremium,totalPremium:result.totalPremium,
      totalGuaranteedSurvival:result.totalGuaranteedSurvival,source:premium.source,isSalesReady:false,deathEngineVersion:"2.0-qa",
      rows:result.rows.map(({year,ageStart,ageEnd,premium,cash,maturity,cumulativePremium,cumulativeCash,deathBenefitFloor})=>{
        const sharedFemaleAgeRow = sharedFemale25Basis && ageStart>=71 && ageStart<=98;
        const referenceSurrender=sameBrochureBasis?(year<=10?surrenderEarly[year-1]:year>=25?surrenderLater[year-25]:undefined)
          :sharedFemaleAgeRow?surrenderLater[ageStart-59]:undefined;
        const surrender=typeof referenceSurrender==="number"
          ?Math.round((referenceSurrender * input.sumAssured / 400000 + Number.EPSILON) * 100) / 100
          :undefined;
        const screenshotDeath=screenReference && ageStart>=35 && ageStart<=98?screenDeathByAge35[ageStart-35]:undefined;
        // Empirical QA fit to the existing age-15 reference, calibrated with the age-35
        // sample at attained ages 52, 53, 55. This is not an AIA actuarial formula.
        // Normalize to 1,000 sum assured; limit application to matching brochure basis.
        const fittedRate = sameBrochureBasis && year>=18 && year<=24
          ? screenDeathByAge35[ageStart-35]/100 + Math.min(361,353+3*(ageStart-52))
          : undefined;
        const maleAdjustment = (a:number) => {
          if(a>=71)return 0;
          if(a<63){const t=a-55;return Math.round(157.56122-2.95238*t-0.52041*t*t-0.01701*t*t*t);}
          const t=a-63;
          return Math.round(93.36667-15.73333*t-0.06667*t*t+0.06667*t*t*t);
        };
        const maleRate = sameMaleBasis && ageStart>=55 && ageStart<=98
          ? screenDeathByAge35[ageStart-35]/100 + maleAdjustment(ageStart)
          : undefined;
        const maleDeath = typeof maleRate==="number"
          ? Math.round((maleRate*input.sumAssured/1000+Number.EPSILON)*100)/100
          : undefined;
        // V1.9: empirical quartic fit for the female issue-age-25 sample only.
        // Before first cashback fit normalized benefit; afterwards fit the difference
        // from the existing female issue-age-35 brochure basis. Rounded to whole
        // baht per 1,000 sum assured. Calibrated on the supplied sample, not an
        // independently validated actuarial formula. Never extrapolate to other ages.
        let female25Rate: number | undefined;
        if(sharedFemale25Basis && ageStart>=41 && ageStart<=70){
          if(ageStart<=58){
            const x=2*(ageStart-41)/17-1;
            female25Rate=Math.round(2493.40309+x*(522.507022+x*(62.9916771+x*(8.4443216+x*1.2734209))));
          }else{
            const x=2*(ageStart-59)/11-1;
            female25Rate=surrenderLater[ageStart-59]/400-Math.round(37.8292974+x*(-32.0989947+x*(-15.5187703+x*(4.2154521+x*7.1894729))));
          }
        }
        const female25Death = typeof female25Rate==="number"
          ? Math.round((female25Rate*input.sumAssured/1000+Number.EPSILON)*100)/100
          : undefined;
        const fittedDeath = typeof fittedRate==="number"
          ? Math.round((fittedRate * input.sumAssured/1000 + Number.EPSILON)*100)/100
          : undefined;
        // Preserve V1.9 anchor outputs including their existing floor-only rows.
        // Every other valid age/sex/sum combination uses the labeled QA model.
        const legacyBasis=screenReference||sameBrochureBasis||sameMaleBasis||sharedFemale25Basis;
        const universal=legacyBasis?null:estimateUniversalDeathBenefit({
          issueAge:input.issueAge,gender:input.gender,sumAssured:input.sumAssured,year,ageStart,deathBenefitFloor,
          earlyFemale:surrenderEarly,laterFemale:surrenderLater,reference15:screenDeathByAge35
        });
        return {year,ageStart,ageEnd,premium,cash,maturity,cumulativePremium,cumulativeCash,
          deathBenefit:typeof screenshotDeath==="number"?screenshotDeath:typeof surrender==="number"?Math.max(deathBenefitFloor,surrender):typeof fittedDeath==="number"?Math.max(deathBenefitFloor,fittedDeath):typeof maleDeath==="number"?Math.max(deathBenefitFloor,maleDeath):typeof female25Death==="number"?Math.max(deathBenefitFloor,female25Death):universal?.deathBenefit??null,
          deathBenefitFloor,deathStatus:typeof screenshotDeath==="number"?"screenReference":typeof surrender==="number"?(sharedFemaleAgeRow?"sharedFemaleBasisQA":reference?"brochureReference":"brochureScaledQA"):typeof fittedDeath==="number"?"fittedModelQA":typeof maleDeath==="number"?(ageStart>=71?"sharedMaleBasisQA":"fittedModelQA"):typeof female25Death==="number"?"fittedModelQA":universal?.deathStatus??"qaFloor"};
      })});
  } catch(e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg.includes("rate configuration") || msg.includes("rate table"))
      return reply({error:"ยังไม่ได้ตั้งค่าตารางเบี้ยส่วนตัวที่ตรวจสอบแล้ว"},503);
    return reply({error:"กรุณาตรวจสอบอายุ ทุนประกัน และเบี้ยรายปีที่กรอก"},400);
  }
}
