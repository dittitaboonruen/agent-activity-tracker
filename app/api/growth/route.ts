import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { calculateGrowth, bangkokDay, type GrowthActivity } from "@/lib/growth-calculations";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers });

export async function GET() {
  try {
    const db = createClient();
    const { data: { user }, error: authError } = await db.auth.getUser();
    if (authError || !user) return reply({ error: "กรุณาเข้าสู่ระบบ" }, 401);
    const { data: profile, error: profileError } = await db.from("user_profiles")
      .select("role,active,can_view_activity_dashboard")
      .eq("user_id", user.id).maybeSingle();
    if (profileError) throw profileError;
    if (!profile?.active || profile.can_view_activity_dashboard !== true ||
        !["admin", "manager"].includes(profile.role))
      return reply({ error: "ไม่มีสิทธิ์เข้าถึง" }, 403);
    // Managers are always scoped to direct reports, even with global legacy permissions.
    let query = db.from("agent_master").select("id,agent_name,agent_code")
      .eq("active", true);
    if (profile.role === "manager") query = query.eq("manager_user_id", user.id);
    const roster = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await query.order("id").range(offset, offset + 499);
      if (error) throw error;
      roster.push(...(data ?? []));
      if (!data || data.length < 500) break;
    }
    const agents = roster.filter(a => String(a.agent_code ?? "").trim().toUpperCase() !== "TEST001");
    const now = new Date();
    const startDay = "2027-01-01";
    const rows: GrowthActivity[] = [];
    for (let i = 0; i < agents.length; i += 100) {
      const ids = agents.slice(i, i + 100).map(a => a.id);
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await db.from("activities")
          .select("agent_id,created_at_jotform,deleted_at,sync_status")
          .in("agent_id", ids).is("deleted_at", null)
          .neq("sync_status", "deleted")
          .gte("created_at_jotform", "2026-12-31T17:00:00Z")
          .lte("created_at_jotform", now.toISOString())
          .order("id").range(offset, offset + 499);
        if (error) throw error;
        rows.push(...(data ?? []));
        if (!data || data.length < 500) break;
      }
    }
    const team = agents.map(a => ({
      id: a.id, name: a.agent_name,
      ...calculateGrowth(a.id, rows, now, startDay)
    }));
    return reply({
      startDay, today: bangkokDay(now), role: profile.role,
      team, totals: {
        agents: team.length,
        checkedInToday: team.filter(a => a.checkedInToday).length,
        stars: team.reduce((sum, a) => sum + a.stars, 0)
      }
    });
  } catch (error) {
    console.error("[growth] read failed", error);
    return reply({ error: "ไม่สามารถโหลดข้อมูล Grow Together ได้" }, 500);
  }
}
