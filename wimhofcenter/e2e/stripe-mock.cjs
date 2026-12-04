/**
 * A stand-in for the Stripe API in tests: creates Checkout Sessions and remembers them.
 *   node e2e/stripe-mock.cjs   (port 12111; the app runs with STRIPE_API_BASE=http://127.0.0.1:12111)
 * GET /sessions lists what the app asked for.
 */
const http = require("node:http");

const PORT = Number(process.env.STRIPE_MOCK_PORT ?? 12111);
const APP = process.env.BASE_URL ?? "http://localhost:3000";
const sessions = [];

http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      if (req.method === "POST" && req.url === "/v1/checkout/sessions") {
        if (!/^Bearer sk_test_/.test(req.headers.authorization ?? "")) {
          res.writeHead(401, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ error: { message: "Invalid API Key" } }));
        }
        const params = Object.fromEntries(new URLSearchParams(body));
        const id = `cs_test_${sessions.length + 1}_${Date.now().toString(36)}`;
        sessions.push({ id, params });
        // a real session sends the buyer to Stripe; here they land straight on the success page
        const url = params.success_url ?? `${APP}/build/thanks`;
        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ id, url }));
      }
      if (req.method === "GET" && req.url === "/sessions") {
        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify(sessions));
      }
      res.writeHead(404);
      res.end();
    });
  })
  .listen(PORT, "127.0.0.1", () => console.log(`stripe mock on :${PORT}`));
