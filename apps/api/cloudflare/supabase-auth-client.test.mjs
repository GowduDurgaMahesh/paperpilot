import test from "node:test";
import assert from "node:assert/strict";
import {createTrustedAuthClient} from "./supabase-auth-client.mjs";
test("only configured HTTPS Supabase project and publishable key accepted",()=>{
 let calls=0;
 const factory=(url,key,options)=>{calls++;assert.equal(url,"https://fictional.supabase.co");assert.equal(key,"sb_publishable_fictional");assert.deepEqual(options.auth,{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false});return {auth:{}};};
 for(const env of [{},{SUPABASE_URL:"https://evil.example",SUPABASE_PUBLISHABLE_KEY:"sb_publishable_fictional"},{SUPABASE_URL:"https://fictional.supabase.co",SUPABASE_PUBLISHABLE_KEY:"sb_secret_fictional"}])assert.equal(createTrustedAuthClient(env,factory),null);
 assert.equal(calls,0);
 assert.ok(createTrustedAuthClient({SUPABASE_URL:"https://fictional.supabase.co",SUPABASE_PUBLISHABLE_KEY:"sb_publishable_fictional"},factory));
 assert.equal(calls,1);
});
