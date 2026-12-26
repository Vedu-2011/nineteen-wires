// Makes src/share.jpg (the picture shown when the link is shared) from the local build. Needs `npm run serve`.
import { chromium } from "@playwright/test";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto("http://127.0.0.1:3017/");
await page.waitForFunction(() => document.documentElement.dataset.ready === "yes");
await page.evaluate(() => {
  for (const s of ["nav", ".first-side > div", "#hero-play"]) document.querySelector(s).style.display = "none";
  Object.assign(document.querySelector(".first h1").style, { gridColumn: "1 / -1", fontSize: "88px" });
  Object.assign(document.querySelector(".first-side").style, { gridColumn: "1 / -1", marginTop: "14px" });
  Object.assign(document.querySelector(".first-side .quiet").style, { fontSize: "26px" });
});
await page.waitForTimeout(2700);
await page.locator("#hero-play").evaluate((b) => b.click());
await page.waitForTimeout(200);
await page.screenshot({ path: "src/share.jpg", type: "jpeg", quality: 86 });
await browser.close();
