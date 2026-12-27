// Draws thumbnail.png from thumbnail.html (needs footage/cut/thumb-screen.png, a frame of the man scene).   node video/thumbnail.mjs
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { join, normalize } from "node:path";
import { launch } from "./browser.mjs";
const here = import.meta.dirname;
const server = createServer((q, a) => { try { const b = readFileSync(join(here, "..", normalize(new URL(q.url, "http://x").pathname))); if (q.url.endsWith(".html")) a.setHeader("Content-Type", "text/html"); a.end(b); } catch { a.writeHead(404).end(); } });
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(`http://127.0.0.1:${server.address().port}/video/thumbnail.html`, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: join(here, "thumbnail.png") });
await browser.close();
server.close();
