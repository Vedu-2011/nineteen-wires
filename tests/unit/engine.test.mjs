// The test that matters most: the browser's engine must give the reference answers made by open-data/tool_ref.py.
// If this fails, the engine is wrong, never the reference file.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readTable, check, nameThePerson, flip, coin, percent1, nearest, shuffledFold, FileProblem } from "../../src/js/engine.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url));
const four = (x) => Math.round(x * 1e4) / 1e4;
const both = ({ shuffled, by_person }) => ({ shuffled: four(shuffled), by_person: four(by_person) });
const csv = (text) => new Blob([text]);

for (const name of ["sample", "sample-no-leak", "sample-second-dataset"]) {
  const file = name === "sample" ? "sample-windows" : name;
  test(`parity: ${file}.csv gives every number in ${name}-reference.json`, async () => {
    const want = JSON.parse(read(`data/${name}-reference.json`));
    const start = performance.now();
    const got = await check(await readTable(csv(read(`data/${file}.csv`))));
    console.log(`${file}: ${Math.round(performance.now() - start)} ms, real ${JSON.stringify(both(got.real))}, coin flips ${JSON.stringify(got.coin_flip.map((c) => Object.values(both(c))))}`);
    assert.deepEqual({
      rows: got.rows, people: got.people, features: got.features, labels: got.labels, real: both(got.real),
      coin_flip: got.coin_flip.map((c) => ({ repeat: c.repeat, ...both(c) })), coin_flip_mean: both(got.coin_flip_mean),
    }, want);
    assert.equal(got.leak, name !== "sample-no-leak");
    assert.equal(got.keepEvery, 1);
    assert.equal(got.mixed, 1);
  });
}

// Counts from the spec (TOOL-SPEC.md, third readout). They must match exactly.
for (const [name, right, tested, share, guess] of [["sample-windows", 205, 780, "26.3", "1.5"], ["sample-no-leak", 15, 480, "3.1", "1.7"], ["sample-second-dataset", 1149, 1788, "64.3", "0.7"]]) {
  test(`naming the person: ${name}.csv gives ${right} of ${tested}`, async () => {
    const got = await nameThePerson(await readTable(csv(read(`data/${name}.csv`))));
    assert.deepEqual([got.right, got.tested, percent1(got.share), percent1(got.guess), got.rough], [right, tested, share, guess, false]);
  });
}

test("naming the person, worked out a slow second way on messy rows (mixed order, few rows, a flat column, exact ties)", async () => {
  const sizes = Array.from({ length: 24 }, (_, k) => 1 + (k * 5) % 9);
  const list = [];
  for (let turn = 0; turn < 9; turn++) sizes.forEach((s, k) => { if (turn < s) list.push([k, (k * 3 + turn) % 4, 7, (k * turn) % 3]); });
  const got = await check(await readTable(csv(`who,group,x,flat,z\n${list.map(([k, ...v]) => `p${k},${k % 2 ? "a" : "b"},${v.join(",")}`).join("\n")}\n`)));
  const train = [], test = [];
  let used = 0;
  sizes.forEach((n, k) => { const mine = list.filter((r) => r[0] === k); const a = Math.floor(n * 0.4 + 0.5); if (a < 1) return; used++; train.push(...mine.slice(0, a)); test.push(...mine.slice(-a)); });
  const stats = [1, 2, 3].map((j) => { const m = train.reduce((s, r) => s + r[j], 0) / train.length; return Math.sqrt(train.reduce((s, r) => s + (r[j] - m) ** 2, 0) / train.length) || 1; });
  let right = 0;
  for (const t of test) {
    let best = Infinity, who;
    for (const r of train) { const s = stats.reduce((sum, sd, j) => sum + ((r[j + 1] - t[j + 1]) / sd) ** 2, 0); if (s < best - 1e-9) { best = s; who = r[0]; } }
    if (who === t[0]) right++;
  }
  assert.ok(used < 24, "someone with 1 row is skipped");
  assert.deepEqual([got.who.right, got.who.tested, got.who.guess, got.who.rough], [right, test.length, 1 / used, true]);
});

test("naming the person: one row each means nobody can be tested, and it never changes the verdict", async () => {
  const single = await check(await readTable(csv(people(40))));
  assert.deepEqual([single.who.tested, single.who.right, single.who.rough], [0, 0, true]);
  const made = await check(await readTable(csv(read("data/sample-no-leak.csv"))));
  assert.equal(made.leak, made.coin_flip_mean.shuffled >= 0.6);
});

