# Internal savings preview — QA only

Never enable in production or use the output to sell insurance. Do not commit restricted ratebooks or client data. The preview route is /agent/calculators/savings-preview. Existing public calculator and disabled product tabs remain unchanged.

Local development or Vercel Preview only (no production):
- SAVINGS_PREVIEW_ENABLED=1
- SAVINGS_PREVIEW_USER_IDS=<comma-separated authorized Supabase user UUIDs>; each user must also have an active manager/admin profile.
- SAVINGS_SURE_RATES_JSON=<private JSON with sourceVersion and rates array of length 51, index 0 = 15-day age, index 1..50 = age in years, positive annual rates per 1,000 sum assured>. Use an authorized internal source and confirm version. Do not prefix with NEXT_PUBLIC_. Do not enable a shared preview environment or expose ratebook assets.
- If no private table exists, Saving Sure supports only the public brochure's exact sample (35 years, 400,000 sum). For 9/99, manually enter a premium from a verified illustration; no automatic rate lookup or dividend estimates.
- Infant ages disabled until date/age convention verified.
- Run node --test tests/savings-foundation.test.mjs tests/savings-preview-config.test.mjs, then npm run build in a safe test environment. Validate unauthenticated/non-allowlisted users receive denial at both page and POST endpoint, authorized users see only their requested calculation, production always fails closed, and existing calculator remains unchanged. No PDF export, customer data persistence, or database mutations.
- Before approving any release: confirm rate version, exact age/timing/rounding, surrender values, death benefits, dividend scenarios, iPOS+ parity and permission to use rate data.
