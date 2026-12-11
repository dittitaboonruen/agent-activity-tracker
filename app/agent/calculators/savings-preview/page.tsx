import Link from "next/link";
import { notFound } from "next/navigation";
import { canAccessSavingsPreview } from "@/lib/savings-preview-access";
import { previewEnabled } from "@/lib/savings-preview-config.mjs";
import CalculatorPdfDelivery from "../CalculatorPdfDelivery";
import PreviewLogin from "./PreviewLogin";
import PreviewCodeLogin from "./PreviewCodeLogin";
import { qaCodeEnabled } from "@/lib/savings-preview-pass";

export const dynamic = "force-dynamic";
export const metadata = {title:"Savings Calculator | Internal QA",robots:{index:false,follow:false}};
export default async function Page(){
  if (!previewEnabled(process.env)) notFound();
  const allowed = await canAccessSavingsPreview();
  return <main style={{minHeight:"100vh",background:"#F7F3EA",color:"#0F1B2E",padding:"clamp(12px,2vw,28px)"}}>
    <div style={{width:"100%",maxWidth:1600,margin:"0 auto",minWidth:0}}>
      <Link href="/agent/calculators">← กลับหน้า Calculator</Link>
      <h1 style={{fontSize:26,marginBottom:8}}>เครื่องมือคำนวณและจัดทำใบสรุปประกอบการเสนอขาย</h1>
      <aside role="note" style={{padding:12,marginBottom:12,border:"1px solid #D9B96B",borderRadius:8,background:"#FFF8E7"}}>Internal QA — สำหรับทดสอบตัวเลขเท่านั้น ห้ามนำผลทดลองไปประกอบการเสนอขาย</aside>
      {allowed ? <CalculatorPdfDelivery savingsQa/> : <section><p>กรุณาเข้าสู่ระบบด้วยบัญชีที่ได้รับอนุญาตสำหรับ QA แล้วกลับมาเปิดหน้านี้อีกครั้ง</p>{qaCodeEnabled() ? <PreviewCodeLogin/> : <PreviewLogin/>}</section>}
    </div>
  </main>;
}
