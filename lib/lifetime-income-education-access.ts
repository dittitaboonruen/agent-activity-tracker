import "server-only";
import { parseLifetimeRateTable } from "./lifetime-income-design.mjs";
export async function canUseLifetimeIncomeEducation():Promise<boolean>{
 if(process.env.LIFETIME_INCOME_EDUCATION_ENABLED!=="1")return false;
 try{parseLifetimeRateTable(process.env.LIFETIME_INCOME_EDUCATION_RATES_JSON);return true;}catch{return false;}
}
