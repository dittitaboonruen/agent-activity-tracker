// Internal preview only. This module contains no private ratebook values.
export function previewEnabled(env) {
  return env.SAVINGS_PREVIEW_ENABLED === "1" &&
    (env.VERCEL_ENV === "preview" || (!env.VERCEL_ENV && env.NODE_ENV === "development"));
}
export function parseSavingSureRates(raw) {
  if (!raw) return null;
  let value;
  try { value = JSON.parse(raw); } catch { throw new Error("Invalid private rate configuration"); }
  if (!value || typeof value.sourceVersion !== "string" || !value.sourceVersion.trim() ||
      !Array.isArray(value.rates) || value.rates.length !== 51 ||
      !value.rates.every(n => typeof n === "number" && Number.isFinite(n) && n > 0))
    throw new Error("Invalid private rate configuration");
  return value;
}
export function resolvePreviewPremium({plan, issueAge, sumAssured, annualPremium, rawRates}) {
  if (!["savingSure","lifetimeIncome"].includes(plan) || !Number.isInteger(issueAge) ||
      issueAge < 1 || issueAge > (plan === "savingSure" ? 50 : 65) ||
      !Number.isSafeInteger(sumAssured) || sumAssured < 100000 || sumAssured > 1000000000)
    throw new RangeError("Invalid preview inputs");
  if (plan === "savingSure") {
    const table = parseSavingSureRates(rawRates);
    if (table) return {ratePer1000:table.rates[issueAge], source:table.sourceVersion};
    if (issueAge === 35 && sumAssured === 400000)
      return {annualPremium:101508, source:"Brochure Saving Sure — ตัวอย่างอายุ 35 ปี"};
    throw new Error("Private Saving Sure rate table is not configured");
  }
  if (typeof annualPremium !== "number" || !Number.isFinite(annualPremium) || annualPremium <= 0 || annualPremium > 1000000000)
    throw new RangeError("Enter the annual premium verified against an AIA illustration");
  return {annualPremium,source:"เบี้ยรายปีที่ผู้ทดสอบกรอกเอง — ยังไม่ตรวจสอบโดยระบบ"};
}
