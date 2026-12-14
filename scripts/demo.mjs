import { chromium } from "@playwright/test";
import { mkdirSync, readdirSync, renameSync } from "node:fs";
const BASE = "https://trader-autopsy.vercel.app";
const OUT = process.env.OUT || "/workspace/centaur-builder/demo/raw";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
const pg0 = await ctx.newPage();
const cdp = await ctx.newCDPSession(pg0);
const { writeFileSync } = await import("node:fs");
let fi = 0; const stamps = [];
cdp.on("Page.screencastFrame", async (f) => { const n = String(fi++).padStart(5, "0"); writeFileSync(OUT + "/f" + n + ".jpg", Buffer.from(f.data, "base64")); stamps.push(f.metadata.timestamp); await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); });
const pg = pg0;
const sleep = (ms) => pg.waitForTimeout(ms);
let cx = 960, cy = 540;
async function glide(x, y, ms = 700) {
  const steps = Math.max(12, Math.round(ms / 16));
  const sx = cx, sy = cy;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    await pg.mouse.move(sx + (x - sx) * e, sy + (y - sy) * e);
    await sleep(16);
  }
  cx = x; cy = y;
}
async function to(loc, ms) { const bb = await loc.boundingBox(); await glide(bb.x + bb.width / 2, bb.y + bb.height / 2, ms); return bb; }
async function scrollTo(sel, offset = 120, ms = 1400) {
  const target = await pg.evaluate(([s, o]) => { const el = document.querySelector(s); return el ? el.getBoundingClientRect().top + window.scrollY - o : 0; }, [sel, offset]);
  const start = await pg.evaluate(() => window.scrollY);
  const n = Math.round(ms / 16);
  for (let i = 1; i <= n; i++) { const t = i / n, e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; await pg.evaluate((y) => window.scrollTo(0, y), start + (target - start) * e); await sleep(16); }
}
const t0 = Date.now();
await pg.goto(BASE + "/", { waitUntil: "networkidle" });
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
await glide(1400, 300, 10);
await sleep(2200);
// search
const input = pg.locator("#trader");
await to(input, 900);
await input.click();
await pg.keyboard.type("brandt", { delay: 140 });
await pg.locator(".hits button").first().waitFor({ timeout: 15000 });
await sleep(900);
await to(pg.locator(".hits button").first(), 600);
await pg.mouse.down(); await pg.mouse.up();
try { await pg.waitForURL(/\/t\/peter-brandt$/, { timeout: 30000, waitUntil: "commit" }); } catch (e) { console.log("URL now", pg.url()); await pg.screenshot({ path: "/tmp/fail.png" }); throw e; }
await pg.waitForLoadState("networkidle");
await sleep(2600);
// grade + cause of death
await scrollTo(".layout2", 90, 1600);
await sleep(2600);
await to(pg.locator(".grade"), 700);
await sleep(1200);
// timeline: open the closed QQQ call
await scrollTo(".timeline", 140, 1800);
await sleep(1200);
const qqq = pg.locator('a.case[href="/t/peter-brandt/512620"]');
await qqq.scrollIntoViewIfNeeded();
await sleep(400);
await to(qqq, 800);
await sleep(700);
await pg.mouse.down(); await pg.mouse.up();
await pg.waitForURL(/512620$/, { timeout: 30000, waitUntil: "commit" });
await pg.waitForLoadState("networkidle");
await sleep(2400);
await scrollTo(".life", 220, 1600);
await sleep(2600);
const pt = pg.locator(".life .pt").last();
if (await pt.count()) { await to(pt, 700); await sleep(1400); }
await scrollTo(".post", 260, 1500);
await sleep(2400);
// share card
const toe = pg.locator(".toe-card").first();
await scrollTo(".layout2", 80, 1400);
const tb = await toe.boundingBox();
if (tb) {
  await glide(tb.x + tb.width * 0.3, tb.y + tb.height * 0.35, 800);
  await glide(tb.x + tb.width * 0.75, tb.y + tb.height * 0.6, 1100);
  await glide(tb.x + tb.width * 0.5, tb.y + tb.height * 0.5, 800);
}
await sleep(1200);
await to(pg.getByRole("link", { name: "Share on X" }).first(), 700);
await sleep(2000);
console.log("seconds", ((Date.now() - t0) / 1000).toFixed(1), "url", pg.url());
await cdp.send("Page.stopScreencast").catch(() => {});
await sleep(300);
writeFileSync(OUT + "/stamps.json", JSON.stringify(stamps));
await ctx.close();
await b.close();
writeFileSync(OUT + "/stamps.json", JSON.stringify(stamps)); console.log("frames", fi);
