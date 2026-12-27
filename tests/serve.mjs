// Serves dist/ with the same headers as the real host. Usage: node tests/serve.mjs [port]
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { gzipSync } from "node:zlib";
const root = join(import.meta.dirname, "../dist");
const config = JSON.parse(readFileSync(join(import.meta.dirname, "../vercel.json")));
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".jpg": "image/jpeg", ".txt": "text/plain", ".csv": "text/csv", ".md": "text/plain", ".py": "text/plain" };
const port = Number(process.argv[2] || 3017);
createServer((req, res) => {
  let path = "/unreadable"; // an address that can't be read gets the not-found page
  try { path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch {}
  let file = join(root, path);
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  const ok = existsSync(file);
  if (!ok) file = join(root, "404.html");
  for (const rule of config.headers) if (new RegExp(`^${rule.source}$`).test(path)) for (const h of rule.headers) if (h.key !== "Strict-Transport-Security") res.setHeader(h.key, h.value);
  const type = types[extname(file)] || "application/octet-stream";
  res.setHeader("Content-Type", type);
  let body = readFileSync(file);
  if (/text|json|svg/.test(type)) { body = gzipSync(body); res.setHeader("Content-Encoding", "gzip"); }
  res.writeHead(ok ? 200 : 404).end(body);
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}`));
