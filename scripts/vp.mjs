import { chromium } from "@playwright/test";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
const pg = await ctx.newPage();
await pg.goto("https://trader-autopsy.vercel.app/", { waitUntil: "networkidle" });
console.log(await pg.evaluate(() => [innerWidth, innerHeight, devicePixelRatio, document.documentElement.scrollWidth]));
await pg.screenshot({ path: "/tmp/vp.png" });
await b.close();
