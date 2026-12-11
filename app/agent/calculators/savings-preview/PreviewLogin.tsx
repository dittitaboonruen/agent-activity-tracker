"use client";
import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

const path = "/agent/calculators/savings-preview";
export default function PreviewLogin(){
  const [email,setEmail]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  useEffect(()=>{
    const params=new URLSearchParams(location.search);
    const hash=new URLSearchParams(location.hash.slice(1));
    if(!params.has("code")&&!hash.has("access_token"))return;
    let active=true;
    async function finish(){
      setBusy(true);
      try{
        const client=createClient();
        const {data:{session}}=await client.auth.getSession();
        if(!session){
          const code=params.get("code");
          const access_token=hash.get("access_token");
          const refresh_token=hash.get("refresh_token");
          if(code){
            const {error}=await client.auth.exchangeCodeForSession(code);
            if(error)throw error;
          }else if(access_token&&refresh_token){
            const {error}=await client.auth.setSession({access_token,refresh_token});
            if(error)throw error;
          }else throw Error("ไม่พบข้อมูลเข้าสู่ระบบ");
        }
        if(active)location.replace(path);
      }catch{if(active)setMessage("เข้าสู่ระบบ Preview ไม่สำเร็จ กรุณาขอลิงก์ใหม่หรือแจ้งผู้ดูแล");}
      finally{if(active)setBusy(false);}
    }
    void finish();
    return ()=>{active=false;};
  },[]);
  async function login(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(busy)return;setBusy(true);setMessage("");
    try{
      const {error}=await createClient().auth.signInWithOtp({email:email.trim().toLowerCase(),options:{shouldCreateUser:false,emailRedirectTo:location.origin+path}});
      if(error)throw error;
      setMessage("ส่งลิงก์แล้ว กรุณาเปิดอีเมลบนเบราว์เซอร์เดิม หากลิงก์กลับไปเว็บไซต์จริง ให้แจ้งผู้ดูแลเพื่อยืนยัน Redirect URL ของ Preview");
    }catch{setMessage("ส่งลิงก์ไม่สำเร็จ กรุณาตรวจสอบบัญชีหรือแจ้งผู้ดูแล");}
    finally{setBusy(false);}
  }
  return <form onSubmit={login} style={{maxWidth:460,padding:18,border:"1px solid #D9D2BF",borderRadius:12,background:"#FFFDF8"}}>
    <label htmlFor="qa-email">อีเมลบัญชีที่ได้รับอนุญาต</label>
    <input id="qa-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} style={{width:"100%",boxSizing:"border-box",padding:10,margin:"8px 0",border:"1px solid #D9D2BF",borderRadius:8}}/>
    <button disabled={busy} type="submit" style={{background:"#0F1B2E",color:"white",border:0,padding:"10px 16px",borderRadius:8}}>{busy?"กำลังดำเนินการ…":"ส่ง Magic Link สำหรับ Preview"}</button>
    {message&&<p role="status">{message}</p>}
  </form>;
}
