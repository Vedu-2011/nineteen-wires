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
const [v2, v3, v4, v6] = [2, 3, 4, 6].map((v) => json(`open-data/scores-v${v}.json`));
const v6counts = json("open-data/scores-v6-counts.json");
const n = numbers(json("data/scores.json"), people, { v2, v3, v4, v6, v6counts, v7: json("open-data/scores-v7.json"), v8: json("open-data/scores-v8.json") });
const list = cards(n);
const words = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const text = (start) => { const c = list.find((x) => x.file.startsWith(start)); return `${words(c.html)} | ${c.caption}`; };
const count = (group, call) => people.filter((p) => p.group === group && (!call || p.call === call)).length;

test("fifteen cards, each with a caption of 140 characters or less", () => {
  assert.equal(list.length, 15);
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

test("the who-is-this card and the three-models card match the score files", () => {
  const one = (x) => (Math.round(x * 1e4) / 100 + 1e-9).toFixed(1);
  const { A_dementia: own, A_parkinsons: second } = v6;
  const { A_dementia: ownCounts, A_parkinsons: secondCounts } = v6counts;
  const share = ({ right, total }) => (Math.round((right / total) * 1000) / 10).toFixed(1);
  assert.match(text("13"), new RegExp(`${share(ownCounts.all)}% Dementia data, ${own.people} people\\. Guessing gets ${one(own.chance)}%\\. ${share(secondCounts.all)}% Parkinson’s data, ${second.people} people\\. Guessing gets ${one(second.chance)}%\\.`));
  const drawn = [...list.find((c) => c.file.startsWith("13")).html.matchAll(/<rect width="([\d.]+)"[\s\S]*?>([\d.]+)%<\/text>/g)].map((m) => [+(+m[1]).toFixed(1), m[2]]);
  assert.deepEqual(drawn, Object.keys(own.band).flatMap((b) => [ownCounts, secondCounts].map((s) => share(s.band[b]))).map((v) => [+(v * 14).toFixed(1), v]));
  const cell = (usual, strict) => `${one(usual)}% Kept apart: ${one(strict)}%`;
  const { nearest_neighbor: near, logistic } = v3.coin_flip;
  const mean = (m) => cell(m.shuffled_mean, m.by_person_mean);
  assert.ok(text("14").includes(`Nearest neighbor ${mean(near)} ${cell(v4.coin_flip_mean.shuffled, v4.coin_flip_mean.by_person)} Logistic regression ${mean(logistic)} ${mean(v6.B_parkinsons_logistic)} Random forest ${mean(v6.B_dementia_random_forest)} ${mean(v6.B_parkinsons_random_forest)}`));
});

test("the muscle card matches scores-v8.json, and the old one is gone", () => {
  const { dementia, parkinsons } = json("open-data/scores-v8.json");
  assert.ok(!existsSync(join(root, "docs/gallery/15-not-only-muscle.png")));
  const share = ([right, total]) => (Math.round((right / total) * 1000) / 10).toFixed(1);
  const keys = Object.keys(dementia).filter((k) => /^\d/.test(k));
  assert.equal(keys.length, 6);
  const drawn = [...list.find((c) => c.file.startsWith("15")).html.matchAll(/<rect width="([\d.]+)"[\s\S]*?>([\d.]+)%<\/text>/g)].map((m) => [+(+m[1]).toFixed(1), m[2]]);
  assert.deepEqual(drawn, [keys[0], keys[2], keys[5]].flatMap((k) => [dementia, parkinsons].map((s) => share(s[k]))).map((v) => [+(v * 10).toFixed(1), v]));
  assert.ok(text("15").includes(`${share(dementia[keys[5]])}% Dementia data, 88 people.`) && text("15").includes(`${share(parkinsons[keys[5]])}% Parkinson’s data, 149 people.`));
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
