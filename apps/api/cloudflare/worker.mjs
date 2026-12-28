// Isolated Phase 4 smoke-test worker; not the production research API.
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    const reply = (body, status = 200) => Response.json(body, {
      status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
    });
    if (path !== "/api/health") return reply({error: "NOT_FOUND"}, 404);
    if (request.method !== "GET") return reply({error: "METHOD_NOT_ALLOWED"}, 405);
    try {
      const row = await env.DB.prepare("SELECT 1 AS ok").first();
      if (row?.ok !== 1) throw new Error("Database check failed");
      return reply({status: "ok", service: "paperpilot-api-smoke", database: "reachable"});
    } catch {
      return reply({status: "unavailable", service: "paperpilot-api-smoke"}, 503);
    }
  }
};
