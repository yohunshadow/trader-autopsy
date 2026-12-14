import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE ?? "http://localhost:3077";
const OUT = process.env.OUT ?? "../shots";
mkdirSync(OUT, { recursive: true });
const pages = (process.env.PAGES ?? "home:/,brandt:/t/peter-brandt").split(",").map((s) => s.split(/:(.*)/s).slice(0, 2));
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
for (const [vp, size, mobile] of [["desktop", { width: 1440, height: 900 }, false], ["mobile", { width: 390, height: 844 }, true]]) {
  if (process.env.ONLY && process.env.ONLY !== vp) continue;
  const ctx = await b.newContext({ viewport: size, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on("pageerror", (e) => errs.push(e.message));
  pg.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  for (const [name, path] of pages) {
    await pg.goto(BASE + path, { waitUntil: "networkidle", timeout: 60000 });
    await pg.waitForTimeout(1500);
    await pg.screenshot({ path: OUT + "/" + vp + "-" + name + "-fold.png" });
    await pg.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 100)); } window.scrollTo(0, 0); });
    await pg.waitForTimeout(2500);
    await pg.screenshot({ path: OUT + "/" + vp + "-" + name + "-full.png", fullPage: true });
  }
  console.log(vp, "errors:", errs.slice(0, 6));
  await ctx.close();
}
await b.close();
