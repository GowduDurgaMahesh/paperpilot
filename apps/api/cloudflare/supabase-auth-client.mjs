import {createClient} from "@supabase/supabase-js";
export function createTrustedAuthClient(env, factory=createClient){
 const url=env?.SUPABASE_URL;
 const key=env?.SUPABASE_PUBLISHABLE_KEY;
 if(typeof url!=="string"||!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url)||typeof key!=="string"||!key.startsWith("sb_publishable_"))return null;
 try{return factory(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});}catch{return null;}
}
