export type SavingSureEducationRow={year:number;ageStart:number;ageEnd:number;premium:number;cash:number;maturity:number;cumulativePremium:number;cumulativeCash:number};
export function parseSavingSureEducationRates(raw:unknown):{sourceVersion:string;rates:number[]}|null;
export function savingSureEducationConfigured(env:Record<string,string|undefined>):boolean;
export function calculateSavingSureEducation(args:{issueAge:number;sumAssured:number;gender:string;rawRates?:string}):{plan:"savingSure";source:string;annualPremium:number;totalPremium:number;totalGuaranteedSurvival:number;rows:SavingSureEducationRow[];isSalesReady:false};
