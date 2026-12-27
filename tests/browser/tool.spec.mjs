// "Flip the coins" and "Check your own numbers": right answers, nothing sent, hostile files, and what happens when it breaks.
import { test as base, expect } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { flip, percent1, readTable } from "../../src/js/engine.js";

const test = base.extend({
  page: async ({ page }, use) => {
    const problems = [];
    page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !m.text().includes("blocked by Playwright")) problems.push(m.text()); }); // (that one is the test tool talking about itself)
    page.on("pageerror", (e) => problems.push(e.message));
    page.on("dialog", (d) => { problems.push("dialog"); d.dismiss(); });
    await use(page);
    expect(problems).toEqual([]);
  },
});
test.use({ serviceWorkers: "block" }); // the offline helper has its own test in site.spec.mjs
test.setTimeout(90000);
const LONG = { timeout: 60000 };
const reference = (name) => JSON.parse(readFileSync(`data/${name}-reference.json`, "utf8"));
const file = (name, content, type = "text/csv") => ({ name, mimeType: type, buffer: Buffer.from(content) });
const openCheck = async (page) => { await page.goto("/check/"); await expect(page.locator("#file")).toBeEnabled(); await page.waitForLoadState("networkidle"); };
const settled = (page) => expect(page.locator("#tool-result:not([hidden]), #tool-problem:not([hidden])")).toBeVisible(LONG);
const onScreen = (page) => page.evaluate(() => Object.fromEntries(["real-usual", "real-strict", "coin-usual", "coin-strict"].map((id) => [id, document.getElementById(id).textContent])));
const fromReference = (r) => ({ "real-usual": `${percent1(r.real.shuffled)}%`, "real-strict": `${percent1(r.real.by_person)}%`, "coin-usual": `${percent1(r.coin_flip_mean.shuffled)}%`, "coin-strict": `${percent1(r.coin_flip_mean.by_person)}%` });
const rows = (n, row) => `who,group,x,y\n${Array.from({ length: n }, (_, i) => row(i)).join("\n")}\n`;
const good = (i) => `p${i % 40},${i % 2 ? "a" : "b"},${i % 40}.${i % 7},${(i * 31) % 97}`;

const WARNING = "“No problem found” can still be wrong. This uses one simple model, so a stronger model might recognize people from numbers this one can’t. It only looks for this one mistake.";
const PIECES = "Each recording is cut into short pieces. Shuffling the pieces puts the same person on both sides of the test, so an AI can score well just by recognizing the person.";
const OWN = "It doesn’t run your model. It runs a simple model of its own on your numbers, two ways. If made-up coin-flip groups score high the usual way, a shuffled score on these numbers can’t be trusted, whatever model made it.";
const BANNED = /see if your score is real|tests? your (AI|model)\b|check your own (test|model|AI)\b/i;

for (const path of ["/", "/check/"]) test(`${path} says what the tool really does, where people can see it`, async ({ page }) => {
  await page.goto(path);
  await expect(page.getByRole("heading", { name: "Check your own numbers" })).toBeVisible();
  await expect(page.locator("#check").getByText(OWN)).toBeVisible();
  await expect(page.locator("#check").getByText(PIECES)).toBeVisible();
  if (path === "/") {
    await expect(page.getByText("A score that isn’t real ends up as a wrong answer about a person.")).toBeInViewport({ ratio: 1 });
    await expect(page.locator("#coins").getByText(PIECES)).toBeVisible();
    await expect(page.getByRole("heading", { name: /Parkinson’s data, 149 people, eyes open/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Dementia data, 88 people, eyes closed/ })).toBeVisible();
    const order = await page.evaluate(() => ["first", "coins", "leak", "named", "check", "people", "score", "who"].map((id) => document.getElementById(id).getBoundingClientRect().top));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  }
  for (const each of ["/", "/check/", "/how/", "/privacy/", "/404.html"]) {
    await page.goto(each).catch(() => {});
    expect(await page.evaluate(() => `${document.title} ${document.body.textContent}`)).not.toMatch(BANNED);
  }
});

