// Internal development foundation. Not an approved sales illustration.
// Supply verified premium/rate, surrender and dividend data from an authorised source.
// No ratebook or confidential data is included in this public repository.
const plans = Object.freeze({
  savingSure: { maxAge: 50, payYears: 10, maturityPct: 100 },
  lifetimeIncome: { maxAge: 65, payYears: 9, maturityPct: 900 },
});

const money = n => Math.round((n + Number.EPSILON) * 100) / 100;
export function calculateSavingsFoundation({plan, issueAge, sumAssured, annualPremium, ratePer1000}) {
  const p = plans[plan];
  if (!p || !Number.isInteger(issueAge) || issueAge < 1 || issueAge > p.maxAge ||
      !Number.isFinite(sumAssured) || sumAssured < 100000)
    throw new RangeError("Invalid input; infant age and underwriting rules require separate validation");
  if (annualPremium == null && ratePer1000 != null && Number.isFinite(ratePer1000) && ratePer1000 > 0)
    annualPremium = money(sumAssured * ratePer1000 / 1000);
  if (!Number.isFinite(annualPremium) || annualPremium <= 0)
    throw new RangeError("Verified premium is required");
  const rows = [];
  let cumulativePremium = 0, cumulativeCash = 0;
  for (let year = 1; year <= 99 - issueAge; year++) {
    const ageStart = issueAge + year - 1, ageEnd = ageStart + 1;
    const premium = year <= p.payYears ? money(annualPremium) : 0;
    cumulativePremium = money(cumulativePremium + premium);
    let pct = 0;
    if (ageEnd !== 99) {
      if (plan === "savingSure" && ageEnd >= 60)
        pct = ageEnd <= 65 ? 12 : ageEnd <= 70 ? 14 : ageEnd <= 75 ? 16 : ageEnd <= 80 ? 18 : ageEnd <= 85 ? 20 : ageEnd <= 90 ? 22 : ageEnd <= 95 ? 24 : 26;
      if (plan === "lifetimeIncome" && year >= 2) pct = year <= 10 ? 1 : year <= 20 ? 2 : 3;
    }
    const cash = money(sumAssured * pct / 100);
    const maturity = ageEnd === 99 ? money(sumAssured * p.maturityPct / 100) : 0;
    const coverageFactor = plan === "savingSure" ? 1 : Math.min(year,9);
    const premiumFactor = plan === "savingSure" ? 1.05 : 1.01;
    // Separate conditional floor, before the current year's survival payment.
    // Actual death benefit must compare with verified surrender value and event timing.
    const deathBenefitFloor = money(Math.max(sumAssured * coverageFactor, cumulativePremium * premiumFactor - cumulativeCash));
    cumulativeCash = money(cumulativeCash + cash);
    rows.push({year,ageStart,ageEnd,premium,cash,maturity,cumulativePremium,cumulativeCash,
      deathBenefitFloor,surrenderValue:null,deathBenefit:null,cashDividend:null,terminalDividend:null});
  }
  return {plan,annualPremium:money(annualPremium),rows,
    totalPremium:cumulativePremium,totalGuaranteedSurvival:money(cumulativeCash+rows.at(-1).maturity),
    isSalesReady:false};
}
