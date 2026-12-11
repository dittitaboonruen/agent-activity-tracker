"use client";
import {useState,type FormEvent} from "react";
export default function PreviewCodeLogin(){
  const [code,setCode]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(busy)return;setBusy(true);setMessage("");
    try{
      const response=await fetch("/agent/calculators/savings-preview/unlock",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code}),cache:"no-store",credentials:"same-origin"});
      const data=await response.json();
      if(!response.ok)throw Error(data.error||"เปิดหน้า QA ไม่สำเร็จ");
      location.replace("/agent/calculators/savings-preview");
    }catch(e){setMessage(e instanceof Error?e.message:"เปิดหน้า QA ไม่สำเร็จ");}
    finally{setBusy(false);}
  }
  return <form onSubmit={submit} style={{maxWidth:460,padding:18,border:"1px solid #D9D2BF",borderRadius:12,background:"#FFFDF8"}}>
    <label htmlFor="qa-code">รหัสทดสอบชั่วคราว (Internal QA)</label>
    <input id="qa-code" type="password" autoComplete="off" required value={code} onChange={e=>setCode(e.target.value)} style={{width:"100%",boxSizing:"border-box",padding:10,margin:"8px 0",border:"1px solid #D9D2BF",borderRadius:8}}/>
    <button type="submit" disabled={busy} style={{background:"#0F1B2E",color:"white",border:0,padding:"10px 16px",borderRadius:8}}>{busy?"กำลังตรวจสอบ…":"เปิด Calculator ทดสอบ"}</button>
    {message&&<p role="alert">{message}</p>}
    <p style={{fontSize:12}}>ใช้เฉพาะ Preview ที่มี Vercel Authentication ป้องกัน ไม่ใช่รหัสเข้าเว็บไซต์จริง</p>
  </form>;
}