test("all three samples show the reference answers", async ({ page }) => {
  await openCheck(page);
  for (const [name, ref, named, verdict] of [
    ["sample-windows", "sample", ["26.3", "1.5"], "These numbers can recognize people. A shuffled test on them can’t be trusted."],
    ["sample-no-leak", "sample-no-leak", ["3.1", "1.7"], "I found no strong sign of person leak in this file."],
    ["sample-second-dataset", "sample-second-dataset", ["64.3", "0.7"], "These numbers can recognize people. A shuffled test on them can’t be trusted."],
  ]) {
    const start = Date.now();
    await page.locator(`[data-sample="${name}"]`).click();
    await expect(page.locator("#result-name")).toHaveText(await page.locator(`[data-sample="${name}"]`).getAttribute("data-name"), LONG);
    await expect(page.locator("#tool-result")).toBeVisible();
    console.log(`${name}: ${Date.now() - start} ms on screen`);
    const want = reference(ref);
    expect(await onScreen(page)).toEqual(fromReference(want));
    await expect(page.locator("#verdict")).toHaveText(verdict);
    await expect(page.locator("#verdict")).toBeFocused();
    await expect(page.locator("#who-says")).toHaveText(`From one row, it named the right person ${named[0]}% of the time. Guessing gets ${named[1]}%.`);
    await expect(page.getByText("High here means your numbers carry who the person is. That is what a shuffled test can score on.")).toBeVisible();
    await expect(page.locator("#result-size")).toContainText(`${want.rows.toLocaleString("en-US")} rows, ${want.people} people, ${want.features} number columns`);
    await expect(page.locator("#rule")).toContainText("60% or more in the usual test on coin-flip groups means these numbers can recognize people");
    await expect(page.locator("#rule")).toBeVisible();
    await expect(page.locator("#tool-result").getByText(WARNING)).toBeVisible();
    await expect(page.locator("#tool-result").getByText("Test with people kept apart and report that number.")).toBeVisible();
  }
});

for (const path of ["/", "/check/"]) test(`${path} your file goes nowhere: not one request between picking it and the answer`, async ({ page, context }) => {
  const seen = [];
  await page.goto(path);
  await page.locator("#check").scrollIntoViewIfNeeded();
  await expect(page.locator("#file")).toBeEnabled();
  // The home page fetches its own recordings file once, by itself. Let that finish first, so any request after it is the checker's.
  if (path === "/") await page.waitForFunction(() => document.documentElement.dataset.pack === "yes");
  await page.waitForLoadState("networkidle");
  context.on("request", (r) => seen.push(r.url()));
  page.on("websocket", (w) => seen.push(w.url()));
  await page.locator("#file").setInputFiles("data/sample-windows.csv");
  await expect(page.locator("#tool-result")).toBeVisible(LONG);
  expect(await onScreen(page)).toEqual(fromReference(reference("sample")));
  await page.waitForTimeout(500);
  expect(seen).toEqual([]);
  // And nothing of it is kept on the device.
  expect(await page.evaluate(async () => [localStorage.length, sessionStorage.length, document.cookie, (await indexedDB.databases()).length])).toEqual([0, 0, "", 0]);
  // The listener does hear requests: a sample button makes one.
  await page.locator('[data-sample="sample-no-leak"]').click();
  await expect(page.locator("#result-name")).toHaveText(/made-up/i, LONG);
  expect(seen.length).toBeGreaterThan(0);
});

test("dropping a file works, and a drop beside the box does not leave the page", async ({ page }) => {
  await openCheck(page);
  const text = readFileSync("data/sample-no-leak.csv", "utf8");
  const drop = (selector) => page.evaluate(([to, body]) => {
    const data = new DataTransfer();
    data.items.add(new File([body], "dropped.csv"));
    const event = new DragEvent("drop", { dataTransfer: data, bubbles: true, cancelable: true });
    document.querySelector(to).dispatchEvent(event);
    return event.defaultPrevented;
  }, [selector, text]);
  expect(await drop("header")).toBe(true);
  await expect(page.locator("#tool-empty")).toBeVisible();
  expect(await drop("#drop")).toBe(true);
  await expect(page.locator("#result-name")).toHaveText("dropped.csv", LONG);
  expect(await onScreen(page)).toEqual(fromReference(reference("sample-no-leak")));
});

