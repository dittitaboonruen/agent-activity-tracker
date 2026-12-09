import Link from "next/link";
import { notFound } from "next/navigation";
import { canAccessSavingsPreview } from "@/lib/savings-preview-access";
import SavingsPreview from "./SavingsPreview";

export const dynamic = "force-dynamic";
export const metadata = {title:"Savings Calculator | Internal QA",robots:{index:false,follow:false}};
export default async function Page(){
  if (!(await canAccessSavingsPreview())) notFound();
  return <main style={{minHeight:"100vh",background:"#F7F3EA",color:"#0F1B2E",padding:"clamp(12px,3vw,32px)"}}>
    <div style={{maxWidth:1200,margin:"auto"}}>
      <Link href="/agent/calculators">← กลับหน้า Calculator</Link>
      <h1 style={{fontSize:28,marginTop:20}}>Savings Calculator — Internal QA</h1>
      <p>ระบบทดลองเท่านั้น · ห้ามใช้ประกอบการเสนอขาย · ไม่สร้าง PDF</p>
      <SavingsPreview/>
    </div>
  </main>;
}
