import { NextResponse } from "next/server";
import { acceptQaCode,qaCodeEnabled,QA_COOKIE,QA_PATH } from "@/lib/savings-preview-pass";
export const dynamic="force-dynamic";
export const runtime="nodejs";
function reply(body:unknown,status:number){return NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"}});}
export async function POST(request:Request){
  if(!qaCodeEnabled())return reply({error:"ไม่พบหน้าทดลอง"},404);
  if(request.headers.get("origin")!==new URL(request.url).origin)return reply({error:"Invalid origin"},403);
  try{
    const body=await request.json();
    const session=acceptQaCode(body?.code);
    if(!session)return reply({error:"รหัสไม่ถูกต้องหรือหมดอายุ"},403);
    const response=reply({ok:true},200);
    response.cookies.set(QA_COOKIE,session.token,{httpOnly:true,secure:true,sameSite:"strict",path:QA_PATH,expires:session.expires});
    return response;
  }catch{return reply({error:"ข้อมูลไม่ถูกต้อง"},400);}
}
