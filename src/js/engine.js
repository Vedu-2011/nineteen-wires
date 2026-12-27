// "Check your own numbers": reads a CSV and runs the usual test and the strict test on it.
// The maths is fixed in TOOL-SPEC.md and must match open-data/tool_ref.py to 4 decimals.
// No page access and no network here, so the unit tests can run it in Node.

export const MAX_ROWS = 6000;
export const MAX_COLUMNS = 400;
export const MIN_PEOPLE = 20;
export const MAX_BYTES = 200e6;
const FOLDS = 10;
const REPEATS = 5;
const MAX_CELL = 10000; // letters in one cell; longer means it is not a table

/** A problem with the visitor's file, in words they can use. */
export class FileProblem extends Error {}

const short = (text) => {
  const clean = text.replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g, " ").trim();
  return clean.length > 40 ? `${clean.slice(0, 40)}…` : clean;
};

/** Splits CSV text into rows as it arrives. Handles quotes, commas and line breaks inside quotes, and any line ending. */
class Rows {
  constructor(onRow) {
    Object.assign(this, { onRow, cells: [], cell: "", quoted: false, wasQuoted: false, justClosed: false, afterReturn: false });
  }

  push(text) {
    let from = 0; // start of plain text not yet copied into the cell
    const copy = (to) => {
      if (to > from) this.cell += text.slice(from, to);
      if (this.cell.length > MAX_CELL) throw new FileProblem("One cell in this file is far too long. It may not be a CSV, or a quote mark may be missing.");
    };
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      if (this.quoted) {
        if (c === 34) { copy(i); from = i + 1; this.quoted = false; this.justClosed = true; }
        continue;
      }
      if (c === 34) {
        if (this.justClosed) { this.cell += '"'; this.quoted = true; this.justClosed = false; from = i + 1; }
        else if (i === from && this.cell === "" && !this.wasQuoted) { this.quoted = this.wasQuoted = true; from = i + 1; }
        this.afterReturn = false;
        continue;
      }
      this.justClosed = false;
      if (c === 44) { copy(i); this.endCell(); from = i + 1; }
      else if (c === 10 && this.afterReturn) from = i + 1; // the second half of a Windows line ending
      else if (c === 10 || c === 13) { copy(i); this.endRow(); from = i + 1; }
      this.afterReturn = c === 13;
    }
    copy(text.length);
  }

  endCell() {
    this.cells.push(this.cell);
    this.cell = "";
    this.wasQuoted = false;
    if (this.cells.length > MAX_COLUMNS + 3) throw new FileProblem(`This file has more than ${MAX_COLUMNS} number columns. That is the most I can check.`);
  }

  endRow() {
    this.endCell();
    const { cells } = this;
    this.cells = [];
    this.onRow(cells);
  }

  end() {
    if (this.quoted) throw new FileProblem("A quote mark in this file never closes, so I can’t tell where the cells end.");
    if (this.cell || this.cells.length) this.endRow();
  }
}

async function eachRow(blob, onRow, pause) {
  const step = 1 << 19;
  const decoder = new TextDecoder();
  const rows = new Rows(onRow);
  for (let at = 0; at < blob.size; at += step) {
    const bytes = new Uint8Array(await blob.slice(at, at + step).arrayBuffer());
    if (bytes.includes(0)) throw new FileProblem("This does not look like a CSV file. In a spreadsheet app, save your table as CSV and try that.");
    rows.push(decoder.decode(bytes, { stream: true }));
    await pause(Math.min(1, (at + step) / blob.size));
  }
  rows.push(decoder.decode());
  rows.end();
}

const NUMBER = /^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?\s*$/;
const isBlank = (cells) => cells.every((c) => c.trim() === ""); // also the ",,,," rows a spreadsheet app leaves at the end

