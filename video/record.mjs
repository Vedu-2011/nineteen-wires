// Films the local build of the real site. Start it first: npm run build && npm run serve
//   node video/record.mjs [scene ...]      no names = every scene. Footage goes to video/footage/<scene>.mp4
// Nothing on the page is changed. A mouse pointer is drawn on top, because a headless browser has none.
// For smooth pictures the page's clock runs SLOW times slower while filming, and the footage is sped back up by the same amount.
// So everything takes as long in the video as it did for real, the tests in the worker included (see `slow`).
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { tmpdir } from "node:os";
import { launch, sleep } from "./browser.mjs";

const here = import.meta.dirname;
const SITE = process.env.BASE || "http://127.0.0.1:3017";
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(SITE)) throw new Error("Film the local build only.");
const out = join(here, "footage");
mkdirSync(out, { recursive: true });
const only = process.argv.slice(2);
const HIGH = 840; // the site fills the top 840 pixels of the video, the caption sits below it

const pointer = () => addEventListener("DOMContentLoaded", () => {
  const d = document.createElement("div");
  d.style.cssText = "position:fixed;left:-50px;top:-50px;z-index:2147483647;pointer-events:none;width:30px;height:30px";
  d.innerHTML = '<svg width="30" height="30" viewBox="0 0 24 24"><path d="M4 2l16 11.2-7.2 1.2L9 21z" fill="#11261f" stroke="#fff" stroke-width="1.8"/></svg>';
  document.documentElement.append(d);
  addEventListener("mousemove", (e) => { d.style.left = `${e.clientX - 5}px`; d.style.top = `${e.clientY - 2}px`; }, true);
});

const SLOW = 3;
const slow = (k) => {
  const now = performance.now.bind(performance);
  const date = Date.now;
  const born = date();
  const wait = setTimeout;
  const frame = requestAnimationFrame;
  performance.now = () => now() / k;
  Date.now = () => born + (date() - born) / k;
  window.setTimeout = (f, ms = 0, ...rest) => wait(f, ms * k, ...rest);
  window.requestAnimationFrame = (f) => frame(() => f(performance.now()));
  // The worker is not slowed. If its answer took 1 real second, the page gets it after 1 second of its own slow time.
  const post = Worker.prototype.postMessage;
  Worker.prototype.postMessage = function (...a) { this.asked = now(); return post.apply(this, a); };
  const { set } = Object.getOwnPropertyDescriptor(Worker.prototype, "onmessage");
  Object.defineProperty(Worker.prototype, "onmessage", { set(f) { set.call(this, (e) => wait(() => f(e), this.asked ? (k - 1) * (now() - this.asked) : 0)); } });
};

