// The gallery cards must say what the data says. Values are read straight from data/*.json here,
// not through numbers(), so a mistake in numbers() cannot hide.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { numbers } from "../../src/numbers.mjs";
import { cards, thumbnail } from "../../src/gallery.mjs";

const root = join(import.meta.dirname, "../..");
const json = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const people = json("data/people.json").people;
const [v2, v3, v4] = [2, 3, 4].map((v) => json(`open-data/scores-v${v}.json`));
const n = numbers(json("data/scores.json"), people, { v2, v3, v4 });
const list = cards(n);
const words = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const text = (start) => { const c = list.find((x) => x.file.startsWith(start)); return `${words(c.html)} | ${c.caption}`; };
const count = (group, call) => people.filter((p) => p.group === group && (!call || p.call === call)).length;

test("twelve cards, each with a caption of 140 characters or less", () => {
  assert.equal(list.length, 12);
  for (const c of list) assert.ok(c.caption.length <= 140, `${c.file}: ${c.caption.length}`);
});

test("cards about people match a fresh count of the 88 people", () => {
  const groups = [...new Set(people.map((p) => p.group))];
  const calls = [...new Set(people.map((p) => p.call))];
  assert.equal(groups.length, 3); assert.equal(calls.length, 3);
  assert.match(text("04"), new RegExp(`^${count("ftd", "alzheimers")} of ${count("ftd")} `));
  assert.match(text("04"), new RegExp(`${count("ftd", "cant_tell")} can’t tell ${count("ftd", "healthy")} called healthy`));
  assert.match(text("06"), new RegExp(`^${people.length} real people`));
  assert.match(text("12"), new RegExp(`tested it on ${people.length} people`));
  const right = count("alzheimers", "alzheimers") + count("healthy", "healthy");
  const wrong = count("alzheimers", "healthy") + count("healthy", "alzheimers");
  const silent = count("alzheimers", "cant_tell") + count("healthy", "cant_tell");
  assert.match(text("09"), new RegExp(`^${right} of ${right + wrong} `));
  assert.match(text("09"), new RegExp(`${right} right ${wrong} wrong ${silent} can’t tell`));
});

test("the coin-flip card and the front-against-back card match the later runs", () => {
  const whole = (x) => Math.round(x * 100);
  assert.match(text("02"), new RegExp(`^${whole(v4.coin_flip_mean.shuffled)}% what the usual test gave`));
  assert.match(text("02"), new RegExp(`${v4.people} people, Parkinson’s data \\(eyes open\\)\\. It was ${whole(v3.coin_flip.nearest_neighbor.shuffled_mean)}% on the dementia data \\(eyes closed\\)`));
  assert.match(text("11"), new RegExp(`^${v2.ten_numbers.ftd_caught} `));
  assert.match(text("11"), new RegExp(`got ${v2.ten_numbers.right} of ${v2.ten_numbers.n}\\.`));
});

test("every other number on a card is a published number in SOURCES.md", () => {
  const sources = readFileSync(join(root, "SOURCES.md"), "utf8");
  const extra = new Set(["2023", "004504", "50"]); // the data set's year and id, and the 50% that guessing on a coin flip gets
  for (const c of [...list.map((x) => ({ file: x.file, all: `${words(x.html)} ${x.caption}` })), { file: "thumbnail", all: words(thumbnail(n)) }])
    for (const found of c.all.match(/\d[\d,.]*\d|\d/g) ?? [])
      assert.ok(extra.has(found) || new RegExp(`(?<![\\d.,])${found.replace(/\./g, "\\.")}(?![\\d]|[.,]\\d)`).test(sources), `${c.file}: ${found} is not in SOURCES.md`);
});

test("the files and the captions in docs/gallery are the current ones", () => {
  const captions = readFileSync(join(root, "docs/gallery/CAPTIONS.md"), "utf8");
  for (const c of list) {
    const png = readFileSync(join(root, `docs/gallery/${c.file}.png`));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1800, 1200], c.file);
    assert.ok(captions.includes(`\`${c.file}.png\`: ${c.caption}`), c.file);
  }
  assert.ok(existsSync(join(root, "docs/gallery/thumbnail.png")));
});
