// The share pictures of wimhofcenter.com in the site's own logo: the foundation over the Wim Hof Center, exactly as the
// header sets it, on the site's honeycomb. Rendered from the running site, so a new name in the header follows here.
// Run with the app on :3000 (npm start), from the wimhofcenter folder: node brand/share/make.cjs
//   assets/og/logo.png               the logo, cut out (drawn into every weekend, instructor and page picture)
//   assets/og/ground-{link,post,story}.png   the honeycomb for those pictures
//   src/app/opengraph-image.png, twitter-image.png   what a shared link to the site shows
//   src/app/apple-icon.png            the iPhone icon: the house's Instagram picture (brand/instagram), small
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const SITE = process.env.SITE ?? "http://localhost:3000/";
const root = path.join(__dirname, "../..");
const out = (p) => path.join(root, p);

/** The header's logo, set alone in the window: as wide as `width`, centred, on the site's honeycomb or transparent.
 *  Every window here is wider than 768 px, so the logo has the header's large (desktop) proportions. */
async function stage(page, { width, ground }) {
  await page.evaluate(({ width, ground }) => {
    const src = document.querySelector("header .foundation").parentElement;
    const zoom = width ? width / src.getBoundingClientRect().width : 1;
    const logo = src.cloneNode(true);
    logo.querySelector(".sr-only")?.remove();
    const style = document.createElement("style");
    style.textContent =
      "html,body{overflow:hidden}" +
      (ground === "none" ? "html,body{background:transparent!important}html::before,html::after,body::before,body::after{display:none!important}" : "");
    document.head.appendChild(style);
    document.body.innerHTML = "";
    const box = document.createElement("div");
    box.style.cssText = "position:fixed;inset:0;display:flex;align-items:center;justify-content:center";
    const wrap = document.createElement("div");
    wrap.id = "logo";
    wrap.style.cssText = `zoom:${zoom};display:inline-flex`;
    if (width) wrap.appendChild(logo);
    box.appendChild(wrap);
    document.body.appendChild(box);
  }, { width, ground });
  await page.waitForTimeout(300);
}

(async () => {
  const browser = await chromium.launch();
  const open = async (w, h) => {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    await page.goto(SITE, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.setViewportSize({ width: w, height: h });
    return page;
  };

  // the logo, cut out, large enough for the biggest picture (a story)
  let page = await open(1400, 600);
  await stage(page, { width: 1200, ground: "none" });
  await page.locator("#logo").screenshot({ path: out("assets/og/logo.png"), omitBackground: true });
  await page.close();

  // the honeycomb alone, for each format of the house's pictures
  for (const [name, w, h] of [["link", 1200, 630], ["post", 1080, 1350], ["story", 1080, 1920]]) {
    page = await open(w, h);
    await stage(page, { width: 0, ground: "site" });
    await page.screenshot({ path: out(`assets/og/ground-${name}.png`) });
    await page.close();
  }

  // a shared link to the site: the logo in the middle, small enough that a square cut (WhatsApp) keeps it whole
  page = await open(1200, 630);
  await stage(page, { width: 560, ground: "site" });
  await page.screenshot({ path: out("src/app/opengraph-image.png") });
  fs.copyFileSync(out("src/app/opengraph-image.png"), out("src/app/twitter-image.png"));
  await page.close();

  // the iPhone icon: the house's Instagram picture, 180 × 180
  page = await browser.newPage({ viewport: { width: 180, height: 180 } });
  const ig = fs.readFileSync(out("brand/instagram/wimhofcenter-instagram-light.png")).toString("base64");
  await page.setContent(`<body style="margin:0"><img src="data:image/png;base64,${ig}" width="180" height="180" style="display:block"></body>`);
  await page.waitForTimeout(200);
  await page.screenshot({ path: out("src/app/apple-icon.png") });
  await browser.close();
  console.log("done");
})();
