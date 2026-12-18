// RP Grow Together MVP: derived scores, independent of PEP.
export type GrowthActivity = {
  agent_id: number | null;
  created_at_jotform: string | null;
  deleted_at: string | null;
  sync_status: string;
};
const dayMs = 86400000;
export function bangkokDay(value: string | Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date(value));
  const get = (type: string) => parts.find(p => p.type === type)?.value;
  return get("year") + "-" + get("month") + "-" + get("day");
}
export function calculateGrowth(agentId: number, rows: GrowthActivity[], now = new Date(), startDay = "2027-01-01") {
  const today = bangkokDay(now);
  const days = [...new Set(rows.filter(r => r.agent_id === agentId &&
    !r.deleted_at && r.sync_status !== "deleted" && r.created_at_jotform &&
    Number.isFinite(Date.parse(r.created_at_jotform)) &&
    Date.parse(r.created_at_jotform) <= now.getTime())
    .map(r => bangkokDay(r.created_at_jotform!))
    .filter(d => d >= startDay && d <= today))].sort();
  let run = 0, longestStreak = 0, bonuses = 0, previous = "";
  for (const day of days) {
    run = previous && Date.parse(day) - Date.parse(previous) === dayMs ? run + 1 : 1;
    if (run % 5 === 0) bonuses += 10;
    longestStreak = Math.max(longestStreak, run);
    previous = day;
  }
  const currentStreak = previous && Date.parse(today) - Date.parse(previous) <= dayMs ? run : 0;
  return { checkinDays: days.length, stars: days.length * 5 + bonuses,
    currentStreak, longestStreak, checkedInToday: days.includes(today), days };
}
