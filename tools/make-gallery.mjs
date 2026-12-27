// Makes docs/gallery/*.png and CAPTIONS.md from the data and from screenshots of the local build.
// Usage: npm run gallery   (builds the site, serves it, takes the screenshots, draws the cards)
// `npm run gallery -- 13 14` draws only those cards and leaves the other pictures as they are.
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { numbers } from "../src/numbers.mjs";
import { decodeClip } from "../src/js/eeg.js";
import { cards, thumbnail, CARD_CSS } from "../src/gallery.mjs";

const root = join(import.meta.dirname, "..");
const read = (p) => readFileSync(join(root, p));
const json = (p) => JSON.parse(read(p));
const n = numbers(json("data/scores.json"), json("data/people.json").people, { v2: json("open-data/scores-v2.json"), v3: json("open-data/scores-v3.json"), v4: json("open-data/scores-v4.json"), v6: json("open-data/scores-v6.json"), v6counts: json("open-data/scores-v6-counts.json"), v7: json("open-data/scores-v7.json"), v8: json("open-data/scores-v8.json") });
const clip = read("data/clips/sub-085.bin");
const him = decodeClip(clip.buffer, clip.byteOffset);
const url = (bytes, type) => `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
const font = (name, file) => `@font-face{font-family:"${name}";src:url(${url(read(`node_modules/@fontsource-variable/${file}`), "font/woff2")}) format("woff2");font-weight:100 900}`;
const fonts = font("Display", "radio-canada-big/files/radio-canada-big-latin-wght-normal.woff2") + font("Text", "albert-sans/files/albert-sans-latin-wght-normal.woff2");

const only = process.argv.slice(2);
const wanted = (file) => !only.length || only.some((o) => file.startsWith(o));
const screens = cards(n, { him }).some((c) => c.screen && wanted(c.file)) || !only.length;
const PORT = 3017;
const server = spawn("node", [join(root, "tests/serve.mjs"), String(PORT)], { stdio: ["ignore", "pipe", "inherit"] });
await new Promise((resolve, reject) => { server.stdout.once("data", resolve); server.once("exit", () => reject(new Error(`port ${PORT} is busy`))); });
const browser = await chromium.launch();
try {
  const open = async (options, path) => {
    const page = await browser.newPage({ reducedMotion: "reduce", serviceWorkers: "block", ...options });
    await page.goto(`http://127.0.0.1:${PORT}${path}`);
    await page.waitForFunction(() => document.documentElement.dataset.ready === "yes");
    await page.waitForTimeout(400);
    return page;
  };
  const snap = async (target, options) => url(await target.screenshot({ type: "png", ...options }), "image/png");
  const shots = {};
  if (screens) {
  const phone = await open({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, "/");
  shots.before = await snap(phone);
  await phone.locator("#reveal").click();
  await phone.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); });
  await phone.waitForTimeout(300);
  shots.after = await snap(phone);
  const laptop = await open({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }, "/");
  await laptop.locator("#reveal").click();
  await laptop.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); });
  await laptop.waitForTimeout(300);
  shots.laptop = await snap(laptop);
  // Whole pixels only, so no sliver of the page shows at the edge.
  const part = async (page, id) => {
    await page.locator(id).scrollIntoViewIfNeeded();
    const b = await page.locator(id).boundingBox();
    const x = Math.ceil(b.x), y = Math.ceil(b.y);
    return snap(page, { clip: { x, y, width: Math.floor(b.x + b.width) - x, height: Math.floor(b.y + b.height) - y - 1 } });
  };
  const small = await open({ viewport: { width: 375, height: 1600 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, "/");
  shots.chart = await part(small, "#chart");
  const tool = await open({ viewport: { width: 1200, height: 1600 }, deviceScaleFactor: 2 }, "/");
  await tool.locator("[data-sample=sample-windows]").click();
  await tool.locator("#tool-result").waitFor();
  await tool.waitForTimeout(300);
  shots.tool = await part(tool, "#tool-out");
  }

  mkdirSync(join(root, "docs/gallery"), { recursive: true });
  const draw = async (html, style, size, path, jpg) => {
    const page = await browser.newPage({ viewport: size });
    await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><style>${fonts}${CARD_CSS}body{${style}}</style><body>${html}</body></html>`);
    await page.evaluate(async () => { await Promise.all([document.fonts.load("700 80px Display"), document.fonts.load("500 40px Text"), ...[...document.images].map((i) => i.decode())]); });
    // Text must stay in the middle 75% of the width and inside the card.
    const outside = await page.evaluate(() => {
      if (document.querySelector(".thumb")) return [];
      const bad = [];
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        if (!walk.currentNode.data.trim()) continue;
        const range = document.createRange(); range.selectNodeContents(walk.currentNode);
        for (const r of range.getClientRects()) if (r.left < 205 || r.right > 1577 || r.top < 40 || r.bottom > 1160) bad.push(`${walk.currentNode.data.trim()} (${Math.round(r.left)}-${Math.round(r.right)}, ${Math.round(r.top)}-${Math.round(r.bottom)})`);
      }
      return bad;
    });
    if (outside.length) { console.error(`${path}: text outside the safe area: ${outside.join("; ")}`); process.exitCode = 1; }
    await page.screenshot({ path: join(root, path) });
    if (jpg) await page.screenshot({ path: join(root, jpg), type: "jpeg", quality: 84 });
    await page.close();
  };
  const list = cards(n, { him, shots });
  for (const card of list) if (wanted(card.file)) await draw(card.html, `background:${card.bg};color:${card.ink}`, { width: 1800, height: 1200 }, `docs/gallery/${card.file}.png`);
  if (!only.length) await draw(thumbnail(n, { shots }), "", { width: 1500, height: 1000 }, "docs/gallery/thumbnail.png", "docs/gallery/thumbnail.jpg");
  writeFileSync(join(root, "docs/gallery/CAPTIONS.md"), `# Gallery captions\n\n${list.map((c) => `- \`${c.file}.png\`: ${c.caption}`).join("\n")}\n`);
  console.log(`${only.length ? `Cards ${only.join(", ")}` : `${list.length} cards, thumbnail`} and captions are in docs/gallery/`);
} finally {
  await browser.close();
  server.kill();
}
