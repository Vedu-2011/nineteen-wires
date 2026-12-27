// The address can name a person (?person=sub-040). Whatever else someone puts there must do nothing:
// no HTML in the page, no request the normal page does not make, and the normal first person on screen.
import { test, expect } from "@playwright/test";

const LONG = "A".repeat(7000);
const VALUES = {
  "script tag": `<script>window.hacked=1</script>`,
  "image with onerror": `"><img src=x onerror="window.hacked=1">`,
  "svg onload": `<svg/onload=window.hacked=1>`,
  "javascript link": `javascript:window.hacked=1`,
  "path climb": `../../x`,
  "path climb from a real id": `sub-001/../../../x`,
  "encoded path climb": `..%2f..%2fx`,
  "another site": `https://example.com/evil.bin`,
  "another site, no scheme": `//example.com/evil.bin`,
  "id that does not exist": `sub-999`,
  "real id with extra text": `sub-001 `,
  "real id in capitals": `SUB-001`,
  "id with a null byte": `sub-001\u0000`,
  "object keys": `__proto__`,
  "constructor": `constructor`,
  "selector breaker": `"] , body [x="`,
  "empty": ``,
  "very long": LONG,
};

async function open(page, address) {
  const seen = { requests: [], problems: [] };
  page.on("request", (r) => seen.requests.push(r.url().split("#")[0]));
  page.on("pageerror", (e) => seen.problems.push(e.message));
  page.on("dialog", (d) => { seen.problems.push("dialog"); d.dismiss(); });
  page.on("console", (m) => { if (m.type() === "error") seen.problems.push(m.text()); });
  await page.goto(address);
  await page.waitForFunction(() => document.documentElement.dataset.pack === "yes");
  // The coin flips sit just below the first screen, so their worker and sample always load as well.
  await expect.poll(() => ["worker.js", "engine.js", "sample-windows.csv"].every((f) => seen.requests.some((u) => u.endsWith(f)))).toBe(true);
  await page.waitForLoadState("networkidle");
  seen.files = [...new Set(seen.requests.map((u) => new URL(u)).map((u) => u.origin + u.pathname))].sort();
  return seen;
}
// The page with everything that moves by itself taken out.
const markup = (page) => page.evaluate(() => { const copy = document.documentElement.cloneNode(true); copy.querySelectorAll("canvas").forEach((c) => c.remove()); return copy.outerHTML; });

test.use({ reducedMotion: "reduce", serviceWorkers: "block" });
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: "reduce" }));

test("a hostile name in the address changes nothing on the page", async ({ browser }, info) => {
  test.setTimeout(120000);
  const fresh = () => browser.newPage({ viewport: info.project.use.viewport, baseURL: "http://127.0.0.1:3017", serviceWorkers: "block", reducedMotion: "reduce" });
  const normalPage = await fresh();
  const normal = await open(normalPage, "/");
  const normalMarkup = await markup(normalPage);
  expect(normal.problems).toEqual([]);
  expect(normal.files.every((f) => /^http:\/\/127\.0\.0\.1:3017\/(a\/[0-9a-f]{10}\/[\w.]+|icon\.svg|data\/sample-windows\.csv)?$/.test(f)), normal.files.join(" ")).toBe(true);
  await normalPage.close();

  for (const [name, value] of Object.entries(VALUES)) {
    for (const address of [`/?person=${encodeURIComponent(value)}`, `/?person=${encodeURIComponent(value)}#${encodeURIComponent(value)}`]) {
      const page = await fresh();
      const got = await open(page, address);
      expect(got.problems, name).toEqual([]);
      expect(got.files, `${name}: same files asked for as the normal page`).toEqual(normal.files);
      expect(await markup(page), `${name}: page is the same as the normal page`).toBe(normalMarkup);
      expect(await page.evaluate(() => window.hacked), name).toBeUndefined();
      await expect(page.locator("#person-him")).toBeVisible();
      await page.close();
    }
  }
});

test("after a hostile address, tapping a person still works and cleans the address", async ({ page }) => {
  await open(page, `/?person=${encodeURIComponent(VALUES["image with onerror"])}&person=sub-001`);
  await expect(page.locator("#person-him")).toBeVisible();
  await page.locator('.dot[data-id="sub-040"]').click();
  await expect(page.locator("#person-name")).toHaveText("A 61-year-old man");
  expect(new URL(page.url()).search).toBe("?person=sub-040");
});

test("a hostile page path shows the plain not-found page and never repeats the path", async ({ page }) => {
  for (const path of ["/%3Cscript%3Ewindow.hacked=1%3C/script%3E", "/x%22onload=%22window.hacked=1", "/..%2f..%2fpackage.json", "/how/..%2f..%2f..%2fetc/passwd", "/%E0%A4%A", `/${LONG}`]) {
    const response = await page.goto(path);
    expect(response.status(), path.slice(0, 60)).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("There is no page here");
    expect(await response.text()).not.toMatch(/hacked|passwd|package\.json|AAAA/);
    expect(await page.evaluate(() => window.hacked)).toBeUndefined();
  }
});
