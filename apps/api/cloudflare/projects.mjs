// Internal repository helper. Caller MUST supply a server-verified identity, never a request body or header value.
export async function getOwnedProject(db, identity, projectId) {
  if (!identity || typeof identity.sub !== "string" || !identity.sub.trim()) throw new TypeError("Authenticated identity required");
  if (typeof projectId !== "string" || !projectId.trim() || projectId.length > 256) throw new TypeError("Invalid project identifier");
  return (await db.prepare("SELECT id, title, abstract, full_text, status, created_at, updated_at FROM projects WHERE id = ? AND user_id = ?").bind(projectId, identity.sub).first()) ?? null;
}
