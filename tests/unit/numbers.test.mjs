// Every number on the built page is checked against the data files, worked out again here on purpose
// (this file does not use src/numbers.mjs, so a mistake there cannot hide). Run `npm run build` first.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const root = new URL("../../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const scores = JSON.parse(read("data/scores.json"));
const { people } = JSON.parse(read("data/people.json"));
const text = (p) => read(p).replace(/<(script|style|template)[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/ ([.,])/g, "$1");
const home = text("dist/index.html");
const how = text("dist/how/index.html");
const check = text("dist/check/index.html");
const v2 = JSON.parse(read("open-data/scores-v2.json"));
const v3 = JSON.parse(read("open-data/scores-v3.json"));
const v4 = JSON.parse(read("open-data/scores-v4.json"));
const one = (x) => (Math.round(x * 1e4) / 100 + 1e-9).toFixed(1); // 0.7415 -> 74.2, halves up
const count = (test) => people.filter(test).length;
const has = (page, words) => assert.ok(page.includes(words), `page should say: ${words}`);

test("shipped data files are the same as the frozen ones", () => {
  assert.equal(read("dist/data/scores.json"), read("data/scores.json"));
  assert.equal(read("dist/data/people.json"), read("data/people.json"));
  for (const f of ["sample-windows.csv", "sample-no-leak.csv", "sample-second-dataset.csv", "sample-reference.json", "sample-no-leak-reference.json", "sample-second-dataset-reference.json"]) assert.equal(read(`dist/data/${f}`), read(`data/${f}`), f);
  for (const f of ["scores-v2.json", "scores-v3.json", "scores-v4.json", "tool_ref.py", "PLAN-2.md", "PLAN-3.md", "PLAN-4.md"]) assert.equal(read(`dist/open-data/${f}`), read(`open-data/${f}`), f);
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
  const slow = Array.from({ length: a.n + 1 }, (_, i) => i).filter((i) => +(i / a.n).toFixed(3) === a.ratio_acc);
  assert.equal(slow.length, 1);
  const big = Math.round(v4.coin_flip_mean.shuffled * 100);
  const rows = [...read("dist/index.html").matchAll(/data-count>(\d+)<\/span>(%?) <small>(?:of (\d+)|on coin flips)</g)].map((m) => [+m[1], m[2] || +m[3]]);
  assert.deepEqual(rows, [[big, "%"], [ftd.called_alz, ftd.n], [right, a.n]]);
  assert.equal([...read("dist/index.html").matchAll(/data-count/g)].length, 3, "no other big number");
  has(home, `One number, how slow the waves are, gets ${slow[0]}. My AI uses 95 numbers and did not clearly beat it.`);
  has(home, `gets ${a.n_pos} of ${a.n}`);
  has(home, `${Math.round(a.acc_ci[0] * 100)}% to ${Math.round(a.acc_ci[1] * 100)}% The group is small, so the true score behind ${right} of ${a.n} is probably in this range (the 95% range).`);
  has(home, `${a.cant_tell.right_of_answered} of ${a.cant_tell.answered} Right when it may say “can’t tell”. It says that for the other ${a.n - a.cant_tell.answered}.`);
  has(home, `it is the ${count((p) => p.group === "ftd" && p.call === "alzheimers")} in the chart above`);
  has(home, `${f.confusion.pos_called_pos + f.confusion.neg_called_neg} of ${f.n} Right when asked to tell Alzheimer’s and frontotemporal dementia apart. Always guessing Alzheimer’s gets the same.`);
  assert.equal(f.confusion.pos_called_pos + f.confusion.neg_called_neg, f.n_pos);
  assert.ok(a.model_minus_ratio_ci[0] < 0 && a.model_minus_ratio_ci[1] > 0, "“did not clearly beat” needs a range that includes zero");
});

test("bars draw the right number of strokes", () => {
  const figures = [...read("dist/index.html").matchAll(/<figure class="strokes(?: fooled)?">[\s\S]*?<\/figure>/g)].map((m) => [m[0].match(/class="on"/g).length, m[0].match(/class="off"/g).length]);
  assert.deepEqual(figures, [[16, 7], [48, 17]]);
});

test("the leak numbers", () => {
  const { leak, A_vs_C: a } = scores;
  has(home, `Usual test, same person in training and test: ${(leak.shuffled_windows_acc * 100).toFixed(1)}%`);
  has(home, `Strict test, people kept apart: ${(leak.by_person_acc * 100).toFixed(1)}%`);
  has(home, "look 9.5 points better");
  assert.equal(+((leak.shuffled_windows_acc - leak.by_person_acc) * 100).toFixed(1), 9.5);
  has(home, `${leak.windows.toLocaleString("en-US")} single pieces of recording`);
  const near = v3.real_labels_nearest_neighbor;
  assert.equal(near.windows, leak.windows);
  has(home, `Nearest neighbor got ${one(near.shuffled)}% and ${one(near.by_person)}%.`);
  const whole = ((a.confusion.pos_called_pos + a.confusion.neg_called_neg) / a.n * 100).toFixed(1); // 48 of 65, rounded once
  has(home, `My main score further down, ${whole}%, is a different question: it scores whole people, and this ${one(leak.by_person_acc)}% scores single pieces.`);
});

test("the coin flips on both datasets, side by side, with eyes open or closed said", () => {
  const { nearest_neighbor: near, logistic } = v3.coin_flip;
  has(home, `Dementia data, ${v3.people} people, eyes closed Average of ${v3.repeats} rounds of coin flips Usual test (windows shuffled): ${one(near.shuffled_mean)}% Strict test (people kept apart): ${one(near.by_person_mean)}%`);
  has(home, `The usual test gave ${one(near.shuffled_min)}% to ${one(near.shuffled_max)}%.`);
  has(home, `Another kind (logistic regression) got ${one(logistic.shuffled_mean)}% and ${one(logistic.by_person_mean)}%.`);
  has(home, `Parkinson’s data, ${v4.people} people, eyes open Average of ${v4.coin_flip.length} rounds of coin flips Usual test (windows shuffled): ${one(v4.coin_flip_mean.shuffled)}% Strict test (people kept apart): ${one(v4.coin_flip_mean.by_person)}%`);
  has(home, "I did the same kind of check on a second dataset from different labs. The effect was bigger.");
  assert.ok(v4.coin_flip_mean.shuffled > near.shuffled_mean);
});

test("scoreboard: the coin-flip row and the lower list match the later runs", () => {
  has(home, `The strict test gave ${one(v4.coin_flip_mean.by_person)}%. ${Math.round(v3.coin_flip.nearest_neighbor.shuffled_mean * 100)}% on my dementia data (eyes closed), same coin flips. The strict test gave ${one(v3.coin_flip.nearest_neighbor.by_person_mean)}%.`);
  const t = v2.ten_numbers;
  has(home, `${t.right} of ${t.n}, and it caught ${t.ftd_caught} people with frontotemporal dementia`.replace("caught 0 of 23", "caught 0 of the 23"));
  has(home, `${one(v4.real.shuffled)}%, then ${one(v4.real.by_person)}% Parkinson’s or not, on the second dataset`);
  // Count the groups in the sample file itself: 100 of the 149 have Parkinson's.
  const label = new Map(read("data/sample-second-dataset.csv").trim().split("\n").slice(1).map((l) => l.split(",").slice(0, 2)));
  const sick = [...label.values()].filter((l) => l === "parkinsons").length;
  has(home, `gets ${one(sick / label.size)}% (${sick} of ${label.size})`);
  assert.ok(v4.real.by_person < sick / label.size, "“did not beat guessing” has to be true");
});

test("the four plans were written before their scores, and /how/ gives the times", () => {
  const log = read("open-data/PLAN-commit-log.txt");
  const at = (words) => { const l = log.split("\n").filter((x) => x.includes(words)); assert.equal(l.length, 1, words); const [, m, d, t] = l[0].match(/2026-(\d\d)-(\d\d)T(\d\d:\d\d)/); assert.equal(m, "12"); return `Dec ${d}, ${t}`; };
  has(how, "(UTC, December 26 and 27, 2026)");
  has(how, `1. Alzheimer’s or healthy ${at("Test plan before any score")} after the plan`);
  has(how, `2. Front against back ${at("Second run plan")} ${at("Second run scores")}`);
  has(how, `3. Coin flips ${at("Third run plan")} ${at("Third run scores")}`);
  has(how, `4. Second dataset ${at("Fourth run plan")} ${at("Fourth run scores")}`);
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
  for (const [fact, link, inSources = fact] of [["3.6 years on average", "theaftd.org/what-is-ftd/disease-overview", "takes 3.6 years"], ["75% of 55 million people", "alzint.org", "75 percent of 55 million people"], ["A review looked at 63 papers", "10.3389/fnins.2024.1373515", "review of 63"], ["Only 17 clearly avoided this mistake", "10.3389/fnins.2024.1373515", "only 17 (27.0%)"]]) {
    assert.ok(sources.includes(inSources), `SOURCES.md has ${inSources}`);
    has(home, fact);
    assert.ok(sources.includes(link) && html.includes(link), `both link to ${link}`);
  }
});

test("the 2026 review of papers on these recordings, on three pages, with its links", () => {
  const doi = 'href="https://doi.org/10.1007/s11571-026-10464-w"';
  const sources = read("SOURCES.md");
  const readme = read("README.md").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/'/g, "’");
  const { pos_called_pos, neg_called_neg } = scores.A_vs_C.confusion;
  const block = `It is still happening on these exact recordings. In 2026 the people who published them reviewed 46 papers built on them. Only 12 passed all of their checks. The average reported Alzheimer’s score was 90.8% across all the papers, and 82.1% in those 12. My own AI, with people kept apart, got ${((pos_called_pos + neg_called_neg) / scores.A_vs_C.n * 100).toFixed(1)}%.`;
  for (const words of ["46 papers", "90.8%", "82.1%", block]) has(home, words);
  has(readme, block);
  has(check, "On the recordings this site uses, a 2026 review found only 12 of 46 papers passed all of its checks.");
  assert.ok(!home.includes("a 2026 review found"), "that line is only on /check/");
  has(how, "Others have measured this too A public project measured the same leak on these recordings in December 2026 with scripts and notebooks ( github.com/jgtux/eeg-dementia-leakage ).");
  assert.match(read("dist/index.html"), /<a href="https:\/\/doi\.org\/10\.1007\/s11571-026-10464-w"[^>]*>reviewed 46 papers<\/a>/);
  for (const page of ["dist/index.html", "dist/check/index.html", "dist/how/index.html"]) assert.ok(read(page).includes(doi), page);
  for (const url of ["https://pmc.ncbi.nlm.nih.gov/articles/PMC13184051/", "https://github.com/jgtux/eeg-dementia-leakage"]) assert.ok(read("dist/how/index.html").includes(`href="${url}"`), url);
  for (const fact of ["90.81%", "82.11%", "12 studies were categorized as validity 1", "often exhibited methodological issues such as data leakage", "PMC13184051"]) assert.ok(sources.includes(fact), fact);
});

test("wording rules on every page", () => {
  for (const page of ["dist/index.html", "dist/check/index.html", "dist/how/index.html", "dist/privacy/index.html", "dist/404.html"]) {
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

// The planner's note 2: say what the tool really does, everywhere.
const PIECES = "Each recording is cut into short pieces. Shuffling the pieces puts the same person on both sides of the test, so an AI can score well just by recognizing the person.";
test("the pages say what the tool really does", () => {
  for (const page of [home, check]) {
    has(page, "Check your own numbers");
    has(page, PIECES);
    has(page, "It doesn’t run your model. It runs a simple model of its own on your numbers, two ways. If made-up coin-flip groups score high the usual way, a shuffled score on these numbers can’t be trusted, whatever model made it.");
    has(page, "Each row one piece of a recording Column 1 which person Column 2 the group (two groups) The rest your numbers");
    has(page, "“No problem found” can still be wrong. This uses one simple model, so a stronger model might recognize people from numbers this one can’t. It only looks for this one mistake.");
  }
  has(home, "A score that isn’t real ends up as a wrong answer about a person. My AI is 99.9%");
  assert.ok(check.indexOf(PIECES) < check.search(/\d%/) || !/\d%/.test(check), "explained before the first percent on /check/");
  const tests = home.slice(home.indexOf("I made up two groups")); // the 99.9% above is one answer about one man, not a test score
  assert.ok(tests.indexOf(PIECES) >= 0 && tests.indexOf(PIECES) < tests.search(/\d%/), "explained before the first test score");
  assert.ok(!/\d%/.test(home.slice(home.indexOf("See how a score can fool you"), home.indexOf(PIECES))));
});

test("words that would claim too much are nowhere in the built site", () => {
  const files = readdirSync(new URL("dist/", root), { recursive: true }).filter((f) => /\.(html|js|css|json|md|py|txt|svg)$/.test(f));
  assert.ok(files.length > 20);
  for (const f of files) {
    const words = read(`dist/${f}`).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    assert.doesNotMatch(words, /see if your score is real|tests? your (AI|model)\b|unhackable|100% secure/i, f);
    // The reference script keeps its first name in a comment: that file is never edited.
    if (f !== "open-data/tool_ref.py") assert.doesNotMatch(words, /check your own (test|model|AI)\b/i, f);
  }
});