/** CSV file -> table. `pause(share)` is awaited often, so the caller can show progress or stop. */
export async function readTable(blob, pause = async () => {}) {
  if (!blob.size) throw new FileProblem("This file is empty.");
  if (blob.size > MAX_BYTES) throw new FileProblem("This file is over 200 MB. Try a smaller piece of it.");

  // First pass: count the rows, so I know how many to keep.
  let header;
  let total = 0;
  await eachRow(blob, (cells) => {
    if (isBlank(cells)) return;
    if (header) { total++; return; }
    header = cells;
    if (cells.length < 3) throw new FileProblem("I need at least 3 columns with commas between them: person, group, then one or more columns of numbers.");
    if (cells.length > MAX_COLUMNS + 2) throw new FileProblem(`This file has more than ${MAX_COLUMNS} number columns. That is the most I can check.`);
  }, (share) => pause(share / 2));
  if (!total) throw new FileProblem("This file has no rows under the first line.");

  // Second pass: read every row, keep every n-th.
  const keepEvery = Math.ceil(total / MAX_ROWS);
  const n = Math.ceil(total / keepEvery);
  const d = header.length - 2;
  const X = new Float64Array(n * d);
  const person = new Int32Array(n);
  const label = new Array(n);
  const people = new Map();
  const labels = new Set();
  let line = 0;
  let row = -2;
  await eachRow(blob, (cells) => {
    line++;
    if (isBlank(cells)) return;
    if (++row < 0) return; // the header
    if (cells.length !== d + 2) throw new FileProblem(`Row ${line} has ${cells.length} columns, but the first row has ${d + 2}.`);
    const who = cells[0].trim(); // "p3" and "p3 " are one person
    const group = cells[1].trim();
    if (!who || !group) throw new FileProblem(`Row ${line} has no ${who ? "group" : "person"} in it. Fill it in, or take that row out.`);
    labels.add(group);
    if (labels.size > 2) throw new FileProblem(`The second column must have exactly 2 different groups. I found at least 3: ${[...labels].map((l) => `“${short(l)}”`).join(", ")}.`);
    const keep = row % keepEvery === 0;
    const at = row / keepEvery;
    for (let j = 0; j < d; j++) {
      const text = cells[j + 2];
      const value = NUMBER.test(text) ? Number(text) : NaN;
      if (!(Math.abs(value) < 1e100)) {
        const what = text.trim() === "" ? "is empty" : `says “${short(text)}”`;
        throw new FileProblem(`Row ${line}, column “${short(header[j + 2]) || j + 3}” ${what}. I need a plain number there.`);
      }
      if (keep) X[at * d + j] = value;
    }
    if (!keep) return;
    if (!people.has(who)) people.set(who, people.size);
    person[at] = people.get(who);
    label[at] = group;
  }, (share) => pause(0.5 + share / 2));

  const names = [...new Set(label)].sort();
  if (names.length < 2 && labels.size === 2) throw new FileProblem(`This file has ${total.toLocaleString("en-US")} rows, so I kept 1 row in every ${keepEvery}, and that left only 1 group. Put the rows in a different order, or use at most ${MAX_ROWS.toLocaleString("en-US")} rows.`);
  if (names.length < 2) throw new FileProblem("The second column has only 1 group. I need exactly 2 different groups to compare.");
  if (people.size < MIN_PEOPLE) throw new FileProblem(`This file has ${people.size} ${people.size === 1 ? "person" : "people"}. That is too few people to keep apart fairly. I need at least ${MIN_PEOPLE}.${keepEvery > 1 ? ` (I kept 1 row in every ${keepEvery}, because the file is long.)` : ""}`);
  return { X, n, d, person, people: people.size, labels: names.map(short), y: Uint8Array.from(label, (l) => names.indexOf(l)), total, keepEvery, headerIsNumbers: header.slice(2).every((c) => NUMBER.test(c)) };
}

export const shuffledFold = (table) => Uint8Array.from({ length: table.n }, (_, i) => i % FOLDS);
export const personFold = (table) => Uint8Array.from(table.person, (k) => k % FOLDS);

/** For every row, the most similar row outside its own fold. Yields the number of rows done so far. */
export function* nearest({ X, n, d }, fold) {
  const found = new Int32Array(n).fill(-1);
  let done = 0;
  for (let f = 0; f < FOLDS; f++) {
    const train = [];
    const test = [];
    for (let i = 0; i < n; i++) (fold[i] === f ? test : train).push(i);
    const m = train.length;
    if (!m || !test.length) { done += test.length; continue; }

    // Average and spread of the training rows only.
    const mean = new Float64Array(d);
    const spread = new Float64Array(d);
    for (const i of train) for (let j = 0; j < d; j++) mean[j] += X[i * d + j];
    for (let j = 0; j < d; j++) mean[j] /= m;
    for (const i of train) for (let j = 0; j < d; j++) spread[j] += (X[i * d + j] - mean[j]) ** 2;
    for (let j = 0; j < d; j++) {
      const first = X[train[0] * d + j];
      const flat = train.every((i) => X[i * d + j] === first); // rounding can leave a tiny spread in a flat column
      spread[j] = flat ? 1 : Math.sqrt(spread[j] / m) || 1;
    }
    const T = new Float64Array(m * d);
    for (let t = 0; t < m; t++) for (let j = 0; j < d; j++) T[t * d + j] = (X[train[t] * d + j] - mean[j]) / spread[j];

    const q = new Float64Array(d);
    let near = 0; // training rows next to this one in the file: a good first guess, so far rows can be dropped early
    for (const i of test) {
      for (let j = 0; j < d; j++) q[j] = (X[i * d + j] - mean[j]) / spread[j];
      while (near < m && train[near] < i) near++;
      let best = Infinity;
      let bestAt = -1;
      const measure = (t) => {
        const at = t * d;
        let sum = 0;
        let j = 0;
        while (j < d) {
          const stop = Math.min(d, j + 16);
          for (; j < stop; j++) { const gap = q[j] - T[at + j]; sum += gap * gap; }
          if (sum > best) return;
        }
        if (sum < best || t < bestAt) { best = sum; bestAt = t; } // a tie goes to the earlier row
      };
      if (near > 0) measure(near - 1);
      if (near < m) measure(near);
      for (let t = 0; t < m; t++) measure(t);
      found[i] = train[bestAt];
      if (++done % 8 === 0) yield done;
    }
  }
  return found;
}

