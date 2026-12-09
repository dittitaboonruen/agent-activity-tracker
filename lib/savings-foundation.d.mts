export type SavingsPlan = "savingSure" | "lifetimeIncome";
export type SavingsRow = {year:number;ageStart:number;ageEnd:number;premium:number;cash:number;maturity:number;cumulativePremium:number;cumulativeCash:number;deathBenefitFloor:number;surrenderValue:null;deathBenefit:null;cashDividend:null;terminalDividend:null};
export type SavingsResult = {plan:SavingsPlan;annualPremium:number;rows:SavingsRow[];totalPremium:number;totalGuaranteedSurvival:number;isSalesReady:false};
export function calculateSavingsFoundation(input:{plan:SavingsPlan;issueAge:number;sumAssured:number;annualPremium?:number;ratePer1000?:number}): SavingsResult;
