export function previewEnabled(env: Record<string,string|undefined>): boolean;
export function parseSavingSureRates(raw?: string): {sourceVersion:string;rates:number[]}|null;
export function resolvePreviewPremium(input:{plan:string;issueAge:number;sumAssured:number;annualPremium?:number;rawRates?:string}): {ratePer1000?:number;annualPremium?:number;source:string};
