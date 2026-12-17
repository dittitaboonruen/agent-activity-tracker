// Type contract for the internal Saving Sure V2.0 QA estimation module.
// This declaration does not change runtime calculations.
export type UniversalDeathBenefitInput = {
  issueAge: number;
  gender: string;
  sumAssured: number;
  year: number;
  ageStart: number;
  deathBenefitFloor: number;
  earlyFemale: readonly number[];
  laterFemale: readonly number[];
  reference15: readonly number[];
};
export type UniversalDeathBenefitEstimate = {
  deathBenefit: number;
  deathStatus: "universalEstimateQA";
};
export function estimateUniversalDeathBenefit(
  input: UniversalDeathBenefitInput
): UniversalDeathBenefitEstimate | null;
