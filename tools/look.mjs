// Pictures of every section at phone and laptop size. Usage: node tests/serve.mjs 3017 & node tools/look.mjs
import { chromium } from "@playwright/test";
const out = "docs/shots/trust-test";
const browser = await chromium.launch({ headless: true });
for (const [size, options] of Object.entries({ phone: { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1.5 }, laptop: { viewport: { width: 1440, height: 900 } } })) {
  const page = await browser.newPage(options);
  page.on("console", (m) => m.type() === "error" && console.log(size, m.text()));
  page.on("pageerror", (e) => console.log(size, e.message));
  await page.goto("http://127.0.0.1:3017/");
  await page.screenshot({ path: `${out}/${size}-1-first.jpg`, quality: 70 });
  await page.click("#reveal");
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/${size}-2-reveal.jpg`, quality: 70 });
  await page.locator("#coins").scrollIntoViewIfNeeded();
  await page.click("#flip");
  await page.waitForFunction(() => /scored/.test(document.querySelector("#flip-says").textContent));
  await page.waitForTimeout(800);
  await page.locator("#check").scrollIntoViewIfNeeded();
  await page.click("[data-sample=sample-windows]");
  await page.waitForSelector("#tool-result:not([hidden])");
  await page.waitForTimeout(800);
  for (const id of ["coins", "leak", "check", "score", "who"]) await page.locator(`#${id}`).screenshot({ path: `${out}/${size}-${id}.jpg`, quality: 70 });
  await page.goto("http://127.0.0.1:3017/check/");
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${size}-check-page.jpg`, quality: 70, fullPage: true });
  await page.goto("http://127.0.0.1:3017/how/");
  await page.screenshot({ path: `${out}/${size}-how.jpg`, quality: 60, fullPage: true });
  console.log(size, "wider than screen:", await page.evaluate(() => document.documentElement.scrollWidth > innerWidth));
}
await browser.close();
