import { NextResponse } from "next/server";
import { canUseSavingSureEducation } from "@/lib/saving-sure-education-access";
import { calculateSavingSureEducation } from "@/lib/saving-sure-education.mjs";
export const dynamic="force-dynamic";
export const runtime="nodejs";
function reply(body:unknown,status=200) {
 return NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"}});
}
export async function POST(request:Request){
 if(!(await canUseSavingSureEducation()))return reply({error:"ยังไม่เปิดใช้งานหรือไม่มีสิทธิ์"},404);
 if(request.headers.get("origin")!==new URL(request.url).origin)return reply({error:"Invalid origin"},403);
 try{
  const input=await request.json();
  if(input?.plan!=="savingSure")return reply({error:"ข้อมูลไม่ถูกต้อง"},400);
  return reply(calculateSavingSureEducation({issueAge:input.issueAge,sumAssured:input.sumAssured,gender:input.gender,rawRates:process.env.SAVINGS_SURE_RATES_JSON}));
 }catch(e){
  return e instanceof RangeError?reply({error:"กรุณาตรวจสอบอายุ 1–50 ปี เพศ และทุนประกัน"},400):reply({error:"ระบบเบี้ยยังไม่พร้อม กรุณาตรวจสอบผ่าน AIA ONE (iPoS+)"},503);
 }
}
