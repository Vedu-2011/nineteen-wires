import { test as base, expect } from "@playwright/test";
import { createRequire } from "node:module";
const axePath = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

// (willReadFrequently is a speed hint caused by this file reading the canvas, not by the site.)
// Every test fails if the page prints an error or asks any other site for anything.
const test = base.extend({
  page: async ({ page }, use) => {
    const problems = [];
    page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !m.text().includes("ERR_INTERNET_DISCONNECTED") && !m.text().includes("willReadFrequently")) problems.push(m.text()); });
    page.on("pageerror", (e) => problems.push(e.message));
    page.on("request", (r) => { if (!/^(http:\/\/127\.0\.0\.1:3017|data:|blob:)/.test(r.url())) problems.push(`outside request: ${r.url()}`); });
    await use(page);
    expect(problems).toEqual([]);
  },
});
const ready = (page) => page.waitForFunction(() => document.documentElement.dataset.ready === "yes");
const ink = (page, id) => page.locator(id).evaluate((c) => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n / (d.length / 4); });
const shot = (page, info, name) => page.screenshot({ path: `docs/shots/${name}-${info.project.name === "phone" ? 375 : 1440}.png` });

test("first screen: live trace, button on screen, tap shows his real diagnosis", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/My AI is 99\.9% sure this man has Alzheimer’s\./);
  await expect(page.locator("#reveal")).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#first").getByText("Research demo, not a diagnosis")).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#hero-trace")).toBeInViewport({ ratio: 0.8 });
  await page.waitForTimeout(2600);
  expect(await ink(page, "#hero-trace")).toBeGreaterThan(0.04);
  const a = await page.locator("#hero-trace").evaluate((c) => c.toDataURL());
  await page.waitForTimeout(400);
  expect(await page.locator("#hero-trace").evaluate((c) => c.toDataURL()), "the trace moves").not.toBe(a);
  await shot(page, info, "1-first-screen");
  await expect(page.locator("#answer")).toBeHidden();
  await page.locator("#reveal").click();
  await expect(page.locator("#answer")).toHaveText("Frontotemporal dementia. A different disease.");
  await expect(page.locator("#answer")).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#answer")).toBeFocused();
  await expect(page.locator("#reveal")).toBeHidden();
  await page.waitForTimeout(2600);
  await shot(page, info, "2-his-diagnosis");
});

test("all 88 people: tapping a dot opens that person, meter works", async ({ page }, info) => {
  await page.goto("/#people");
  await ready(page);
  await expect(page.locator(".dot")).toHaveCount(88);
  const { people } = await (await page.request.get("/data/people.json")).json();
  await page.waitForTimeout(1500);
  for (const id of ["sub-001", "sub-040", "sub-070"]) {
    const p = people.find((q) => q.id === id);
    await page.locator(`.dot[data-id="${id}"]`).click();
    await expect(page.locator("#person-name")).toHaveText(`A ${p.age}-year-old ${p.sex === "F" ? "woman" : "man"}`);
    await expect(page.locator("#person-ai")).toHaveText({ alzheimers: "Alzheimer’s", healthy: "Healthy", cant_tell: "Can’t tell" }[p.call]);
    await expect(page.locator("#person-truth")).toHaveText({ alzheimers: "Alzheimer’s disease", healthy: "Healthy, no dementia", ftd: "Frontotemporal dementia" }[p.group]);
    await expect(page.locator("#ratio")).toHaveText(/^\d\.\d×$/);
    await expect(page.locator("#person-trace")).toBeInViewport({ ratio: 0.9 });
    await expect(page.locator("#person").getByText("Research demo, not a diagnosis")).toBeVisible();
    expect(page.url()).toContain(`person=${id}`);
    await page.waitForTimeout(1500);
    expect(await ink(page, "#person-trace")).toBeGreaterThan(0.04);
    if (id === "sub-001") await shot(page, info, "4-one-person");
  }
  await page.goto("/?person=sub-040#people");
  await ready(page);
  await expect(page.locator('.dot[data-id="sub-040"]')).toHaveAttribute("aria-pressed", "true");
});

test("every one of the 88 people opens with a trace and a meter reading", async ({ page }) => {
  await page.goto("/#people");
  await page.waitForFunction(() => document.documentElement.dataset.pack === "yes");
  const bad = await page.evaluate(async () => {
    const out = [];
    for (const dot of document.querySelectorAll(".dot")) {
      dot.click();
      document.querySelector("#ratio").textContent = "";
      await new Promise((r) => setTimeout(r, 25));
      if (!/^\d\.\d×$/.test(document.querySelector("#ratio").textContent) || !document.querySelector("#clip-error").hidden) out.push(dot.dataset.id);
    }
    return out;
  });
  expect(bad).toEqual([]);
});

