/* OvaCare AI — Phase 2 API explorer. No stored credentials or automatic API calls. */
(() => {
  "use strict";
  const API = "https://sghdlolcsnujxwchacoh.supabase.co/functions/v1/api";
  const status = document.getElementById("health-result");
  const check = document.getElementById("check-health");
  check.addEventListener("click", async () => {
    check.disabled = true;
    status.textContent = "Checking live API…";
    const started = performance.now();
    try {
      const result = await fetch(API + "/status", {method:"GET", credentials:"omit", cache:"no-store", signal:AbortSignal.timeout(15000)});
      const ms = Math.round(performance.now() - started);
      status.textContent = "HTTP " + result.status + " · " + ms + " ms · " + (result.status === 401 ? "API reachable; authentication correctly required." : result.ok ? "API responded successfully." : "API replied, but returned an unexpected status.");
    } catch (e) {
      status.textContent = "Could not reach the API from this browser. Check connectivity or the deployment CORS configuration.";
    } finally { check.disabled = false; }
  });
  if (typeof window.SwaggerUIBundle !== "function") {
    document.getElementById("load-status").textContent = "Swagger UI did not load. You can still download or view the OpenAPI JSON above.";
    return;
  }
  const safeActions = {
    "/billing": ["state"], "/consult": ["list","providers"], "/visit-summary": ["preview","status"], "/push": ["key"]
  };
  function validateRequest(request) {
    const url = new URL(request.url, location.origin);
    if (url.origin === location.origin && url.pathname === "/openapi.json") return request;
    if (!url.href.startsWith(API + "/") || url.search || url.hash) throw Error("Only documented OvaCare API routes may be executed.");
    const path = url.pathname.slice(new URL(API).pathname.length);
    const method = String(request.method || "GET").toUpperCase();
    if (method === "GET" && path === "/status") return request;
    if (["/account-delete","/push-dispatch","/preview-analysis","/consult"].includes(path)) throw Error("Documentation-only operation. Execution is disabled in this explorer.");
    if (method !== "POST" || !["/status","/guide","/extract","/explain","/meal-plan","/health-summary","/visit-summary","/consult","/billing","/push"].includes(path)) throw Error("This method is not available in the public explorer.");
    let body = {};
    try { body = typeof request.body === "string" ? JSON.parse(request.body || "{}") : request.body || {}; } catch { throw Error("Use valid JSON."); }
    if (safeActions[path] && !safeActions[path].includes(body.action)) throw Error("This action is not available in the public explorer. Use the OvaCare application.");
    if (path === "/status" && body.probe === true) throw Error("Use a standard status check; forced probes are unavailable here.");
    if (path === "/extract" && body.page_images?.length) throw Error("Use synthetic text only; image upload is disabled in this explorer.");
    if (path === "/guide" && Object.values(body.share || {}).some(Boolean)) throw Error("Keep personal data sharing disabled in this public explorer.");
    if (path === "/guide" && body.conversation_id) throw Error("Start a fresh fictional test conversation.");
    return request;
  }
  window.SwaggerUIBundle({
    url: "/openapi.json", dom_id: "#swagger-ui",
    deepLinking: true, filter: true, displayRequestDuration: true,
    docExpansion: "list", defaultModelsExpandDepth: 1,
    persistAuthorization: false, validatorUrl: null, supportedSubmitMethods: ["get","post"],
    requestInterceptor: validateRequest, showMutatedRequest: false,
    onComplete: () => { document.getElementById("load-status").hidden = true; },
    presets: [window.SwaggerUIBundle.presets.apis], layout: "BaseLayout"
  });
})();