// ---------- hostile files ----------
const TAG = `<img src=x onerror="window.hacked=1"><script>window.hacked=1</script>`;
const quoted = `"${TAG.replaceAll('"', '""')}"`;
const count = (page) => page.evaluate(() => document.querySelectorAll("img, script, iframe, svg, a").length);
/** Picks the file, and while it runs measures the longest time the page could not react. */
async function tryFile(page, input) {
  await openCheck(page);
  const before = await count(page);
  await page.evaluate(() => { let last = performance.now(); window.worst = 0; setInterval(() => { const now = performance.now(); window.worst = Math.max(window.worst, now - last); last = now; }, 20); });
  const seen = [];
  page.on("request", (r) => seen.push(r.url()));
  await page.locator("#file").setInputFiles(input);
  await settled(page);
  expect(await page.evaluate(() => window.hacked)).toBeUndefined();
  expect(await count(page), "no element came out of the file").toBe(before);
  expect(seen).toEqual([]);
  const worst = await page.evaluate(() => window.worst);
  expect(worst, "the page never froze").toBeLessThan(1000);
  const words = await page.locator("#tool-out").innerText();
  expect(words).not.toMatch(/undefined|NaN|\[object|Error:|at .*\.js/);
  return words;
}

test("hostile file: script tags in the name, header, people and groups are shown as plain text", async ({ page }) => {
  const text = rows(400, (i) => `${i % 40 ? `p${i % 40}` : quoted},${i % 2 ? quoted : "b"},${i % 40}.${i % 7},${i % 5}`).replace("group", quoted);
  const words = await tryFile(page, file("<img src=x onerror=window.hacked=1>.csv", text));
  expect(words).toContain("<img src=x onerror=window.hacked=1>.csv");
  expect(words).toContain("onerror="); // the group's name, as text
});

test("hostile file: script tags in a number column and its header make a plain message", async ({ page }) => {
  const words = await tryFile(page, file("x.csv", rows(400, (i) => (i === 5 ? `p5,a,${quoted},1` : good(i))).replace(",x,", `,${quoted},`)));
  expect(words).toContain("I can’t check this one yet");
  expect(words).toMatch(/Row 7, column/);
});

test("hostile file: one column", async ({ page }) => {
  expect(await tryFile(page, file("one.csv", "only\n1\n2\n3\n"))).toMatch(/at least 3 columns/);
});

test("hostile file: empty", async ({ page }) => {
  expect(await tryFile(page, file("empty.csv", ""))).toMatch(/empty/);
});

test("hostile file: a picture named .csv", async ({ page }) => {
  expect(await tryFile(page, file("photo.csv", readFileSync("docs/gallery/thumbnail.png")))).toMatch(/does not look like a CSV/);
});

test("hostile file: 100,000 rows are cut to 6,000 or fewer, and the screen says so", async ({ page }) => {
  const words = await tryFile(page, file("long.csv", rows(100000, good)));
  expect(words).toContain("Your file has 100,000 rows. I used 1 row in every 17, 5,883 in all, to keep this quick.");
});

test("hostile file: 50 MB", async ({ page }, info) => {
  mkdirSync("test-results", { recursive: true });
  const path = `test-results/big-${info.project.name}.csv`;
  const line = (i) => `p${i % 41},${i % 41 % 2 ? "a" : "b"},${Array.from({ length: 60 }, (_, j) => ((i * 7919 + j * 104729) % 100003) / 1000).join(",")}\n`;
  const block = Array.from({ length: 1000 }, (_, i) => line(i)).join("");
  const times = Math.ceil((50 * 2 ** 20) / block.length);
  writeFileSync(path, `who,group,${Array.from({ length: 60 }, (_, j) => `c${j}`).join(",")}\n${block.repeat(times)}`);
  const words = await tryFile(page, path);
  expect(words).toContain(`Your file has ${(times * 1000).toLocaleString("en-US")} rows.`);
  writeFileSync(path, ""); // give the disk space back
});

// ---------- stopping and breaking ----------
test("Cancel stops the run for good, and the next file still gets the right answer", async ({ page }) => {
  await openCheck(page);
  await page.locator('[data-sample="sample-second-dataset"]').click();
  await expect(page.locator("#running-words")).toContainText("% done", LONG);
  await expect(page.locator("#cancel")).toBeInViewport();
  await page.locator("#cancel").click();
  await expect(page.locator("#tool-empty")).toHaveText("Stopped. Pick a file or a sample to start again.");
  await page.waitForTimeout(5000);
  await expect(page.locator("#tool-empty")).toBeVisible();
  await expect(page.locator("#tool-result")).toBeHidden();
  await page.locator('[data-sample="sample-no-leak"]').click();
  await expect(page.locator("#tool-result")).toBeVisible(LONG);
  expect(await onScreen(page)).toEqual(fromReference(reference("sample-no-leak")));
});

test("clicking a sample while a file runs never shows the file's answer under the sample's name", async ({ page }) => {
  await openCheck(page);
  await page.route("**/sample-no-leak.csv", async (route) => { await new Promise((r) => setTimeout(r, 9000)); await route.continue(); });
  await page.locator("#file").setInputFiles("data/sample-second-dataset.csv");
  await expect(page.locator("#running-words")).toContainText("% done", LONG);
  await page.locator('[data-sample="sample-no-leak"]').click();
  await page.waitForTimeout(7000); // the first file would have finished by now
  await expect(page.locator("#tool-result")).toBeHidden();
  await expect(page.locator("#running-words")).toHaveText("Loading the file…");
  await expect(page.locator("#tool-result")).toBeVisible(LONG);
  expect(await onScreen(page)).toEqual(fromReference(reference("sample-no-leak")));
});

test("a file the check does not fit gets no verdict, and the reason is right under it", async ({ page }) => {
  await openCheck(page);
  const noise = (i) => `${(i * 7919) % 101},${(i * 104729) % 97}`;
  for (const [name, text, reason, named] of [
    ["one-row.csv", rows(60, (i) => `p${i},${i % 2 ? "a" : "b"},${noise(i)}`), "never had the same person in training and test", "I can’t tell. This needs at least 2 rows from a person."],
    ["both.csv", rows(600, (i) => `p${Math.floor(i / 20)},${i % 2 ? "off" : "on"},${Math.floor(i / 20)}.${i % 7},${i % 5}`), "30 people have rows in both groups.", /^From one row, it named the right person \d+\.\d% of the time\. Guessing gets 3\.3%\.$/],
  ]) {
    await page.locator("#file").setInputFiles(file(name, text));
    await expect(page.locator("#result-name")).toHaveText(name, LONG);
    await expect(page.locator("#verdict")).toHaveText("I can’t tell with this file.");
    await expect(page.locator("#result-notes")).toContainText(reason);
    await expect(page.locator("#who-says")).toHaveText(named);
    await expect(page.locator("#who-means")).toBeVisible({ visible: name !== "one-row.csv" });
    await expect(page.locator("#verdict + #result-notes")).toBeVisible();
    await expect(page.locator("#tool-result").getByText(WARNING)).toBeVisible();
  }
});

base.describe("when it breaks", () => {
  base.use({ serviceWorkers: "block" });
  base("the checker's code never arrives", async ({ page }) => {
    await page.route("**/worker.js", (route) => route.abort());
    await page.goto("/check/");
    await expect(page.locator("#file-words")).toHaveText("The checker did not load. Reload the page.");
    await page.locator('[data-sample="sample-no-leak"]').click();
    await expect(page.locator("#problem-words")).toHaveText("The checker did not load. Reload the page and try again.");
    await page.goto("/");
    await page.locator("#flip").click();
    await expect(page.locator("#flip-says")).toHaveText("The test stopped working. Reload the page and try again.");
    await expect(page.locator("#flip")).toBeEnabled();
  });
  base("the checker crashes halfway", async ({ page }) => {
    await page.route("**/worker.js", (route) => route.fulfill({ contentType: "text/javascript", body: "onmessage = () => { throw new Error('secret detail'); }; postMessage({ ready: true });" }));
    await page.goto("/check/");
    await expect(page.locator("#file")).toBeEnabled();
    await page.locator("#file").setInputFiles("data/sample-no-leak.csv");
    await expect(page.locator("#problem-words")).toHaveText("The checker stopped working. Reload the page and try again. If it happens again, try a smaller file.");
    expect(await page.locator("body").innerText()).not.toContain("secret detail");
  });
  base("a sample that does not arrive, or arrives cut off, is never tested", async ({ page }) => {
    let how = "abort";
    await page.route("**/data/*.csv", (route) => (how === "abort" ? route.abort() : how === "cut" ? route.fulfill({ status: 200, body: "who,group,x\n1,a,1\n" }) : route.continue()));
    await page.goto("/check/");
    for (how of ["abort", "cut"]) {
      await page.locator('[data-sample="sample-no-leak"]').click();
      await expect(page.locator("#problem-words")).toHaveText("This sample did not load. Check your connection and try again.");
    }
    how = "fine";
    await page.locator('[data-sample="sample-no-leak"]').click();
    await expect(page.locator("#tool-result")).toBeVisible(LONG);
  });
});

// ---------- the live coins ----------
const coinsOf = (page) => page.locator("#coins .coin").evaluateAll((l) => l.map((c) => (c.textContent === "T" ? 1 : c.textContent === "H" ? 0 : NaN)));

test("two live coin flips: new random coins each time, and the scores are the real scores for those coins", async ({ page }) => {
  await page.goto("/");
  const table = await readTable(new Blob([readFileSync("data/sample-windows.csv")]));
  const button = page.locator("#flip");
  await button.scrollIntoViewIfNeeded();
  const tosses = [];
  for (let round = 1; round <= 2; round++) {
    await button.click();
    await expect(button).toBeEnabled({ timeout: 30000 });
    const coins = await coinsOf(page);
    expect(coins).toHaveLength(65);
    expect(coins).not.toContain(NaN);
    tosses.push(coins.join(""));
    const want = await flip(table, Uint8Array.from(coins));
    await expect(page.locator("#flip-usual")).toHaveText(`${percent1(want.shuffled)}%`);
    await expect(page.locator("#flip-strict")).toHaveText(`${percent1(want.by_person)}%`);
    await expect(page.locator("#flip-says")).toContainText(`${coins.filter((c) => !c).length} heads, ${coins.filter((c) => c).length} tails.`);
    await expect(page.locator("#flip-says")).toContainText(round === 1 ? "The usual test scored" : "Your 2 rounds so far");
  }
  expect(tosses[0]).not.toBe(tosses[1]);
});

test("the scores are on screen after a flip, even with the button at the bottom edge", async ({ page }) => {
  await page.goto("/");
  await page.locator("#flip").evaluate((b) => scrollTo({ top: scrollY + b.getBoundingClientRect().bottom - innerHeight + 10, behavior: "instant" }));
  await page.locator("#flip").evaluate((b) => b.click());
  await expect(page.locator("#flip")).toBeEnabled({ timeout: 30000 });
  await expect(page.locator("#flip-usual")).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#flip-strict")).toBeInViewport({ ratio: 1 });
});

test("the coins spin, but stay still for people who ask for less motion", async ({ page }) => {
  await page.goto("/");
  const spinning = () => page.evaluate(() => { document.querySelector("#flip").click(); return [...document.querySelectorAll("#coins .coin")].filter((c) => c.getAnimations().length).length; });
  expect(await spinning()).toBe(65);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  expect(await spinning()).toBe(0);
  await expect(page.locator("#flip")).toBeEnabled({ timeout: 30000 });
  await expect(page.locator("#flip-usual")).toHaveText(/^\d\d\.\d%$/);
});

test("the coins and the checker work by keyboard alone", async ({ page }) => {
  await openCheck(page);
  const stops = [];
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press("Tab");
    stops.push(await page.evaluate(() => { const e = document.activeElement; return e.id || e.dataset.sample || e.tagName; }));
  }
  for (const stop of ["file", "sample-windows", "sample-second-dataset", "sample-no-leak"]) expect(stops).toContain(stop);
  await page.locator('[data-sample="sample-second-dataset"]').focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#cancel")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#tool-empty")).toBeFocused();
  await page.locator('[data-sample="sample-no-leak"]').focus();
  await page.keyboard.press("Space");
  await expect(page.locator("#verdict")).toBeFocused(LONG);
  await page.goto("/");
  await page.locator("#flip").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter"); // a second press while it runs does nothing
  await expect(page.locator("#flip-says")).toContainText("The usual test scored", { timeout: 30000 });
  await expect(page.locator("#flip")).toBeFocused();
});
