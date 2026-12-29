import { createClient } from "@supabase/supabase-js";
export function createAuthClient(url: string | undefined, key: string | undefined) {
  if (!url || !key || !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) || !key.startsWith("sb_publishable_")) return null;
  return createClient(url, key, {auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}});
}
