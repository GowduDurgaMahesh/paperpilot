export interface Identity { issuer: string; subject: string }
export interface IdentityConfig { issuer: string; audience: string }

// Only call with claims from a cryptographically verified ID token.
// This helper does not verify signatures and is not an authentication endpoint.
export function validateVerifiedClaims(claims: unknown, config: IdentityConfig, now: number, nonce: string): Identity {
  if (!claims || typeof claims !== "object" || !config.issuer || !config.audience || !nonce || !Number.isFinite(now)) throw new Error("INVALID_IDENTITY");
  const c = claims as Record<string, unknown>;
  if (c.iss !== config.issuer || c.aud !== config.audience ||
      typeof c.sub !== "string" || !c.sub.trim() || c.sub.length > 255 ||
      typeof c.exp !== "number" || !Number.isFinite(c.exp) || c.exp <= now ||
      typeof c.iat !== "number" || !Number.isFinite(c.iat) || c.iat > now + 60 || c.iat >= c.exp ||
      c.nonce !== nonce || (c.azp !== undefined && c.azp !== config.audience) ||
      (c.nbf !== undefined && (typeof c.nbf !== "number" || !Number.isFinite(c.nbf) || c.nbf > now))) throw new Error("INVALID_IDENTITY");
  return {issuer: config.issuer, subject: c.sub};
}
