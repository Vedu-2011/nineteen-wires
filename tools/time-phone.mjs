// How long the checker takes on a slow phone: the same engine file, with the processor slowed 4 and 6 times.
// (Chromium can only slow the page itself, not a worker, so the engine runs on the page here.) Needs the server on port 3017.
import { chromium } from "@playwright/test";
const browser = await chromium.launch();
await Promise.all([4, 6].map(async (rate) => {
  const page = await (await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, serviceWorkers: "block" })).newPage();
  await page.goto("http://127.0.0.1:3017/privacy/");
  await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate });
  for (const name of ["sample-windows", "sample-no-leak", "sample-second-dataset"]) {
    const ms = await page.evaluate(async (file) => {
      const { readTable, check } = await import(`${document.documentElement.dataset.base}engine.js`);
      const blob = await (await fetch(`/data/${file}.csv`)).blob();
      const start = performance.now();
      await check(await readTable(blob));
      return performance.now() - start;
    }, name);
    console.log(`${rate}x slower, ${name}: ${(ms / 1000).toFixed(1)} s`);
  }
}));
await browser.close();
