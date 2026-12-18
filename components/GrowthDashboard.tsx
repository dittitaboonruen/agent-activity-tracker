"use client";
import { useEffect, useState } from "react";

type Agent = { id: number; name: string; stars: number; checkinDays: number; currentStreak: number; longestStreak: number; checkedInToday: boolean };
type Growth = { startDay: string; today: string; role: string; team: Agent[]; totals: { agents: number; checkedInToday: number; stars: number } };

export default function GrowthDashboard() {
  const [data, setData] = useState<Growth | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [night, setNight] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(""); setData(null);
    fetch("/api/growth", { cache: "no-store", signal: controller.signal })
      .then(async r => {
        const body = await r.json();
        if (!r.ok || !Array.isArray(body.team)) throw new Error(body.error || "โหลดข้อมูลไม่สำเร็จ");
        if (!controller.signal.aborted) setData(body);
      })
      .catch(e => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "โหลดข้อมูลไม่สำเร็จ"); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);
  const c = night ? { bg:"#0D0B08", card:"#17130E", text:"#F4E8D0", muted:"#A89B86", border:"#4A3B1E" } : { bg:"#F5EFE4", card:"#FFFDF8", text:"#2C241A", muted:"#756A5A", border:"#E3D3B2" };
  const panel = { background:c.card, border:"1px solid "+c.border, borderRadius:16, padding:16 };
  const percent = data?.totals.agents ? Math.round(data.totals.checkedInToday / data.totals.agents * 100) : 0;
  const pending = data && data.today < data.startDay;
  return <div style={{background:c.bg,color:c.text,border:"1px solid "+c.border,borderRadius:20,padding:20}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:12}}>
      <div><div style={{color:c.muted,fontSize:12,letterSpacing:2}}>ROYAL PARTNER · 2027</div><h3 style={{fontSize:24,margin:"6px 0"}}>Grow Together</h3><p style={{color:c.muted,margin:0}}>เติบโตไปด้วยกัน วันละหนึ่งก้าว</p></div>
      <div style={{display:"flex",gap:8}}><button type="button" style={{...panel,color:c.text,padding:"8px 12px",cursor:"pointer"}} onClick={()=>setNight(!night)}>{night?"☀ Morning":"☾ Night"}</button><button type="button" style={{...panel,color:c.text,padding:"8px 12px",cursor:"pointer"}} onClick={()=>setRevision(v=>v+1)}>รีเฟรช</button></div>
    </div>
    {loading && <p role="status">กำลังโหลดข้อมูลทีม…</p>}
    {error && <p role="alert">{error}</p>}
    {data && !loading && <>
      <p style={{color:c.muted,fontSize:13}}>{pending?"เริ่มสะสมดาว 1 มกราคม 2027": "ข้อมูล ณ "+data.today} · {data.role==="manager"?"เฉพาะลูกทีมของคุณ":"ทุกทีมที่ได้รับอนุญาต"} · ไม่รวมบัญชีทดสอบ</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:12}}>
        {[["ตัวแทน",data.totals.agents],["Check-in วันนี้",data.totals.checkedInToday],["RP Stars รวม",data.totals.stars],["Participation วันนี้",percent+"%"]].map(([label,value])=><div key={label} style={panel}><div style={{color:c.muted,fontSize:13}}>{label}</div><strong style={{fontSize:28,color:night?"#C9A24B":"#795B1C"}}>{value}</strong></div>)}
      </div>
      <div style={{...panel,marginTop:14}}><strong>Daily Participation</strong><div role="progressbar" aria-label="สัดส่วนผู้บันทึกวันนี้" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} style={{background:c.border,height:10,borderRadius:8,marginTop:12,overflow:"hidden"}}><div style={{background:"#C9A24B",height:"100%",width:percent+"%"}}/></div><p style={{color:c.muted,fontSize:13,marginBottom:0}}>{data.totals.checkedInToday} / {data.totals.agents} คน</p></div>
      <div style={{...panel,marginTop:14,overflowX:"auto"}}><strong>Team Progress</strong><table style={{width:"100%",borderCollapse:"collapse",marginTop:12,textAlign:"left",whiteSpace:"nowrap"}}><thead><tr>{["ตัวแทน","วันนี้","วันที่บันทึก","Streak","RP Stars"].map(x=><th key={x} scope="col" style={{padding:10,color:c.muted,borderBottom:"1px solid "+c.border}}>{x}</th>)}</tr></thead><tbody>{[...data.team].sort((a,b)=>b.stars-a.stars||a.name.localeCompare(b.name,"th")).map(a=><tr key={a.id}>{[a.name,pending?"ยังไม่เริ่ม":a.checkedInToday?"บันทึกแล้ว":"ยังไม่บันทึก",a.checkinDays,a.currentStreak+" วัน",a.stars+" ★"].map((x,i)=><td key={i} style={{padding:10,borderBottom:"1px solid "+c.border}}>{x}</td>)}</tr>)}</tbody></table>{!data.team.length&&<p>ยังไม่มีตัวแทนในขอบเขตสิทธิ์ของคุณ</p>}</div>
      <p style={{fontSize:12,color:c.muted,marginBottom:0}}>+5 ดาวต่อวัน · +10 ดาวทุก 5 วันต่อเนื่อง · คะแนนแยกจาก 1,800 และ PEP · ไม่ใช้ตัวกรองของรายงานเดิม</p>
    </>}
  </div>;
}
