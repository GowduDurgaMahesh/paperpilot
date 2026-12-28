// Server-side adapter; authClient must be configured with the trusted project's URL and publishable key.
export async function authenticate(request, authClient) {
  const match = /^Bearer ([^\s,]+)$/i.exec(request.headers.get("Authorization") ?? "");
  if (!match || match[1].length > 8192) return null;
  try {
    const {data,error} = await authClient.auth.getUser(match[1]);
    const user = data?.user;
    if (error || !user || user.is_anonymous !== false || typeof user.id !== "string" || !user.id.trim()) return null;
    return Object.freeze({sub:user.id});
  } catch { return null; }
}