const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** One scene: its own browser, a real screen 1920 pixels wide. `width` is how wide the page thinks it is (smaller = bigger text). */
async function scene(name, { width, high = HIGH, url = SITE, lead = 400 }, before, play) {
  if (only.length && !only.includes(name)) return;
  const scale = 1920 / width;
  const height = Math.round(high / scale);
  const browser = await launch([`--force-device-scale-factor=${scale}`, `--window-size=${width},${height}`, "--hide-scrollbars", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"]);
  const context = await browser.newContext({ viewport: null, locale: "en-US" });
  await context.addInitScript(pointer);
  await context.addInitScript(slow, SLOW);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Animation.enable");
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 / SLOW });
  page.on("pageerror", (e) => console.log(name, "PAGE ERROR", e.message));
  await page.goto(url, { waitUntil: "load" });
  const at = { x: width * 0.7, y: height * 0.8 };
  const mouse = async (x, y, ms = 800) => {
    const from = { ...at };
    const start = Date.now();
    for (let t = 0; t < 1;) {
      t = Math.min(1, (Date.now() - start) / (ms * SLOW));
      await page.mouse.move(from.x + (x - from.x) * ease(t), from.y + (y - from.y) * ease(t));
      await sleep(14);
    }
    Object.assign(at, { x, y });
  };
  const over = async (selector, ms, fx = 0.6, fy = 0.6) => {
    const r = await page.locator(selector).first().boundingBox();
    await mouse(r.x + r.width * fx, r.y + r.height * fy, ms);
  };
  const click = async () => { await page.mouse.down(); await sleep(70 * SLOW); await page.mouse.up(); };
  // Puts the top of something `gap` pixels under the top edge.
  const scroll = (selector, gap = 0, ms = 0) => page.evaluate(([s, g, ms]) => new Promise((done) => {
    const from = scrollY;
    const to = document.querySelector(s).getBoundingClientRect().top + scrollY - g;
    const start = performance.now();
    const step = (now) => {
      const t = ms ? Math.min(1, Math.max(0, now - start) / ms) : 1;
      scrollTo({ top: from + (to - from) * (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), behavior: "instant" });
      if (t < 1) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  }), [selector, gap, ms]);
  const tools = { page, mouse, over, click, scroll, text: (s) => page.locator(s).first().innerText() };

  await before(tools);
  const dir = mkdtempSync(join(tmpdir(), `wires-${name}-`));
  const frames = [];
  cdp.on("Page.screencastFrame", (f) => {
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
    const file = join(dir, `${String(frames.length).padStart(5, "0")}.jpg`);
    writeFileSync(file, Buffer.from(f.data, "base64"));
    frames.push({ time: f.metadata.timestamp, file });
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, everyNthFrame: 1 });
  await sleep(lead);
  const zero = Date.now();
  await play({ ...tools, until: (s) => sleep(Math.max(0, zero + s * 1000 * SLOW - Date.now())), log: (words) => console.log(`  ${((Date.now() - zero) / 1000 / SLOW).toFixed(1)}s ${words}`) });
  const end = Date.now() / 1000;
  await cdp.send("Page.stopScreencast");
  await browser.close();
  const go = zero / 1000;
  const first = Math.max(0, frames.findLastIndex((f) => f.time <= go));
  const used = frames.slice(first);
  const list = used.map((f, i) => `file '${f.file}'\nduration ${Math.max(0.001, ((used[i + 1]?.time ?? end) - (i ? f.time : go)) / SLOW).toFixed(4)}`).join("\n");
  writeFileSync(join(dir, "list.txt"), `${list}\nfile '${used.at(-1).file}'\n`);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", join(dir, "list.txt"), "-vf", `fps=30,scale=1920:${high}:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p`,
    "-c:v", "libx264", "-preset", "medium", "-crf", "12", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", join(out, `${name}.mp4`)]);
  rmSync(dir, { recursive: true }); // only this run's own frames
  console.log(`${name}: ${((end - go) / SLOW).toFixed(1)} s, ${used.length} pictures, page ${width}x${height}`);
}

await scene("man", { width: 1600 }, async ({ page, mouse }) => {
  await page.route("**/him.bin", async (route) => { await page.waitForFunction(() => window.filmNow); await route.continue(); }); // his waves start drawing when the camera is on
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => scrollTo({ top: 72, behavior: "instant" }));
  await mouse(1300, 470, 20);
  await sleep(800);
}, async ({ page, over, click, until, log, text }) => {
  await page.evaluate(() => { window.filmNow = true; });
  await until(6.9);
  await over("#reveal", 1100);
  await until(8.5);
  await click();
  log(await text("[data-after]"));
  await until(16);
});

await scene("coins", { width: 1130 }, async ({ page, scroll, mouse }) => {
  await scroll(".coin-play", 34);
  await page.waitForFunction(() => document.documentElement.dataset.pack === "yes");
  await sleep(2500);
  await mouse(800, 400, 20);
}, async ({ page, over, click, until, log, text }) => {
  const settled = () => page.waitForFunction(() => document.querySelector("#flip").getAttribute("aria-disabled") === "false", undefined, { timeout: 20000 });
  const good = async () => {
    const score = parseFloat(await text("#flip-usual"));
    log(`usual ${score}, strict ${await text("#flip-strict")}: ${await text("#flip-says")}`);
    if (!(score >= 64 && score <= 74)) throw new Error("RETAKE: the usual test is outside 64 to 74");
  };
  await until(2.4);
  await over("#flip", 1000);
  await until(3.7);
  await click();
  await settled();
  await good();
  await until(12.8);
  await click();
  await settled();
  await good();
  await until(21);
});