test("the fixed coins equal the spec's formula, worked out with big whole numbers", () => {
  for (let r = 0; r < 5; r++) for (let k = 0; k < 6000; k++) {
    const want = Number((((BigInt(k) * 2654435761n + BigInt(r) * 40503n) & 0xffffffffn) >> 7n) & 1n);
    if (coin(k, r) !== want) assert.fail(`person ${k}, repeat ${r}`);
  }
});

test("a live flip with the spec's coins gives the same answer as the full check", async () => {
  const table = await readTable(csv(read("data/sample-windows.csv")));
  const want = JSON.parse(read("data/sample-reference.json")).coin_flip[2];
  const got = await flip(table, Uint8Array.from({ length: 65 }, (_, k) => coin(k, 2)));
  assert.deepEqual(both(got), { shuffled: want.shuffled, by_person: want.by_person });
});

test("the early stop never changes the nearest row, and ties go to the earlier row", async () => {
  // Small whole numbers on purpose: many exact ties and copies.
  const n = 240, d = 20;
  const table = { X: Float64Array.from({ length: n * d }, (_, i) => (Math.imul(i, 7919) >>> 5) % 3), n, d };
  table.X.fill(4, 0, 0);
  for (let i = 0; i < n; i++) { table.X[i * d + 3] = 0.1; if (i % 7 === 0 && i) table.X.copyWithin(i * d, 0, d); } // a flat column and copied rows
  const fold = shuffledFold(table);
  const work = nearest(table, fold);
  let step = work.next();
  while (!step.done) step = work.next();
  for (let i = 0; i < n; i++) {
    const train = Array.from({ length: n }, (_, t) => t).filter((t) => fold[t] !== fold[i]);
    const col = (j) => { const v = train.map((t) => table.X[t * d + j]); const m = v.reduce((a, b) => a + b) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); };
    if (i > 40) break;
    const sd = Array.from({ length: d }, (_, j) => (j === 3 ? 1 : col(j) || 1));
    let best = Infinity, at = -1;
    for (const t of train) { let s = 0; for (let j = 0; j < d; j++) s += ((table.X[i * d + j] - table.X[t * d + j]) / sd[j]) ** 2; if (s < best - 1e-9) { best = s; at = t; } }
    let mine = 0; for (let j = 0; j < d; j++) mine += ((table.X[i * d + j] - table.X[step.value[i] * d + j]) / sd[j]) ** 2;
    assert.ok(Math.abs(mine - best) < 1e-9, `row ${i}`);
    if (best === 0) assert.equal(step.value[i], at, `row ${i} is a copy: the earliest copy wins`);
  }
});

const people = (n, row = (k) => `p${k},${k % 2 ? "a" : "b"},${k * 1.5},${k % 5}`) => `who,group,x,y\n${Array.from({ length: n }, (_, k) => row(k)).join("\n")}\n`;
const fails = (text, words) => assert.rejects(readTable(csv(text)), (e) => { assert.ok(e instanceof FileProblem, String(e)); assert.match(e.message, words); return true; });

test("problems with a file are said in plain words", async () => {
  await fails("", /empty/);
  await fails("who,group,x\n", /no rows/);
  await fails("just one\n1\n2\n", /at least 3 columns/);
  await fails("a;b;c\n1;2;3\n", /commas/);
  await fails(people(19), /19 people\. That is too few people to keep apart fairly/);
  await fails(people(30, (k) => `p${k},same,1,2`), /only 1 group/);
  await fails(people(30, (k) => `p${k},g${k % 3},1,2`), /exactly 2 different groups/);
  await fails(people(30, (k) => `p${k},g${k % 2},1,${k === 6 ? "high" : 2}`), /Row 8, column “y” says “high”/);
  await fails(people(30, (k) => `p${k},g${k % 2},${k === 0 ? "" : 1},2`), /Row 2, column “x” is empty/);
  for (const odd of ["NaN", "Infinity", "0x10", "1e999", "1,5"]) await fails(people(30, (k) => `p${k},g${k % 2},1,${k === 6 ? odd : 2}`), /Row 8/);
  await fails(people(30, (k) => `p${k},g${k % 2},1${k === 3 ? "" : ",2"}`), /Row 5 has 3 columns, but the first row has 4/);
  await fails(`p,g,${Array.from({ length: 401 }, (_, i) => `c${i}`)}\n`, /more than 400/);
  await fails(`who,group,x\n"p1,a,1\n`, /quote mark/);
  await assert.rejects(readTable(new Blob([new Uint8Array([80, 75, 3, 4, 0, 0, 9])])), /does not look like a CSV/);
});

