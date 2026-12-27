import {validateVerifiedClaims, type IdentityConfig} from "./identity";

function decode(part: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]+$/.test(part)) throw new Error("INVALID_TOKEN");
  const raw = atob(part.replace(/-/g,"+").replace(/_/g,"/"));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}
function json(part: string): unknown {
  return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(decode(part)));
}
// Keys must originate from the configured provider's trusted HTTPS JWKS endpoint.
// Never pass keys supplied by a client or selected by a token URL.
export async function verifyIdentityToken(token: string, keys: readonly (JsonWebKey & {kid?:string})[], config: IdentityConfig, now: number, nonce: string) {
  if (token.length > 16384) throw new Error("INVALID_TOKEN");
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("INVALID_TOKEN");
  const [header, payload, signature] = parts;
  const h = json(header) as Record<string,unknown>;
  if (!h || h.alg !== "RS256" || typeof h.kid !== "string" || !h.kid || h.crit !== undefined || h.jku !== undefined || h.jwk !== undefined || h.x5u !== undefined) throw new Error("INVALID_TOKEN");
  const matches = keys.filter(k=>k.kid===h.kid && k.kty==="RSA" && (k.alg===undefined || k.alg==="RS256") && (k.use===undefined || k.use==="sig"));
  if (matches.length!==1) throw new Error("INVALID_TOKEN");
  const key = await crypto.subtle.importKey("jwk",matches[0],{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
  if ((key.algorithm as RsaHashedKeyAlgorithm).modulusLength < 2048) throw new Error("INVALID_TOKEN");
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,decode(signature),new TextEncoder().encode(header+"."+payload));
  if (!ok) throw new Error("INVALID_TOKEN");
  return validateVerifiedClaims(json(payload),config,now,nonce);
}
