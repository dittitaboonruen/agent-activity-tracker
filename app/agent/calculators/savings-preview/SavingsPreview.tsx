"use client";
import { useState, type FormEvent } from "react";
import type { SavingsPlan, SavingsRow } from "@/lib/savings-foundation.mjs";

type Result = {plan:SavingsPlan;annualPremium:number;totalPremium:number;totalGuaranteedSurvival:number;source:string;isSalesReady:false;rows:Pick<SavingsRow,"year"|"ageStart"|"ageEnd"|"premium"|"cash"|"maturity"|"cumulativePremium"|"cumulativeCash">[]};
const fmt = (n:number) => n.toLocaleString("th-TH",{maximumFractionDigits:2});
const field = {width:"100%",padding:10,border:"1px solid #D9D2BF",borderRadius:8,boxSizing:"border-box" as const,background:"#FFFDF8",color:"#0F1B2E"};
const box = {background:"#FFFDF8",border:"1px solid #D9D2BF",borderRadius:12,padding:18};
const grid = {display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,210px),1fr))",gap:14};
export default function SavingsPreview(){
  const [plan,setPlan]=useState<SavingsPlan>("savingSure");
  const [age,setAge]=useState("35");
  const [sum,setSum]=useState("400000");
  const [premium,setPremium]=useState("");
  const [result,setResult]=useState<Result|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const reset=()=>{setResult(null);setError("");};
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(busy)return;reset();setBusy(true);
    try{
      const response=await fetch("/agent/calculators/savings-preview/calculate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({plan,issueAge:Number(age),sumAssured:Number(sum),...(plan==="lifetimeIncome"?{annualPremium:Number(premium)}:{})}),cache:"no-store"});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"คำนวณไม่สำเร็จ");
      setResult(data);
    }catch(e){setError(e instanceof Error?e.message:"คำนวณไม่สำเร็จ");}
    finally{setBusy(false);}
  }
  return <div style={{display:"grid",gap:16}}>
    <form onSubmit={submit} style={box}>
      <h2 style={{marginTop:0}}>1. กรอกข้อมูลสำหรับทดสอบ</h2>
      <fieldset disabled={busy} style={{border:0,padding:0,margin:0,minWidth:0}}>
        <div style={grid}>
          <label>แบบประกัน<select style={field} value={plan} onChange={e=>{setPlan(e.target.value as SavingsPlan);setAge("35");setSum(e.target.value==="savingSure"?"400000":"119190");setPremium("");reset();}}>
            <option value="savingSure">AIA Saving Sure (Non Par)</option>
            <option value="lifetimeIncome">AIA Lifetime Income 9/99 (Par)</option>
          </select></label>
          <label>อายุแรกเข้า (ปี)<input style={field} type="number" min={1} max={plan==="savingSure"?50:65} step={1} required value={age} onChange={e=>{setAge(e.target.value);reset();}}/></label>
          <label>ทุนประกัน (บาท)<input style={field} type="number" min={100000} max={1000000000} step={1} required value={sum} onChange={e=>{setSum(e.target.value);reset();}}/></label>
          {plan==="lifetimeIncome"&&<label>เบี้ยรายปีจากใบเสนอขาย AIA (บาท)<input style={field} type="number" min={0.01} max={1000000000} step="0.01" required value={premium} onChange={e=>{setPremium(e.target.value);reset();}}/></label>}
        </div>
        <p style={{fontSize:14}}>{plan==="savingSure"?"เบี้ยใช้อัตราเดียวกันทั้งชายและหญิง ตาม Benefits Plus 2025; หากยังไม่ตั้งค่าตารางส่วนตัว จะใช้ได้เฉพาะตัวอย่างอายุ 35 ปี ทุน 400,000 บาท":"ยังไม่มีตารางเบี้ย 9/99 ใช้เบี้ยที่ผู้ทดสอบกรอกเอง ไม่คำนวณเงินปันผล"}</p>
        <p style={{fontSize:13}}>ช่วงอายุต่ำกว่า 1 ปี ยังไม่รองรับ · ทุนเต็มบาท · ไม่บันทึกข้อมูลลูกค้า</p>
        <button type="submit" style={{background:"#0F1B2E",color:"white",border:0,borderRadius:8,padding:"12px 20px",cursor:busy?"wait":"pointer"}}>{busy?"กำลังคำนวณ…":"คำนวณผลทดสอบ"}</button>
      </fieldset>
      {error&&<p role="alert" style={{color:"#9A2525"}}>{error}</p>}
    </form>
    {result&&<section style={box} aria-live="polite">
      <h2 style={{marginTop:0}}>2. ผลประโยชน์กรณีมีชีวิตอยู่</h2>
      <p style={{fontSize:13}}>แหล่งเบี้ย: {result.source} · ผลประโยชน์ที่รับรองตามโครงแบบประกัน · ยังไม่ผ่านการตรวจสอบเพื่อเสนอขาย</p>
      <div style={grid}>{[
        ["เบี้ยรายปี",result.annualPremium],["เบี้ยรวม",result.totalPremium],
        ["เงินคืนรายงวดรวม",result.rows.at(-1)?.cumulativeCash||0],
        ["เงินครบสัญญา",result.rows.at(-1)?.maturity||0],
        ["รวมเงินรับที่รับรอง",result.totalGuaranteedSurvival]
      ].map(([label,value])=><div key={String(label)} style={{background:"#F7F3EA",padding:14,borderRadius:8}}><div style={{fontSize:13}}>{label}</div><strong style={{fontSize:22}}>{fmt(Number(value))} บาท</strong></div>)}</div>
      <p style={{fontSize:14}}>ไม่รวมเงินปันผล ดอกเบี้ยสะสม ภาษี สัญญาเพิ่มเติม มูลค่าเวนคืน และผลประโยชน์กรณีเสียชีวิตที่ยังตรวจสอบไม่ครบ</p>
      <h3>ตารางผลประโยชน์รายปี</h3>
      <div style={{overflowX:"auto"}}><table style={{borderCollapse:"collapse",width:"100%",minWidth:660,fontSize:13,textAlign:"right"}}>
        <thead><tr style={{background:"#0F1B2E",color:"white"}}>{["ปีกรมธรรม์","อายุต้นปี","อายุสิ้นปี*","เบี้ย","เงินคืน","ครบสัญญา","เงินคืนสะสม"].map(h=><th scope="col" key={h} style={{padding:9}}>{h}</th>)}</tr></thead>
        <tbody>{result.rows.map(r=><tr key={r.year} style={{background:r.maturity?"#E8DFC6":r.year%2?"#FFFDF8":"#F7F3EA"}}>{[r.year,r.ageStart,r.ageEnd,r.premium,r.cash,r.maturity,r.cumulativeCash].map((n,i)=><td key={i} style={{padding:8,borderBottom:"1px solid #E5DFD0"}}>{fmt(n)}</td>)}</tr>)}</tbody>
      </table></div>
      <p style={{fontSize:12}}>* อายุสิ้นปีเป็นอายุจำลองตามปีกรมธรรม์ ไม่ใช่การคำนวณวันที่เกิดหรือวันครบรอบจริง; ตารางยังไม่ใช่เอกสารเสนอขาย</p>
    </section>}
  </div>;
}
