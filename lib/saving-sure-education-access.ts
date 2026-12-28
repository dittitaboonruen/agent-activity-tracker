import "server-only";
import { createClient } from "@/lib/supabase/server";
import { savingSureEducationConfigured } from "./saving-sure-education.mjs";

// Existing calculator page is public. The private rate-derived Saving Sure
// module is opt-in and limited to authorized active internal profiles.
export async function canUseSavingSureEducation():Promise<boolean> {
 if(!savingSureEducationConfigured(process.env))return false;
 try{
  const supabase=createClient();
  const {data:{user},error}=await supabase.auth.getUser();
  if(error||!user)return false;
  const {data:profile,error:profileError}=await supabase.from("user_profiles")
    .select("role,active").eq("user_id",user.id).maybeSingle();
  return !profileError&&profile?.active===true&&["manager","admin"].includes(profile.role);
 }catch{return false;}
}