/** Share of rows whose nearest row has the same label. */
export function score(found, y) {
  let right = 0;
  for (let i = 0; i < y.length; i++) if (found[i] >= 0 && y[found[i]] === y[i]) right++;
  return right / y.length;
}

/** The fixed coin flips of the spec: person k, repeat r. */
export const coin = (k, r) => ((Math.imul(k, 2654435761) + Math.imul(r, 40503)) >>> 7) & 1;

// Kept to 4 decimals, as the reference answers are written down, so the site never shows two versions of one average.
const average = (list) => Math.round((list.reduce((s, v) => s + v, 0) / list.length) * 1e4) / 1e4;

// Runs a counting generator to its end, pausing about every 50 milliseconds.
async function run(work, pause, share) {
  let last = performance.now();
  for (;;) {
    const { value, done } = work.next();
    if (done) return value;
    if (performance.now() - last > 50) {
      await pause(share(value));
      last = performance.now();
    }
  }
}

async function bothTests(table, pause) {
  const { n } = table;
  const shuffled = await run(nearest(table, shuffledFold(table)), pause, (done) => done / n / 2);
  const byPerson = await run(nearest(table, personFold(table)), pause, (done) => 0.5 + done / n / 2);
  return { shuffled, byPerson };
}

/** Can one row name its person? Trains on the first 40% of each person's rows and tests on their last 40%. See TOOL-SPEC.md. */
export async function nameThePerson({ X, d, person, people }, pause = async () => {}) {
  const rows = Array.from({ length: people }, () => []);
  person.forEach((k, i) => rows[k].push(i));
  const part = rows.map((r) => Math.floor(r.length * 0.4 + 0.5));
  const used = part.filter((a) => a > 0).length;
  const train = rows.flatMap((r, k) => r.slice(0, part[k]));
  const test = rows.flatMap((r, k) => r.slice(r.length - part[k]));
  const picked = [...train, ...test];
  const n = picked.length;
  const table = { X: new Float64Array(n * d), n, d };
  picked.forEach((from, to) => table.X.set(X.subarray(from * d, (from + 1) * d), to * d));
  // The test rows are fold 0. The training rows get a fold number that is never tested.
  const fold = Uint8Array.from(picked, (_, i) => (i < train.length ? FOLDS : 0));
  const found = await run(nearest(table, fold), pause, (done) => done / test.length);
  const right = test.filter((row, i) => person[picked[found[train.length + i]]] === person[row]).length;
  return { right, tested: test.length, share: right / test.length, guess: 1 / used, rough: rows.some((r) => r.length < 5) };
}

/** The whole check. A nearest row does not depend on the labels, so one search serves the real labels and all coin flips. */
export async function check(table, pause = async () => {}) {
  const { n, person, people, y } = table;
  const { shuffled, byPerson } = await bothTests(table, (share) => pause(share * 0.9));
  const who = await nameThePerson(table, (share) => pause(0.9 + share * 0.1));
  const both = (labels) => ({ shuffled: score(shuffled, labels), by_person: score(byPerson, labels) });
  const flips = Array.from({ length: REPEATS }, (_, r) => ({ repeat: r, ...both(Uint8Array.from(person, (k) => coin(k, r))) }));
  const mean = { shuffled: average(flips.map((f) => f.shuffled)), by_person: average(flips.map((f) => f.by_person)) };
  // Rows whose person is also in the training rows of the usual test. If this is low, that test never mixed people.
  const seen = Array.from({ length: people }, () => new Set());
  for (let i = 0; i < n; i++) seen[person[i]].add(i % FOLDS);
  let mixed = 0;
  for (let i = 0; i < n; i++) if (seen[person[i]].size > 1) mixed++;
  // People with rows in both groups (before and after a medicine, say). One coin per person does not fit such a file.
  const groups = Array.from({ length: people }, () => new Set());
  for (let i = 0; i < n; i++) groups[person[i]].add(y[i]);
  const inBoth = groups.filter((g) => g.size > 1).length;
  const ones = y.reduce((s, v) => s + v, 0);
  return {
    rows: n, people, features: table.d, labels: table.labels, total: table.total, keepEvery: table.keepEvery,
    real: both(y), coin_flip: flips, coin_flip_mean: mean, who,
    header_is_numbers: table.headerIsNumbers, mixed: mixed / n, in_both: inBoth, fits: mixed / n >= 0.5 && !inBoth, bigger_group: Math.max(ones, n - ones) / n, leak: mean.shuffled >= 0.6,
  };
}

/** One live coin-flip round: `coins` has one 0 or 1 per person. Both tests run again from the start. */
export async function flip(table, coins, pause = async () => {}) {
  const { shuffled, byPerson } = await bothTests(table, pause);
  const labels = Uint8Array.from(table.person, (k) => coins[k]);
  return { shuffled: score(shuffled, labels), by_person: score(byPerson, labels) };
}

/** 0.7415 -> "74.2". The tiny extra makes an exact half round up. */
export const percent1 = (share) => (share * 100 + 1e-9).toFixed(1);
