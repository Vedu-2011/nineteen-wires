// What a visitor sees when something goes wrong: bad files, old tabs, no JavaScript, tiny screens, the Back button.
import { test, expect } from "@playwright/test";
test.use({ serviceWorkers: "block" });
const ready = (page) => page.waitForFunction(() => document.documentElement.dataset.ready === "yes");
const dot = (page, id) => page.locator(`.dot[data-id="${id}"]`);

test("the Back button shows the person the address names", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  const him = await page.locator("#person-name").textContent();
  await page.evaluate(() => { location.hash = "people"; });
  await dot(page, "sub-001").click();
  const first = await page.locator("#person-name").textContent();
  await page.evaluate(() => { location.hash = "score"; });
  await dot(page, "sub-040").click();
  await expect(dot(page, "sub-040")).toHaveAttribute("aria-pressed", "true");
  await page.goBack();
  expect(page.url()).toContain("person=sub-001");
  await expect(dot(page, "sub-001")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#person-name")).toHaveText(first);
  await expect(page.locator("#ratio")).toHaveText(/^\d\.\d×$/);
  await page.goBack(); // an address with no name means the man from the top
  await expect(page.locator("#person-name")).toHaveText(him);
  await page.goForward();
  await expect(page.locator("#person-name")).toHaveText(first);
});

test("a cut-off recordings file is refused, and a second tap downloads it again", async ({ page }) => {
  let bad = true;
  await page.route("**/clips.bin", (route) => (bad ? route.fulfill({ status: 200, body: Buffer.alloc(5000) }) : route.continue()));
  await page.goto("/#people");
  await ready(page);
  await dot(page, "sub-001").click();
  await expect(page.locator("#clip-error")).toContainText("reload the page");
  await expect(page.locator("#ratio")).toHaveText("–");
  bad = false;
  await dot(page, "sub-040").click();
  await expect(page.locator("#ratio")).toHaveText("1.7×");
  await expect(page.locator("#clip-error")).toBeHidden();
});

test("a cut-off file for the man at the top falls back to the big file", async ({ page }) => {
  await page.route("**/him.bin", (route) => route.fulfill({ status: 200, body: Buffer.alloc(100) }));
  await page.goto("/#people");
  await ready(page);
  await expect(page.locator("#hero-error")).toBeVisible();
  await expect(page.locator("#ratio")).toHaveText(/^\d\.\d×$/);
});

test("a shared link goes to its person before the download ends, and never pulls the reader back", async ({ page }) => {
  let release;
  const held = new Promise((r) => { release = r; });
  await page.route("**/clips.bin", async (route) => { await held; await route.continue(); });
  await page.goto("/?person=sub-040");
  await expect(page.locator("#person-name")).toBeInViewport();
  await expect(page.locator("#clip-wait")).toBeVisible();
  await expect.poll(() => page.evaluate(() => Math.abs(document.querySelector("#person").getBoundingClientRect().top))).toBeLessThan(14); // it rests 12 px below the top
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  release();
  await ready(page);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("if the list of people fails, there is a message and no empty person card", async ({ page }) => {
  await page.route("**/people.json", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator("#people-error")).toBeVisible();
  for (const id of ["#person", "#people-wait", ".filters"]) await expect(page.locator(id)).toBeHidden();
});

test("if the page's code never arrives, both empty places say to reload", async ({ page }) => {
  await page.route("**/app.js", (route) => route.abort());
  await page.goto("/");
  for (const id of ["#hero-wait", "#people-wait"]) {
    await expect(page.locator(id)).toBeVisible();
    await expect(page.locator(id)).toHaveCSS("opacity", "1");
    await expect(page.locator(id)).toContainText("reload the page");
  }
  await expect(page.locator("#person")).toBeHidden();
});

test("with JavaScript off, the page still gives his real diagnosis", async ({ browser }, info) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: "http://127.0.0.1:3017" });
  await page.goto("/");
  await expect(page.locator("#first noscript p")).toContainText("His real diagnosis is frontotemporal dementia, a different disease. My AI was wrong.");
  await expect(page.locator("#first noscript p")).toBeInViewport({ ratio: 1 });
  for (const id of ["#reveal", "#person", "#people-wait", "#hero-wait", ".filters"]) await expect(page.locator(id)).toBeHidden();
  await page.screenshot({ path: `docs/shots/8-no-javascript-${info.project.name === "phone" ? 375 : 1440}.png` });
  await page.close();
});

test("no page is wider than a 320-pixel screen, and the menu stays on it", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/", "/check/", "/how/", "/privacy/"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(320);
    for (const name of ["Check your numbers", "How it works"]) await expect(page.locator("header").getByRole("link", { name })).toBeInViewport({ ratio: 1 });
  }
});
