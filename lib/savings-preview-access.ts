import "server-only";
import { cookies } from "next/headers";
import { QA_COOKIE, validQaCookie } from "./savings-preview-pass";
import { createClient } from "@/lib/supabase/server";
import { previewEnabled } from "@/lib/savings-preview-config.mjs";

export async function canAccessSavingsPreview(): Promise<boolean> {
  if (!previewEnabled(process.env)) return false;
  if (validQaCookie(cookies().get(QA_COOKIE)?.value)) return true;
  const allowed = new Set((process.env.SAVINGS_PREVIEW_USER_IDS || "").split(",").map(s => s.trim()).filter(Boolean));
  const allowedEmails = new Set((process.env.SAVINGS_PREVIEW_EMAILS || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean));
  if (!allowed.size && !allowedEmails.size) return false;
  try {
    const supabase = createClient();
    const {data:{user},error} = await supabase.auth.getUser();
    if (error || !user) return false;
    const verifiedEmail = Boolean(user.email_confirmed_at && user.email && allowedEmails.has(user.email.trim().toLowerCase()));
    if (!allowed.has(user.id) && !verifiedEmail) return false;
    const {data:profile,error:profileError} = await supabase.from("user_profiles")
      .select("role,active").eq("user_id",user.id).maybeSingle();
    return !profileError && profile?.active === true && ["manager","admin"].includes(profile.role);
  } catch { return false; }
}
