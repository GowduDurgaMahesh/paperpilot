import {beforeAll,describe,it,expect} from "vitest";
import {verifyIdentityToken} from "../cloudflare/src/token-verification";
const config={issuer:"https://accounts.google.com",audience:"fictional-client"};
const claims={iss:config.issuer,aud:config.audience,sub:"test-user",iat:900,exp:1100,nonce:"test-nonce"};
let pair: CryptoKeyPair;
let jwk: JsonWebKey & {kid:string};
const encode=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString("base64url");
beforeAll(async()=>{
 pair=await crypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]);
 jwk={...await crypto.subtle.exportKey("jwk",pair.publicKey),kid:"test-key"};
});
async function sign(payload=claims,header={alg:"RS256",kid:"test-key"}){
 const data=encode(header)+"."+encode(payload);
 const signature=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",pair.privateKey,new TextEncoder().encode(data));
 return data+"."+Buffer.from(signature).toString("base64url");
}
const verify=(token:string,keys=[jwk])=>verifyIdentityToken(token,keys,config,1000,"test-nonce");
describe("RS256 verification",()=>{
 it("accepts a valid signature",async()=>expect(await verify(await sign())).toEqual({issuer:config.issuer,subject:"test-user"}));
 it("rejects modified payload",async()=>{const [h,,s]=(await sign()).split(".");await expect(verify(h+"."+encode({...claims,sub:"other"})+"."+s)).rejects.toThrow();});
 it("rejects unknown keys and algorithms",async()=>{await expect(verify(await sign(),[])).rejects.toThrow();await expect(verify(await sign(claims,{alg:"none",kid:"test-key"}))).rejects.toThrow();});
 it("rejects signed expired or wrong nonce claims",async()=>{await expect(verify(await sign({...claims,exp:999}))).rejects.toThrow();await expect(verify(await sign({...claims,nonce:"wrong"}))).rejects.toThrow();});
});
