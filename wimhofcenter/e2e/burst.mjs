// Load check: N people apply for one weekend at the same moment. node e2e/burst.mjs /retreats/weekend-YYYY-MM-DD 100
// Then count in the database: exactly 17 confirmed, the rest on the waitlist, one "full" mail per instructor.
// 40 people at once apply for one weekend, over HTTP, like browsers without JS (progressive enhancement)
const B = "http://localhost:3000";
const W = process.argv[2];
const N = Number(process.argv[3] ?? 40);
const html = await (await fetch(B + W)).text();
const form = html.match(/<form[^>]*method="POST"[^>]*>([\s\S]*?)<\/form>/g).find((f) => f.includes('name="email"') && f.includes('name="full_name"'));
const hidden = [...form.matchAll(/<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?\/?>/g)].map((m) => [m[1], (m[2] ?? "").replaceAll("&quot;", '"').replaceAll("&amp;", "&")]);
console.log("hidden fields:", hidden.map((h) => h[0]).join(", "));
const stamp = Date.now();
const t0 = Date.now();
const res = await Promise.all(
  Array.from({ length: N }, async (_, i) => {
    const fd = new FormData();
    for (const [k, v] of hidden) fd.append(k, v);
    fd.append("full_name", `Burst Person ${i}`);
    fd.append("email", `burst${i}.${stamp}@example.com`);
    const r = await fetch(B + W, { method: "POST", body: fd, redirect: "manual", headers: { "x-forwarded-for": `10.0.${i >> 8}.${i & 255}` } });
    const text = await r.text();
    const msg = (text.match(/role="(?:status|alert)"[^>]*>([^<]{0,160})/) ?? [])[1] ?? "";
    return { status: r.status, msg };
  }),
);
const by = {};
for (const r of res) by[`${r.status} ${r.msg}`] = (by[`${r.status} ${r.msg}`] ?? 0) + 1;
console.log(`${N} requests in ${Date.now() - t0} ms`);
console.log(by);
