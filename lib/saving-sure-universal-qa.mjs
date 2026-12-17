// Saving Sure V2.1 — internal QA hypothesis only. Not a certified AIA model.
// No new per-age death-benefit tables. Existing references are supplied by the caller.
// This model has not been independently validated. Never use for customer quotations.
function correctedFemaleBlend(lower,upper,weight,ageStart) {
  const blended=(1-weight)*lower+weight*upper;
  // Empirical V2.1 correction, fitted to alternating rows in the female 30 QA
  // sample. The other rows are held out from coefficient fitting. This is
  // still an estimate, not an AIA actuarial rule.
  if(ageStart<47||ageStart>70||weight<=0||weight>=1||upper<lower)return blended;
  const bias=Math.min(6.7,4.44025807+0.2941267*(ageStart-47))+(ageStart>=64?0.8:0);
  return Math.max(lower,blended-4*weight*(1-weight)*bias);
}

export function estimateUniversalDeathBenefit({issueAge,gender,sumAssured,year,ageStart,deathBenefitFloor,earlyFemale,laterFemale,reference15}) {
  if(!Number.isInteger(issueAge)||issueAge<1||issueAge>50||!["ชาย","หญิง"].includes(gender)||
    !Number.isSafeInteger(sumAssured)||sumAssured<100000||!Number.isInteger(year)||year<1||
    ageStart!==issueAge+year-1||ageStart>98||!Number.isFinite(deathBenefitFloor)||
    deathBenefitFloor<sumAssured||!Array.isArray(earlyFemale)||earlyFemale.length!==10||
    !Array.isArray(laterFemale)||laterFemale.length!==40||!Array.isArray(reference15)||reference15.length!==64) return null;
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const base15=a=>reference15[a-35]/100;
  const female35=a=>a>=59?laterFemale[a-59]/400:base15(a)+Math.min(361,353+3*(a-52));
  const female25=a=>{
    if(a<=58){const x=2*(a-41)/17-1;return Math.round(2493.40309+x*(522.507022+x*(62.9916771+x*(8.4443216+x*1.2734209))));}
    if(a>=71)return laterFemale[a-59]/400;
    const x=2*(a-59)/11-1;
    return laterFemale[a-59]/400-Math.round(37.8292974+x*(-32.0989947+x*(-15.5187703+x*(4.2154521+x*7.1894729))));
  };
  const male35=a=>{
    if(a>=71)return base15(a);
    if(a<63){const t=a-55;return base15(a)+Math.round(157.56122-2.95238*t-0.52041*t*t-0.01701*t*t*t);}
    const t=a-63;
    return base15(a)+Math.round(93.36667-15.73333*t-0.06667*t*t+0.06667*t*t*t);
  };
  // Backcast only from the initial observed growth rate, not an AIA interest rate.
  // Outside the calibrated issue-age interval, use the nearest curve rather than
  // inventing an issue-age trend. The age-15 curve's gender was not verified.
  const extend=(curve,first,a)=>{
    if(a>=first)return curve(a);
    const initial=curve(first),next=curve(first+1);
    return initial*Math.pow(initial/next,first-a);
  };
  const female=gender==="หญิง";
  const lowAge=female?25:15,highAge=35;
  const lower=female?extend(female25,41,ageStart):extend(base15,35,ageStart);
  const upper=female?extend(female35,52,ageStart):extend(male35,55,ageStart);
  const weight=clamp((issueAge-lowAge)/(highAge-lowAge),0,1);
  const blended=female?correctedFemaleBlend(lower,upper,weight,ageStart):(1-weight)*lower+weight*upper;
  // Early-duration ramp is an empirical proxy based on the existing brochure
  // reference's first ten surrender amounts; it is not a verified vesting rule.
  const ramp=year<=10?clamp(earlyFemale[year-1]/earlyFemale[9],0,1):1;
  const normalizedRate=Math.round(Math.max(0,blended*ramp));
  if(!Number.isFinite(normalizedRate))return null;
  const estimated=Math.round((normalizedRate*sumAssured/1000+Number.EPSILON)*100)/100;
  return {deathBenefit:Math.max(deathBenefitFloor,estimated),deathStatus:"universalEstimateQA"};
}
