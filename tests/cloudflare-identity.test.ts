import {describe,it,expect} from "vitest";
import {validateVerifiedClaims} from "../cloudflare/src/identity";
const config={issuer:"https://accounts.google.com",audience:"fictional-client"};
const valid={iss:config.issuer,aud:config.audience,sub:"fictional-user",iat:900,exp:1100,nonce:"fictional-nonce"};
const check=(claims:unknown)=>validateVerifiedClaims(claims,config,1000,"fictional-nonce");
describe("Verified claim validation (not signature verification)",()=>{
 it("returns only stable identity, not role or email",()=>{
  expect(check({...valid,role:"professor",email:"example@example.invalid"})).toEqual({issuer:config.issuer,subject:"fictional-user"});
 });
 it("rejects invalid issuer, audience, subject and nonce",()=>{
  for(const changes of [{iss:"evil"},{aud:"other"},{sub:" "},{nonce:"wrong"},{azp:"other"}]) expect(()=>check({...valid,...changes})).toThrow("INVALID_IDENTITY");
 });
 it("rejects expired, future and malformed times",()=>{
  for(const changes of [{exp:1000},{iat:1061},{exp:NaN},{iat:"900"},{nbf:1001},{iat:1200}]) expect(()=>check({...valid,...changes})).toThrow("INVALID_IDENTITY");
 });
 it("rejects missing claims",()=>{expect(()=>check(null)).toThrow();expect(()=>check({})).toThrow();});
});
