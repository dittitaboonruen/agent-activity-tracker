import "server-only";
import { savingSureEducationConfigured } from "./saving-sure-education.mjs";

// Saving Sure is available in the public calculator, like the other plans.
// The owner confirmed all calculator visitors may calculate on 2026-12-28.
// Rates remain server-only. Missing/invalid configuration still fails closed.
export async function canUseSavingSureEducation():Promise<boolean> {
 return savingSureEducationConfigured(process.env);
}
