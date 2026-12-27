// Cuts the video from footage/ and timeline.json.   node video/cut.mjs
// Makes nineteen-wires-demo.mp4 (with a silent sound track) and captions.srt.
import { execFile, execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, normalize } from "node:path";
import { promisify } from "node:util";
import { launch } from "./browser.mjs";

const run = promisify(execFile);
const here = import.meta.dirname;
const at = (...p) => join(here, ...p);
const { scenes } = JSON.parse(readFileSync(at("timeline.json")));
mkdirSync(at("footage/cut"), { recursive: true });
const FPS = 30;
const frames = (s) => Math.round(s * FPS);
const probe = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]));

// 1. One picture per caption line, in the site's own font. Numbers are gold.
const server = createServer((q, a) => { try { const b = readFileSync(join(here, "..", normalize(new URL(q.url, "http://x").pathname))); if (q.url.endsWith(".html")) a.setHeader("Content-Type", "text/html"); a.end(b); } catch { a.writeHead(404).end(); } });
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 240 } });
await page.goto(`http://127.0.0.1:${server.address().port}/video/strip.html`);
await page.evaluate(() => document.fonts.load("700 66px Display"));
for (const s of scenes) for (const [i, c] of s.captions.entries()) {
  if (c.onCard) continue;
  const box = await page.evaluate((words) => {
    const p = document.querySelector("p");
    p.innerHTML = words.replace(/\d[\d.]*%?( of \d+)?/g, (n) => `<b>${n}</b>`);
    const r = document.createRange(); r.selectNodeContents(p);
    const { left, right, top, bottom } = r.getBoundingClientRect();
    return { left, right, top, bottom };
  }, c.text);
  if (box.left < 240 || box.right > 1680 || box.top < 12 || box.bottom > 228) throw new Error(`Caption does not fit: ${c.text}`);
  await page.screenshot({ path: at(`footage/cut/${s.name}-${i}.png`) });
}
await browser.close();
server.close();

// 2. Each scene: footage on top, its captions below. If a scene is longer than its footage, the last picture stays.
await Promise.all(scenes.map(async (s) => {
  const film = at(`footage/${s.name}.mp4`);
  if (!existsSync(film)) throw new Error(`No footage for ${s.name}. Run: node video/record.mjs ${s.name}`);
  const long = probe(film);
  if (s.seconds > long) console.log(`${s.name}: footage is ${long.toFixed(1)} s, the last picture is held for ${(s.seconds - long).toFixed(1)} s`);
  const lines = s.captions.map((c, i) => ({ ...c, i })).filter((c) => !c.onCard);
  const args = ["-v", "error", "-y", "-i", film, ...lines.flatMap((c) => ["-i", at(`footage/cut/${s.name}-${c.i}.png`)])];
  // The next part of the page peeks in by a few pixels under the first screen: the caption strip starts a little higher there.
  const hide = s.name === "man" ? "drawbox=y=824:h=16:color=0x071a15:t=fill," : "";
  let graph = `[0:v]${hide}tpad=stop_mode=clone:stop_duration=60,pad=1920:1080:0:0:color=0x071a15[v0]`;
  lines.forEach((c, k) => { graph += `;[v${k}][${k + 1}:v]overlay=0:840:enable='gte(n,${frames(c.at)})'[v${k + 1}]`; });
  graph += `;[v${lines.length}]format=yuv420p[v]`;
  await run("ffmpeg", [...args, "-filter_complex", graph, "-map", "[v]", "-frames:v", String(frames(s.seconds)), "-r", String(FPS), "-threads", "2", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", at(`footage/cut/${s.name}.mp4`)]);
}));

// 3. Join, with a silent sound track.
writeFileSync(at("footage/cut/list.txt"), scenes.map((s) => `file '${s.name}.mp4'`).join("\n"));
const total = scenes.reduce((t, s) => t + frames(s.seconds), 0) / FPS;
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", at("footage/cut/list.txt"), "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-t", String(total), "-movflags", "+faststart", at("nineteen-wires-demo.mp4")]);

// 4. The same lines and times as a caption file.
const clock = (t) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace(".", ",");
let start = 0;
const srt = [];
for (const s of scenes) {
  s.captions.forEach((c, i) => srt.push(`${srt.length + 1}\n${clock(start + c.at)} --> ${clock(start + (s.captions[i + 1]?.at ?? s.seconds))}\n${c.text}\n`));
  start += frames(s.seconds) / FPS;
}
writeFileSync(at("captions.srt"), srt.join("\n"));
console.log(`nineteen-wires-demo.mp4: ${total.toFixed(1)} s, ${srt.length} caption lines`);