test("filters show the right people", async ({ page }, info) => {
  await page.goto("/#people");
  await ready(page);
  const { people } = await (await page.request.get("/data/people.json")).json();
  const rules = {
    alzheimers: (p) => p.group === "alzheimers", healthy: (p) => p.group === "healthy", ftd: (p) => p.group === "ftd",
    wrong: (p) => p.call !== "cant_tell" && p.call !== p.group, cant_tell: (p) => p.call === "cant_tell", all: () => true,
  };
  await page.waitForTimeout(1200);
  await shot(page, info, "3-all-88");
  for (const [name, rule] of Object.entries(rules)) {
    await page.locator(`[data-filter="${name}"]`).click();
    await expect(page.locator(`[data-filter="${name}"]`)).toHaveAttribute("aria-pressed", "true");
    const lit = await page.locator(".dot:not(.faded)").evaluateAll((l) => l.map((d) => d.dataset.id).sort());
    expect(lit).toEqual(people.filter(rule).map((p) => p.id).sort());
    await expect(page.locator("#filter-note")).toContainText(String(lit.length));
    await page.locator("#next").click();
    expect(lit).toContain(new URL(page.url()).searchParams.get("person"));
  }
});

const NAME = "#person-name";
// A page without the offline helper (it would fetch the file by itself and hide the failure).
const plain = (browser, info) => browser.newPage({ viewport: info.project.use.viewport, baseURL: info.project.use.baseURL ?? "http://127.0.0.1:3017", serviceWorkers: "block" });
test("a slow download never shows one person's waves under another name", async ({ page }) => {
  await page.route("**/clips.bin", async (route) => { await new Promise((r) => setTimeout(r, 2500)); await route.continue(); });
  await page.goto("/#people");
  await ready(page);
  await expect(page.locator("#ratio")).toHaveText(/^\d\.\d×$/);
  await page.locator('.dot[data-id="sub-040"]').click();
  await expect(page.locator(NAME)).toHaveText("A 61-year-old man");
  await page.waitForTimeout(300);
  await expect(page.locator("#ratio")).toHaveText("–");
  await expect(page.locator("#clip-wait")).toBeVisible();
  expect(await ink(page, "#person-trace")).toBe(0);
  await expect(page.locator("#ratio")).toHaveText("1.7×");
  await expect(page.locator("#clip-wait")).toBeHidden();
  await page.waitForTimeout(1500);
  expect(await ink(page, "#person-trace")).toBeGreaterThan(0.04);
});

test("the man from the top still opens if his own small file fails", async ({ browser }, info) => {
  const page = await plain(browser, info); // plain page: the failed download is meant to be logged
  await page.route("**/him.bin", (route) => route.abort());
  await page.goto("/#people");
  await ready(page);
  await expect(page.locator("#hero-error")).toBeVisible();
  await expect(page.locator("#ratio")).toHaveText(/^\d\.\d×$/);
  await expect(page.locator("#clip-error")).toBeHidden();
  await page.close();
});

test("a failed recording leaves an empty screen and a message, and a second tap works", async ({ browser }, info) => {
  const page = await plain(browser, info);
  let broken = true;
  await page.route("**/clips.bin", (route) => (broken ? route.abort() : route.continue()));
  await page.goto("/#people");
  await ready(page);
  await page.locator('.dot[data-id="sub-040"]').click();
  await expect(page.locator("#clip-error")).toBeVisible();
  await expect(page.locator("#ratio")).toHaveText("–");
  expect(await ink(page, "#person-trace")).toBe(0);
  broken = false;
  await page.locator('.dot[data-id="sub-040"]').click();
  await expect(page.locator("#ratio")).toHaveText("1.7×");
  await page.close();
});

test("the address always names the person on screen, and a shared link opens on them", async ({ page }) => {
  await page.goto("/#people");
  await ready(page);
  await page.locator('.dot[data-id="sub-001"]').click();
  await page.locator('[data-filter="healthy"]').click();
  const shown = await page.locator('.dot[aria-pressed="true"]').getAttribute("data-id");
  expect(shown).not.toBe("sub-001");
  expect(new URL(page.url()).searchParams.get("person")).toBe(shown);
  await page.goto("/how/");
  await page.goto("/?person=sub-040#people");
  await ready(page);
  await expect(page.locator(NAME)).toBeInViewport({ ratio: 1 });
  await expect(page.locator(NAME)).toHaveText("A 61-year-old man");
});

test("dots sit in the zone that matches the AI's answer and never overlap", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#people");
  await ready(page);
  const wrong = await page.evaluate(async () => {
    const { people } = await (await fetch("/data/people.json")).json();
    const zone = [...document.querySelectorAll(".zones span")].map((s) => s.getBoundingClientRect());
    const at = { healthy: 0, cant_tell: 1, alzheimers: 2 };
    const seen = new Set();
    return people.filter((p) => {
      const r = document.querySelector(`.dot[data-id="${p.id}"]`).getBoundingClientRect();
      const x = r.left + r.width / 2, key = `${Math.round(r.left)},${Math.round(r.top)}`;
      const clash = seen.has(key);
      seen.add(key);
      return clash || x < zone[at[p.call]].left || x > zone[at[p.call]].right;
    }).map((p) => p.id);
  });
  expect(wrong).toEqual([]);
});