await scene("two", { width: 1240 }, async ({ scroll, mouse }) => {
  await scroll("#leak .heading", 24);
  await mouse(590, 480, 20);
  await sleep(1500);
}, async ({ over, until, log, text }) => {
  await until(3.6);
  await over("#leak .set:nth-child(2) .bar-row:nth-of-type(1) .bar-number", 1100, -0.15, 0.7);
  await until(8);
  await over("#leak .set:nth-child(2) .bar-row + .bar-row .bar-number", 800, -0.15, 0.7);
  log(await text("#leak .sets"));
  await until(15);
});

await scene("check", { width: 1200, url: `${SITE}/check/` }, async ({ page, scroll, mouse }) => {
  await page.waitForFunction(() => !document.querySelector("#file").disabled);
  await scroll(".tool", 28);
  await mouse(800, 400, 20);
  await sleep(1000);
}, async ({ page, over, click, until, log, text }) => {
  await until(1.2);
  await over("[data-sample=sample-windows]", 1000, 0.7);
  await until(2.6);
  await click();
  await page.waitForFunction(() => !document.querySelector("#tool-result").hidden, undefined, { timeout: 20000 });
  log(await text("#tool-result"));
  await until(6.4);
  await over(".promise", 1000, 0.72, 0.9);
  await until(15);
});

await scene("people", { width: 1280, lead: 50 }, async ({ page, scroll, mouse }) => {
  await page.waitForFunction(() => document.documentElement.dataset.pack === "yes");
  await mouse(700, 470, 20);
  await scroll(".chart-note", 10);
}, async ({ over, click, until, log, text }) => {
  await until(2.6);
  await over('.dot[data-id="sub-084"]', 1300, 0.5, 0.5);
  await until(4.2);
  await click();
  await until(5);
  log(await text("#person"));
  await until(14);
});

await scene("score", { width: 1100, lead: 50 }, async ({ page, scroll, mouse }) => {
  await mouse(980, 230, 20);
  await scroll(".score:nth-of-type(3)", 12);
}, async ({ over, scroll, mouse, until, log, text }) => {
  await until(3.1);
  await over(".score:nth-of-type(3) .score-words p", 900, 0.75, 0.4);
  log(await text(".score:nth-of-type(3)"));
  await until(6);
  await scroll(".all", 26, 900);
  await over(".all li:nth-child(3) b", 700, 1.05, 0.7);
  await until(9.2);
  await over(".all li:nth-child(4) b", 900, 0.4, 0.7);
  log(await text(".all"));
  await until(18);
});

// The end card: this folder's endcard.html, drawn with the site's own colors, fonts and brain-wave code.
const root = join(here, "..");
const types = { ".html": "text/html", ".js": "text/javascript", ".woff2": "font/woff2" };
const cards = createServer((q, a) => {
  try { const f = join(root, normalize(new URL(q.url, "http://x").pathname)); const body = readFileSync(f); a.setHeader("Content-Type", types[extname(f)] ?? "application/octet-stream"); a.end(body); } catch { a.writeHead(404).end(); }
});
await new Promise((r) => cards.listen(0, "127.0.0.1", r));
await scene("end", { width: 1920, high: 1080, url: `http://127.0.0.1:${cards.address().port}/video/endcard.html` }, async ({ page }) => {
  await page.waitForFunction(() => window.ready);
}, async ({ page, until }) => {
  await page.evaluate(() => window.play());
  await until(11);
});
cards.close();
