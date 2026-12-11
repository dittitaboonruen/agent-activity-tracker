import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { previewEnabled } from "./savings-preview-config.mjs";
export const QA_COOKIE = "rp_savings_qa";
export const QA_PATH = "/agent/calculators/savings-preview";
function config() {
  const hash=process.env.SAVINGS_QA_CODE_SHA256||"";
  const key=process.env.SAVINGS_QA_COOKIE_SECRET||"";
  const expires=Date.parse(process.env.SAVINGS_QA_EXPIRES_AT||"");
  return previewEnabled(process.env)&&process.env.VERCEL_ENV==="preview"&&/^[a-f0-9]{64}$/.test(hash)&&/^[a-f0-9]{64}$/.test(key)&&Number.isFinite(expires)&&expires>Date.now()?{hash,key,expires}:null;
}
function same(a:string,b:string) {
  if(!/^[a-f0-9]{64}$/.test(a)||!/^[a-f0-9]{64}$/.test(b))return false;
  return timingSafeEqual(Buffer.from(a,"hex"),Buffer.from(b,"hex"));
}
export function qaCodeEnabled(){return !!config();}
export function acceptQaCode(code:unknown){
  const c=config();
  if(!c||typeof code!=="string"||code.length>128)return null;
  if(!same(createHash("sha256").update(code.trim()).digest("hex"),c.hash))return null;
  const expires=Math.min(c.expires,Date.now()+12*60*60*1000);
  const payload=String(expires);
  const signature=createHmac("sha256",c.key).update("savings-qa:"+payload+":"+c.hash).digest("hex");
  return {token:payload+"."+signature,expires:new Date(expires)};
}
export function validQaCookie(token?:string){
  const c=config();
  if(!c||!token||token.length>128)return false;
  const parts=token.split(".");
  if(parts.length!==2||!/^\d{13}$/.test(parts[0]))return false;
  const expires=Number(parts[0]);
  if(expires<=Date.now()||expires>c.expires)return false;
  return same(parts[1],createHmac("sha256",c.key).update("savings-qa:"+parts[0]+":"+c.hash).digest("hex"));
}
