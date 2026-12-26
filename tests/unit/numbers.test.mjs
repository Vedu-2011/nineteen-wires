// Every number on the built page is checked against the data files, worked out again here on purpose
// (this file does not use src/numbers.mjs, so a mistake there cannot hide). Run `npm run build` first.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const root = new URL("../../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const scores = JSON.parse(read("data/scores.json"));
const { people } = JSON.parse(read("data/people.json"));
const text = (p) => read(p).replace(/<(script|style|template)[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/ ([.,])/g, "$1");
const home = text("dist/index.html");
const how = text("dist/how/index.html");
const count = (test) => people.filter(test).length;
const has = (page, words) => assert.ok(page.includes(words), `page should say: ${words}`);

test("shipped data files are the same as the frozen ones", () => {
  assert.equal(read("dist/data/scores.json"), read("data/scores.json"));
  assert.equal(read("dist/data/people.json"), read("data/people.json"));
});

test("first screen: 99.9%, 64-year-old man, and he has frontotemporal dementia", () => {
  const him = people.find((p) => p.id === "sub-085");
  assert.deepEqual([him.group, him.sex, him.age, him.call], ["ftd", "M", 64, "alzheimers"]);
  has(home, `My AI is ${(him.p_alz * 100).toFixed(1)}% sure this man has Alzheimer’s.`);
  has(home, "real 64-year-old man");
  has(home, "Frontotemporal dementia. A different disease.");
});

test("scoreboard rows equal scores.json and the 88 people", () => {
  const { A_vs_C: a, A_vs_F: f, F_scored_by_A_vs_C: ftd } = scores;
  const alz = (p) => p.p_alz >= 0.5;
  const rightAgain = count((p) => (p.group === "alzheimers" && alz(p)) || (p.group === "healthy" && !alz(p)));
  const sureAgain = people.filter((p) => p.group !== "ftd" && p.call !== "cant_tell");
  const right = a.confusion.pos_called_pos + a.confusion.neg_called_neg;
  assert.equal(right, rightAgain);
  assert.equal(right / a.n, 48 / 65);
  assert.equal(+(right / a.n).toFixed(3), a.acc);
  assert.equal(sureAgain.length, a.cant_tell.answered);
  assert.equal(sureAgain.filter((p) => p.call === p.group).length, a.cant_tell.right_of_answered);
  assert.equal(count((p) => p.group === "ftd" && alz(p)), ftd.called_alz);
  const one = Array.from({ length: a.n + 1 }, (_, i) => i).filter((i) => +(i / a.n).toFixed(3) === a.ratio_acc);
  assert.equal(one.length, 1);
  const rows = [...read("dist/index.html").matchAll(/data-count>(\d+)<\/span> <small>of (\d+)</g)].map((m) => [+m[1], +m[2]]);
  assert.deepEqual(rows, [[right, a.n], [a.cant_tell.right_of_answered, a.cant_tell.answered], [one[0], a.n], [ftd.called_alz, ftd.n]]);
  has(home, `gets ${a.n_pos} of ${a.n}`);
  has(home, `between ${Math.round(a.acc_ci[0] * 100)}% and ${Math.round(a.acc_ci[1] * 100)}% (the 95% range)`);
  has(home, `for the other ${a.n - a.cant_tell.answered}.`);
  has(home, `it is the ${count((p) => p.group === "ftd" && p.call === "alzheimers")} in the chart above`);
  has(home, `it got ${f.confusion.pos_called_pos + f.confusion.neg_called_neg} of ${f.n}, the same as always guessing`);
  assert.equal(f.confusion.pos_called_pos + f.confusion.neg_called_neg, f.n_pos);
  assert.ok(a.model_minus_ratio_ci[0] < 0 && a.model_minus_ratio_ci[1] > 0, "“did not clearly beat” needs a range that includes zero");
});

test("bars draw the right number of strokes", () => {
  const figures = [...read("dist/index.html").matchAll(/<figure class="strokes(?: fooled)?">[\s\S]*?<\/figure>/g)].map((m) => [m[0].match(/class="on"/g).length, m[0].match(/class="off"/g).length]);
  assert.deepEqual(figures, [[48, 17], [38, 7], [47, 18], [16, 7]]);
});

test("the leak numbers", () => {
  const { leak } = scores;
  has(home, `${(leak.shuffled_windows_acc * 100).toFixed(1)}% Same person`);
  has(home, `${(leak.by_person_acc * 100).toFixed(1)}% People kept apart`);
  has(home, "look 9.5 points better");
  assert.equal(+((leak.shuffled_windows_acc - leak.by_person_acc) * 100).toFixed(1), 9.5);
  has(home, `${leak.windows.toLocaleString("en-US")} single pieces of recording`);
});

test("group sizes and each group's three counts", () => {
  const c = (g, call) => count((p) => p.group === g && p.call === call);
  assert.deepEqual(["alzheimers", "healthy", "ftd"].map((g) => count((p) => p.group === g)), [36, 29, 23]);
  has(home, `${people.length} real people`);
  has(home, `${c("alzheimers", "alzheimers")} flagged, ${c("alzheimers", "cant_tell")} can’t tell, ${c("alzheimers", "healthy")} called healthy`);
  has(home, `${c("healthy", "healthy")} called healthy, ${c("healthy", "cant_tell")} can’t tell, ${c("healthy", "alzheimers")} flagged as Alzheimer’s`);
  has(home, `${c("ftd", "alzheimers")} flagged as Alzheimer’s, ${c("ftd", "cant_tell")} can’t tell, ${c("ftd", "healthy")} called healthy`);
});

test("how page: groups, ages, caught and cleared", () => {
  const { confusion: k, n, n_pos } = scores.A_vs_C;
  const ages = people.map((p) => p.age);
  has(how, "36 with Alzheimer’s disease, 23 with frontotemporal dementia, and 29 healthy people");
  has(how, `${Math.min(...ages)} to ${Math.max(...ages)} years old`);
  has(how, `It caught ${k.pos_called_pos} of ${n_pos} people with Alzheimer’s and cleared ${k.neg_called_neg} of ${n - n_pos} healthy people`);
});

test("how page: the middle slow-wave number of each group, and the leak test", () => {
  const middle = (g) => { const l = people.filter((p) => p.group === g).map((p) => p.theta_alpha_ratio).sort((a, b) => a - b); const h = l.length / 2; return (l.length % 2 ? l[Math.floor(h)] : (l[h - 1] + l[h]) / 2).toFixed(1); };
  assert.deepEqual([middle("healthy"), middle("alzheimers"), middle("ftd")], ["1.4", "2.9", "2.3"]);
  has(how, "was 1.4 in the healthy group, 2.9 with Alzheimer’s and 2.3 with frontotemporal dementia");
  has(how, "gave 82.3%. Keeping people apart gave 72.8%.");
});

test("outside facts match SOURCES.md, with their links", () => {
  const sources = read("SOURCES.md");
  const html = read("dist/index.html");
  for (const [fact, link, inSources = fact] of [["3.6 years on average", "theaftd.org/what-is-ftd/disease-overview", "takes 3.6 years"], ["75% of 55 million people", "alzint.org", "75 percent of 55 million people"], ["looked at 63 papers", "10.3389/fnins.2024.1373515", "review of 63"], ["Only 17 clearly avoided", "10.3389/fnins.2024.1373515", "only 17 (27.0%)"]]) {
    assert.ok(sources.includes(inSources), `SOURCES.md has ${inSources}`);
    has(home, fact);
    assert.ok(sources.includes(link) && html.includes(link), `both link to ${link}`);
  }
});

test("wording rules on every page", () => {
  for (const page of ["dist/index.html", "dist/how/index.html", "dist/privacy/index.html", "dist/404.html"]) {
    const words = text(page);
    assert.doesNotMatch(words, /\b(we|our|us)\b/i, `${page} speaks as one person`);
    assert.doesNotMatch(words, /detects? Alzheimer|diagnoses Alzheimer|AI (detects|diagnoses)|\bpatient \d|both diseases slow|dementia slows/i, page);
  }
  const html = read("dist/index.html");
  const part = (start, end) => html.slice(html.indexOf(start), html.indexOf(end, html.indexOf(start)));
  for (const [start, end] of [['id="first"', 'id="hero-trace"'], ['id="filter-note"', 'id="chart"'], ['id="person"', "</article>"], ['id="score"', 'class="score"'], ["<footer", "</footer>"]]) {
    assert.ok(part(start, end).includes("Research demo, not a diagnosis"), `disclaimer after ${start}`);
  }
});
