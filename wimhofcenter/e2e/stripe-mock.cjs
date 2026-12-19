/**
 * A stand-in for the Stripe API in tests: creates Checkout Sessions and remembers them.
 *   node e2e/stripe-mock.cjs   (port 12111; the app runs with STRIPE_API_BASE=http://127.0.0.1:12111)
 * GET /sessions lists what the app asked for; POST /pay/<id> marks a session as paid, as a buyer would.
 * Webhook endpoints can be listed, created (with a signing secret) and deleted; GET /endpoints shows them.
 * It also stands in for Airbnb's calendar links: PUT /calendar/ical/<name>.ics stores a calendar, GET serves it
 * (the app runs with AIRBNB_TEST_ORIGIN=http://127.0.0.1:12111).
 */
const http = require("node:http");

const PORT = Number(process.env.STRIPE_MOCK_PORT ?? 12111);
const APP = process.env.BASE_URL ?? "http://localhost:3000";
const sessions = [];
const endpoints = [];
const calendars = new Map();

function asStripe(s) {
  const p = s.params;
  const metadata = {};
  for (const [k, v] of Object.entries(p)) {
    const m = k.match(/^metadata\[(.+)\]$/);
    if (m) metadata[m[1]] = v;
  }
  return {
    id: s.id,
    object: "checkout.session",
    created: s.created,
    amount_total: Number(p["line_items[0][price_data][unit_amount]"] ?? 0),
    currency: p["line_items[0][price_data][currency]"] ?? "eur",
    payment_status: s.paid ? "paid" : "unpaid",
    client_reference_id: p.client_reference_id ?? null,
    customer_email: p.customer_email ?? null,
    customer_details: s.paid ? { email: p.customer_email ?? "payer@example.com", name: "Mock Payer" } : null,
    metadata,
  };
}

const authorized = (req) => /^Bearer sk_test_/.test(req.headers.authorization ?? "");
const json = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
};

http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const url = new URL(req.url, "http://mock");
      if (url.pathname.startsWith("/v1/") && !authorized(req)) return json(res, 401, { error: { message: "Invalid API Key" } });

      if (req.method === "POST" && url.pathname === "/v1/checkout/sessions") {
        const params = Object.fromEntries(new URLSearchParams(body));
        const id = `cs_test_${sessions.length + 1}_${Date.now().toString(36)}`;
        sessions.push({ id, params, paid: false, created: Math.floor(Date.now() / 1000) });
        // a real session sends the buyer to Stripe; here the url is the success page, as Stripe fills it in
        const success = (params.success_url ?? `${APP}/build/thanks`).replace("{CHECKOUT_SESSION_ID}", id);
        return json(res, 200, { id, url: success });
      }
      if (req.method === "GET" && url.pathname === "/v1/checkout/sessions") {
        const since = Number(url.searchParams.get("created[gte]") ?? 0);
        return json(res, 200, { data: sessions.filter((s) => s.created >= since).reverse().map(asStripe) });
      }
      const one = url.pathname.match(/^\/v1\/checkout\/sessions\/([^/]+)$/);
      if (req.method === "GET" && one) {
        const s = sessions.find((x) => x.id === one[1]);
        return s ? json(res, 200, asStripe(s)) : json(res, 404, { error: { message: "No such checkout.session" } });
      }

      if (req.method === "GET" && url.pathname === "/v1/webhook_endpoints") {
        return json(res, 200, { data: endpoints.map((e) => ({ ...e, secret: undefined })) });
      }
      if (req.method === "POST" && url.pathname === "/v1/webhook_endpoints") {
        const params = new URLSearchParams(body);
        const events = [...params.entries()].filter(([k]) => k.startsWith("enabled_events[")).map(([, v]) => v);
        if (!params.get("url") || !events.length) return json(res, 400, { error: { message: "url and enabled_events are required" } });
        const e = { id: `we_test_${endpoints.length + 1}`, object: "webhook_endpoint", url: params.get("url"), enabled_events: events, secret: `whsec_mock_${Date.now().toString(36)}` };
        endpoints.push(e);
        return json(res, 200, e);
      }
      const hook = url.pathname.match(/^\/v1\/webhook_endpoints\/([^/]+)$/);
      if (req.method === "DELETE" && hook) {
        const i = endpoints.findIndex((e) => e.id === hook[1]);
        if (i < 0) return json(res, 404, { error: { message: "No such webhook endpoint" } });
        endpoints.splice(i, 1);
        return json(res, 200, { id: hook[1], deleted: true });
      }

      // Airbnb's calendar links
      const ical = url.pathname.match(/^\/calendar\/ical\/([\w-]+\.ics)$/);
      if (ical && req.method === "PUT") {
        calendars.set(ical[1], body);
        return json(res, 200, { ok: true });
      }
      if (ical && req.method === "GET") {
        if (!calendars.has(ical[1])) return json(res, 404, {});
        res.writeHead(200, { "Content-Type": "text/calendar; charset=utf-8" });
        return res.end(calendars.get(ical[1]));
      }

      // test helpers
      if (req.method === "GET" && url.pathname === "/endpoints") return json(res, 200, endpoints);
      if (req.method === "GET" && url.pathname === "/sessions") return json(res, 200, sessions);
      const pay = url.pathname.match(/^\/pay\/([^/]+)$/);
      if (req.method === "POST" && pay) {
        const s = sessions.find((x) => x.id === pay[1]);
        if (!s) return json(res, 404, {});
        s.paid = true;
        return json(res, 200, asStripe(s));
      }
      res.writeHead(404);
      res.end();
    });
  })
  .listen(PORT, "127.0.0.1", () => console.log(`stripe mock on :${PORT}`));