test("quotes, commas in names, Windows line ends, blank lines and a missing last line end all read the same", async () => {
  const plain = await readTable(csv(people(24)));
  const variants = [
    people(24).replaceAll("\n", "\r\n"), people(24).replaceAll("\n", "\r"), people(24).trimEnd(), `\ufeff${people(24)}\n\n`,
    people(24, (k) => `"p,""${k}""\n",${k % 2 ? "a" : "b"},"${k * 1.5}", ${k % 5}`),
  ];
  for (const text of variants) {
    const got = await readTable(csv(text));
    assert.deepEqual([got.X, got.person, got.y, got.n, got.labels], [plain.X, plain.person, plain.y, plain.n, plain.labels]);
  }
});

test("a file that arrives in many pieces reads the same as in one", async () => {
  const text = people(9000, (k) => `"patient ""${k % 51}"" é",${k % 51 % 2 ? "a" : "b"},${k},${"0".repeat(120)}${k % 7}`); // over 1 MB, so it is read in 3 pieces
  assert.ok(text.length > 1 << 20);
  const got = await readTable(csv(text));
  assert.deepEqual([got.total, got.keepEvery, got.n, got.people], [9000, 2, 4500, 51]);
  for (let i = 0; i < got.n; i++) assert.deepEqual([got.X[i * 2], got.X[i * 2 + 1]], [i * 2, (i * 2) % 7]);
});

test("too many rows: every n-th row is kept, never more than 6,000", async () => {
  for (const [total, every, kept] of [[6000, 1, 6000], [6001, 2, 3001], [18001, 4, 4501]]) {
    const got = await readTable(csv(people(total, (k) => `p${k % 41},${k % 41 % 2 ? "a" : "b"},${k},1`)));
    assert.deepEqual([got.total, got.keepEvery, got.n], [total, every, kept]);
  }
});

test("if keeping every n-th row drops a whole group, the message says that, and does not blame the file", async () => {
  await fails(people(9000, (k) => `p${k % 50},${k % 2 ? "a" : "b"},${k},1`), /kept 1 row in every 2, and that left only 1 group/);
});

test("a row order that keeps people apart by accident is noticed", async () => {
  // 20 people taking turns: row number mod 10 always puts one person in one fold.
  const got = await check(await readTable(csv(people(400, (k) => `p${k % 20},${k % 2 ? "a" : "b"},${k % 20},${k % 3}`))));
  assert.equal(got.mixed, 0);
  assert.equal(got.fits, false, "so there is no verdict");
});

test("one row per person, or people in both groups: the check says it does not fit", async () => {
  const single = await check(await readTable(csv(people(60, (k) => `p${k},${k % 2 ? "a" : "b"},${(k * 37) % 61},${(k * 17) % 23}`))));
  assert.deepEqual([single.mixed, single.in_both, single.fits], [0, 0, false]);
  const pairs = await check(await readTable(csv(people(600, (k) => `p${Math.floor(k / 20)},${k % 2 ? "a" : "b"},${Math.floor(k / 20)}.${k % 3},1`))));
  assert.deepEqual([pairs.mixed, pairs.in_both, pairs.fits], [1, 30, false]);
  const usual = await check(await readTable(csv(read("data/sample-windows.csv"))));
  assert.deepEqual([usual.mixed, usual.in_both, usual.fits], [1, 0, true]);
});

test("empty spreadsheet rows are skipped, stray spaces do not make a new person, and a missing name is an error", async () => {
  const plain = await readTable(csv(people(24)));
  const messy = await readTable(csv(`${people(24, (k) => `p${k}${k % 3 ? "" : " "}, ${k % 2 ? "a" : "b"} ,${k * 1.5},${k % 5}`)},,,\n , ,,\n`));
  assert.deepEqual([messy.n, messy.people, messy.labels, messy.person], [plain.n, plain.people, plain.labels, plain.person]);
  await fails(people(30, (k) => `${k === 4 ? "" : `p${k}`},g${k % 2},1,2`), /Row 6 has no person/);
  await fails(people(30, (k) => `p${k},${k === 4 ? " " : `g${k % 2}`},1,2`), /Row 6 has no group/);
});

test("percent1 rounds once, halves up", () => {
  assert.deepEqual([0.9065, 0.90649, 48 / 65, 0.7415, 0.5575, 0.66, 0.5, 1, 0].map(percent1), ["90.7", "90.6", "73.8", "74.2", "55.8", "66.0", "50.0", "100.0", "0.0"]);
});