test("scoreboard, leak and who sections settle on their final numbers", async ({ page }, info) => {
  await page.goto("/");
  await ready(page);
  for (const [n, id] of [[5, "score"], [6, "leak"], [7, "who"]]) {
    await page.evaluate((s) => document.getElementById(s).scrollIntoView({ behavior: "instant" }), id);
    await page.waitForTimeout(1100);
    await shot(page, info, `${n}-${id}`);
  }
  for (const [i, n] of ["91", "16", "48"].entries()) {
    const number = page.locator("[data-count]").nth(i);
    await number.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    await expect(number).toHaveText(n);
  }
});

test("works by keyboard alone", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip")).toBeFocused();
  await page.locator("#reveal").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#answer")).toBeVisible();
  const before = page.locator('.dot[data-id="sub-085"]');
  await before.focus();
  // Right arrow goes left to right through his group, never jumping back.
  const steps = [];
  await page.locator('[data-group="healthy"] .dot').first().focus();
  for (let i = 0; i < 6; i++) { await page.keyboard.press("ArrowRight"); steps.push(await page.evaluate(() => ({ lane: document.activeElement.closest(".lane").dataset.group, x: document.activeElement.getBoundingClientRect().x }))); }
  for (let i = 1; i < 6; i++) if (steps[i].lane === steps[i - 1].lane) expect(steps[i].x).toBeGreaterThanOrEqual(steps[i - 1].x - 1);
  await before.focus();
  await page.keyboard.press("ArrowLeft");
  const id = await page.evaluate(() => document.activeElement.dataset.id);
  expect(id).not.toBe("sub-085");
  await page.keyboard.press("Enter");
  await expect(page.locator(`.dot[data-id="${id}"]`)).toHaveAttribute("aria-pressed", "true");
});

test("reduced motion: the trace is drawn whole and stays still until Play", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await ready(page);
  await page.waitForTimeout(300);
  expect(await ink(page, "#hero-trace")).toBeGreaterThan(0.04);
  const a = await page.locator("#hero-trace").evaluate((c) => c.toDataURL());
  await page.waitForTimeout(500);
  expect(await page.locator("#hero-trace").evaluate((c) => c.toDataURL())).toBe(a);
  await expect(page.locator("#hero-play")).toHaveText("Play");
});

test("works with the network off after the first load", async ({ page, context }) => {
  test.setTimeout(120000);
  await page.goto("/");
  await page.waitForFunction(() => document.documentElement.dataset.pack === "yes");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.locator('.dot[data-id="sub-010"]').click();
  await expect(page.locator("#ratio")).toHaveText(/^\d\.\d×$/);
  await page.reload();
  await ready(page);
  await expect(page.locator("#reveal")).toBeVisible();
  await page.locator('.dot[data-id="sub-050"]').click();
  await expect(page.locator("#clip-error")).toBeHidden();
  await expect(page.locator("#ratio")).toHaveText(/^\d\.\d×$/);
  await page.locator("#flip").click();
  await expect(page.locator("#flip-says")).toContainText("The usual test scored", { timeout: 15000 });
  await page.goto("/how/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How it works");
  // The checker and all three samples work offline too.
  await page.goto("/check/");
  for (const [name, usual] of [["sample-windows", "66.0%"], ["sample-no-leak", "47.5%"], ["sample-second-dataset", "90.7%"]]) {
    await page.locator(`[data-sample="${name}"]`).click();
    await expect(page.locator("#coin-usual")).toHaveText(usual, { timeout: 60000 });
    await expect(page.locator("#tool-result")).toBeVisible();
  }
  await page.locator("#file").setInputFiles("data/sample-no-leak.csv");
  await expect(page.locator("#result-name")).toHaveText("sample-no-leak.csv", { timeout: 15000 });
});

for (const path of ["/", "/check/", "/how/", "/privacy/"]) {
  test(`${path} no accessibility problems, no sideways scroll, links work`, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    if (path === "/") await ready(page);
    else await page.screenshot({ path: `docs/shots/${path.replaceAll("/", "")}-${info.project.name === "phone" ? 375 : 1440}.png` });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const check = async () => {
      const source = (await import("node:fs")).readFileSync(axePath, "utf8");
      await page.evaluate(source);
      const { violations } = await page.evaluate(() => window.axe.run({ runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] }));
      return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ").slice(0, 200)}`);
    };
    expect(await check()).toEqual([]);
    if (path === "/") { await page.locator("#reveal").click(); expect(await check()).toEqual([]); }
    const links = await page.locator('a[href^="/"]').evaluateAll((l) => [...new Set(l.map((a) => a.getAttribute("href")))]);
    for (const href of links) expect((await page.request.get(href)).status(), href).toBe(200);
  });
}
