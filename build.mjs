// Turns src/ + data/ into plain static files in dist/. No bundler, no network.
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { numbers } from "./src/numbers.mjs";
import { check, home, how, notFound, privacy } from "./src/pages.mjs";

const root = import.meta.dirname;
const dist = join(root, "dist");
const read = (path) => readFileSync(join(root, path));
const json = (path) => JSON.parse(read(path));

const { people } = json("data/people.json");
const model = json("data/model.json");
const later = { v2: json("open-data/scores-v2.json"), v3: json("open-data/scores-v3.json"), v4: json("open-data/scores-v4.json"), v6: json("open-data/scores-v6.json"), v6counts: json("open-data/scores-v6-counts.json"), v7: json("open-data/scores-v7.json"), v8: json("open-data/scores-v8.json") };
const n = numbers(json("data/scores.json"), people, later);
const SAMPLES = ["sample-windows", "sample-second-dataset", "sample-no-leak"];
const bytes = Object.fromEntries(SAMPLES.map((name) => [name, read(`data/${name}.csv`).length]));

const FONTS = "node_modules/@fontsource-variable";
const files = {
  "app.js": read("src/js/app.js"),
  "eeg.js": read("src/js/eeg.js"),
  "trace.js": read("src/js/trace.js"),
  "tool.js": read("src/js/tool.js"),
  "engine.js": read("src/js/engine.js"),
  "worker.js": read("src/js/worker.js"),
  "styles.css": read("src/styles.css"),
  "display.woff2": read(`${FONTS}/radio-canada-big/files/radio-canada-big-latin-wght-normal.woff2`),
  "text.woff2": read(`${FONTS}/albert-sans/files/albert-sans-latin-wght-normal.woff2`),
  "people.json": read("data/people.json"),
  "clips.bin": Buffer.concat(people.map((p) => read(`data/clips/${p.id}.bin`))),
  "him.bin": read("data/clips/sub-085.bin"),
};
const hash = createHash("sha256");
for (const [name, bytes] of Object.entries(files)) hash.update(name).update(bytes);
hash.update(read("src/pages.mjs")).update(read("src/numbers.mjs")).update(read("data/scores.json")).update(JSON.stringify(later));
for (const name of SAMPLES) hash.update(read(`data/${name}.csv`));
const version = hash.digest("hex").slice(0, 10);
const assets = `/a/${version}/`;

if (existsSync(dist)) rmSync(dist, { recursive: true });
const write = (path, bytes) => {
  mkdirSync(join(dist, path, ".."), { recursive: true });
  writeFileSync(join(dist, path), bytes);
};
for (const [name, bytes] of Object.entries(files)) write(`a/${version}/${name}`, bytes);
write("index.html", home(n, assets, bytes));
write("check/index.html", check(n, assets, bytes));
write("how/index.html", how(n, assets, model));
write("privacy/index.html", privacy(n, assets));
write("404.html", notFound(assets));
write("icon.svg", read("src/icon.svg"));
if (existsSync(join(root, "src/share.jpg"))) write("share.jpg", read("src/share.jpg"));
cpSync(join(root, "open-data"), join(dist, "open-data"), { recursive: true });
for (const name of ["people.json", "scores.json", "model.json", "sample-reference.json", "sample-no-leak-reference.json", "sample-second-dataset-reference.json", ...SAMPLES.map((s) => `${s}.csv`)]) write(`data/${name}`, read(`data/${name}`));

const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const cached = walk(dist)
  .map((f) => `/${relative(dist, f)}`.replace(/index\.html$/, ""))
  .filter((f) => !["/404.html", "/share.jpg", "/open-data/plan-history.bundle"].includes(f)); // the bundle is 7 MB: only for people who click it
write("sw.js", read("src/sw.js").toString().replace("__VERSION__", version).replace("__FILES__", JSON.stringify(cached)));
console.log(`built dist/ version ${version}, ${walk(dist).length} files`);
