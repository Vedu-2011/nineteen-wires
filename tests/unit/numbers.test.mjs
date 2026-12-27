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
const v6 = JSON.parse(read("open-data/scores-v6.json"));
const v6counts = JSON.parse(read("open-data/scores-v6-counts.json"));
const v7 = JSON.parse(read("open-data/scores-v7.json"));
const v8 = JSON.parse(read("open-data/scores-v8.json"));
const cuts = ["1_all", "2_no_gamma_all_wires", "3_no_gamma_beta_all_wires", "4_no_gamma_no_edge", "5_no_gamma_beta_no_edge", "6_no_gamma_beta_no_edge_no_back"].map((k) => [v8.dementia[k], v8.parkinsons[k]].map(([right, total]) => ({ right, total })));
const drawnBars = (p) => [...read(p).matchAll(/<svg class="name-bar"[^>]*><rect class="(own|second)"[^>]* width="([\d.]+)%"[^>]*>[\s\S]*?<text[^>]*>([\d.]+)%<\/text>/g)].map((m) => [m[1], +m[2], m[3]]);
const share = ({ right, total }) => (Math.round((right / total) * 1000) / 10).toFixed(1); // raw counts, rounded once
const one = (x) => (Math.round(x * 1e4) / 100 + 1e-9).toFixed(1); // 0.7415 -> 74.2, halves up
const count = (test) => people.filter(test).length;
const has = (page, words) => assert.ok(page.includes(words), `page should say: ${words}`);

test("shipped data files are the same as the frozen ones", () => {
  assert.equal(read("dist/data/scores.json"), read("data/scores.json"));
  assert.equal(read("dist/data/people.json"), read("data/people.json"));
  for (const f of ["sample-windows.csv", "sample-no-leak.csv", "sample-second-dataset.csv", "sample-reference.json", "sample-no-leak-reference.json", "sample-second-dataset-reference.json"]) assert.equal(read(`dist/data/${f}`), read(`data/${f}`), f);
  for (const f of ["scores-v2.json", "scores-v3.json", "scores-v4.json", "scores-v6.json", "scores-v6-counts.json", "score6.py", "scores-v7.json", "score7.py", "PLAN-7.md", "RESULT-7.md", "scores-v8.json", "score8.py", "PLAN-8.md", "plan-history.bundle", "tool_ref.py", "PLAN-2.md", "PLAN-3.md", "PLAN-4.md", "PLAN-5-paper-count.md", "RESULT-5.md", "PLAN-6.md", "PLAN-commit-log.txt"]) assert.equal(read(`dist/open-data/${f}`), read(`open-data/${f}`), f);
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
  has(home, `${one(near.shuffled_mean)}% is the average of ${v3.repeats} rounds (${one(near.shuffled_min)}% to ${one(near.shuffled_max)}%).`);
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

test("the plans were written before their scores, one was stopped, and /how/ gives the times", () => {
  const log = read("open-data/PLAN-commit-log.txt");
  const at = (words) => { const l = log.split("\n").filter((x) => x.includes(words)); assert.equal(l.length, 1, words); const [, m, d, t] = l[0].match(/2026-(\d\d)-(\d\d)T(\d\d:\d\d)/); assert.equal(m, "12"); return `Dec ${d}, ${t}`; };
  has(how, "(UTC, December 26 and 27, 2026)");
  has(how, `1. Alzheimer’s or healthy ${at("Test plan before any score")} after the plan`);
  has(how, `2. Front against back ${at("Second run plan")} ${at("Second run scores")}`);
  has(how, `3. Coin flips ${at("Third run plan")} ${at("Third run scores")}`);
  has(how, `4. Second dataset ${at("Fourth run plan")} ${at("Fourth run scores")}`);
  has(how, `5. Count of papers ${at("Plan 5: paper count")} stopped ${at("Plan 5 stopped")}, no scores`);
  has(how, `6. Who is this? ${at("Plan 6: person recognition")} ${at("Run 6 scores")}`);
  const second = (words) => log.split("\n").find((x) => x.includes(words)).match(/T(\d\d:\d\d:\d\d)/)[1];
  has(how, `7. Is it just muscle? Dec 27, ${second("Plan 7:")} Dec 27, ${second("Run 7 scores")} ( part withdrawn )`);
  has(how, `8. Is it just muscle, done right Dec 27, ${second("Plan 8:")} Dec 27, ${second("Run 8 scores")}`);
  has(read("README.md"), `| Dec 27, ${second("Plan 8:")} | Dec 27, ${second("Run 8 scores")} |`);
  has(read("README.md"), `| Dec 27, ${second("Plan 7:")} | Dec 27, ${second("Run 7 scores")}, part withdrawn |`);
  has(how, "I ran seven tests (1, 2, 3, 4, 6, 7 and 8), and saved a plan with a time stamp before the scores of each one.");
  for (const page of [how, read("README.md")]) assert.doesNotMatch(page, /(four|five|six) (test plans|tests|runs)/i);
  has(how, "The first test’s scores were only added to that history later, with test 8");
  for (const page of [how, read("README.md")]) assert.doesNotMatch(page, /not in that history/);
});

test("who is this: every number is from the counts in scores-v6-counts.json, on the home page, /how/, README and SOURCES", () => {
  const { A_dementia: own, A_parkinsons: second } = v6counts;
  const bands = ["delta", "theta", "alpha", "beta", "gamma"];
  assert.deepEqual([own.all, second.all, own.band.gamma, second.band.gamma, own.band.theta, second.band.delta, own.all_by_group.alzheimers].map(share), ["34.7", "64.3", "36.1", "62.0", "7.2", "30.6", "30.5"]);
  has(home, `named the right person ${share(own.all)}% of the time out of ${v6.A_dementia.people} people. Guessing gets ${one(v6.A_dementia.chance)}%. On the second dataset it was ${share(second.all)}% out of ${v6.A_parkinsons.people}.`);
  // The chart: each bar's number, its length (0% to 80%) and its order.
  const bars = drawnBars("dist/how/index.html");
  assert.deepEqual(bars.map((b) => [b[0], b[2]]), bands.flatMap((b) => [["own", share(own.band[b])], ["second", share(second.band[b])]]));
  for (const [, width, value] of bars) assert.ok(Math.abs(width - value / 0.8) < 0.01, `bar for ${value}%`);
  // “It was gamma” and “theta gave away the least on the dementia data” have to be true.
  for (const set of [own, second]) assert.equal(bands.toSorted((a, b) => set.band[b].right - set.band[a].right)[0], "gamma");
  assert.equal(bands.toSorted((a, b) => own.band[a].right - own.band[b].right)[0], "theta");
  has(how, `All five speeds ${share(own.all)}% ${share(second.all)}% ${bands.map((b) => `${b[0].toUpperCase()}${b.slice(1)} ${share(own.band[b])}% ${share(second.band[b])}%`).join(" ")}`);
  const g = own.all_by_group;
  has(how, `${share(g.alzheimers)}% for pieces from people with Alzheimer’s, ${share(g.frontotemporal)}% with frontotemporal dementia and ${share(g.healthy)}% for healthy people`);
  assert.ok(!home.includes(`${share(g.frontotemporal)}%`), "by group is only on /how/");
  for (const page of [read("README.md"), read("SOURCES.md")]) for (const c of [own.all, second.all, own.band.gamma, second.band.gamma, own.band.theta]) has(page, `${share(c)}%`);
  for (const page of [home, how]) {
    has(page, "Both halves come from the same visit. This shows a person can be recognized within one recording, not across days.");
    assert.doesNotMatch(page, /fingerprint/i);
  }
  for (const page of ["dist/index.html", "dist/how/index.html", "SOURCES.md"]) has(read(page), "https://doi.org/10.3389/fnhum.2013.00138");
  for (const page of ["dist/how/index.html", "SOURCES.md"]) has(read(page), "https://arxiv.org/abs/2001.09424");
});

test("is it just muscle: the chart, the table and the words match scores-v8.json", () => {
  assert.deepEqual(cuts.map((r) => r.map(share)), [["34.7", "64.3"], ["27.6", "49.3"], ["17.0", "32.6"], ["17.6", "44.0"], ["12.1", "26.5"], ["9.7", "20.6"]]);
  assert.deepEqual(cuts[0].map((c) => [c.right, c.total]), [v6counts.A_dementia.all, v6counts.A_parkinsons.all].map((c) => [c.right, c.total]), "row 1 is run 6 again");
  const bars = drawnBars("dist/index.html");
  assert.deepEqual(bars.map((b) => [b[0], b[2]]), cuts.flatMap(([a, b]) => [["own", share(a)], ["second", share(b)]]));
  for (const [, width, value] of bars) assert.ok(Math.abs(width - value / 0.8) < 0.01, `bar for ${value}%`);
  const labels = [...read("dist/index.html").matchAll(/<svg class="name-bar"[^>]*aria-label="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(labels).size, 12, "each bar has its own name for screen readers");
  // Each name has to sit beside its own number: on the chart, for screen readers and in the three tables.
  const names = [["Everything", "all bands, all wires"], ["No gamma", "all wires"], ["No gamma or beta", "all wires"], ["No gamma", "no edge wires"], ["No gamma or beta", "no edge wires"], ["No gamma or beta", "no edge or back wires"]];
  assert.deepEqual(labels, names.flatMap(([a, b], i) => [`${a}, ${b}, dementia data: ${share(cuts[i][0])}%`, `${a}, ${b}, Parkinson’s data: ${share(cuts[i][1])}%`]));
  names.forEach(([a, b], i) => has(home, `${a} ${b} ${share(cuts[i][0])}% ${share(cuts[i][1])}%`));
  const rows = ["Everything (test 6)", "No gamma, all wires", "No gamma or beta, all wires", "No gamma, no edge wires", "No gamma or beta, no edge wires", "No gamma or beta, no edge wires, no back wires"];
  rows.forEach((name, i) => {
    has(how, `${name} ${cuts[i].map((c) => `${share(c)}% ${c.right} of ${c.total}`).join(" ")}`);
    for (const f of ["README.md", "SOURCES.md"]) has(read(f), `| ${name} | ${cuts[i].map((c) => `${share(c)}% (${c.right} of ${c.total})`).join(" | ")} |`);
  });
  // The edge wires on the page are the ones score8.py takes out.
  const edge = new Set(read("open-data/score8.py").match(/EDGE\s*=\s*[{\[(]([^}\])]*)/)[1].match(/\w+/g));
  const listed = how.match(/Edge wires, taken out: (.*?)\. The second dataset calls the last four (.*?)\./);
  assert.deepEqual(new Set(`${listed[1]} ${listed[2]}`.match(/\b[A-Z][a-z]?\d\b/g)), edge);
  const last = cuts.at(-1).map((c) => `${share(c)}%`);
  const words = `So I took out where muscle is strongest: the two fast bands, and the wires at the forehead, temples, jaw and back of the head. I worked the shares out again from only the slow bands, so no fast power was left in the numbers. What stayed was much weaker but still far above guessing: ${last[0]} of the time out of ${v8.dementia.people} people (guessing 1.1%) and ${last[1]} out of ${v8.parkinsons.people} (guessing 0.7%). That is about 8 and 31 times guessing.`;
  const times = cuts.at(-1).map((c, i) => (c.right / c.total) * [v8.dementia, v8.parkinsons][i].people);
  [8, 31].forEach((said, i) => assert.ok(Math.abs(times[i] - said) < 0.6, `about ${said}: ${times[i]}`)); // 8.5 and 30.7
  for (const page of [home, how, read("README.md").replaceAll("'", "’")]) {
    has(page, words);
    has(page, "Slow signals can still carry some muscle and eye movement, so this can’t prove what is brain. It shows the person is still recognizable after the most muscle-prone parts are gone.");
    has(page, "Both halves come from the same visit. This shows a person can be recognized within one recording, not across days.");
  }
  for (const page of [home, how]) for (const x of ["27.6%", "49.3%"]) has(page, x);
  for (const set of [v8.dementia, v8.parkinsons]) has(how, `(${set.core_wires.length}): ${set.core_wires.join(", ")}.`);
  const html = read("dist/index.html");
  for (const [id, words] of [["bands", "All five rhythm bands"], ["models", "Three kinds of model, same result"]]) {
    has(html, `<a href="/how/#${id}">${words}</a>`);
    has(read("dist/how/index.html"), `<h3 id="${id}">${words}</h3>`);
  }
  has(html, '<a href="/how/#muscle">The muscle test, with every count</a>');
  has(read("dist/how/index.html"), '<h3 id="muscle">Is it just muscle?</h3>');
});

test("run 7: the withdrawn rows and their words are nowhere, the row that stands is, and nothing is hidden", () => {
  const pages = [...["index.html", "check/index.html", "how/index.html", "privacy/index.html", "404.html"].map((f) => text(`dist/${f}`)), read("README.md"), read("SOURCES.md"), read("docs/gallery/CAPTIONS.md"), ...["pages", "gallery", "numbers"].map((f) => read(`src/${f}.mjs`))];
  const gone = ["2_no_gamma", "4a_no_gamma_no_edge", "4b_no_gamma_no_beta_no_edge"].flatMap((k) => [v7.dementia[k], v7.parkinsons[k]]);
  const numbers = gone.map(([right, total]) => share({ right, total }));
  assert.deepEqual(numbers, ["28.8", "54.1", "18.2", "47.1", "15.8", "43.7"]);
  for (const page of pages) {
    for (const x of numbers) assert.doesNotMatch(page, new RegExp(`(?<![\\d.])${x.replace(".", "\\.")}%`));
    for (const [right, total] of gone) assert.ok(!page.includes(`${right} of ${total}`), `${right} of ${total}`);
    assert.doesNotMatch(page, /not[ -]only[ -]muscle|I didn[’']t test that|14 and 65/i);
  }
  const stands = [v7.dementia, v7.parkinsons].map((s) => s["3_no_edge_wires"]).map(([right, total]) => `${share({ right, total })}% (${right} of ${total})`);
  assert.deepEqual(stands, ["23.9% (1663 of 6970)", "58.4% (1044 of 1788)"]);
  for (const page of [how, read("README.md"), read("SOURCES.md")]) has(page, stands.join(" and "));
  has(how, "Test 7 tried this first but left fast power inside the slow numbers. A review before release caught it. Its band rows are withdrawn ; test 8 replaces them.");
  for (const f of ["PLAN-7.md", "score7.py", "scores-v7.json", "RESULT-7.md"]) has(read("dist/how/index.html"), `href="/open-data/${f}"`);
});

test("the big history file is there to download but not saved on every visitor’s device", () => {
  has(read("dist/how/index.html"), 'href="/open-data/plan-history.bundle" download');
  assert.doesNotMatch(read("dist/sw.js"), /plan-history\.bundle/);
  has(read("dist/sw.js"), "/open-data/scores-v8.json");
});

test("the spread of the coin-flip rounds is beside the first 73.3% and 90.7%", () => {
  const near = v3.coin_flip.nearest_neighbor;
  const each = v4.coin_flip.map((c) => c.shuffled);
  has(home, `${one(near.shuffled_mean)}% is the average of ${v3.repeats} rounds (72.1% to 74.6%).`);
  has(home, `${one(v4.coin_flip_mean.shuffled)}% is the average of ${each.length} rounds (${one(Math.min(...each))}% to ${one(Math.max(...each))}%).`);
  has(home, "(90.4% to 91.0%)");
});

test("the verdict rule in words has the same limits as the code", () => {
  const engine = read("src/js/engine.js");
  has(engine, "fits: mixed / n >= 0.5 && !inBoth");
  has(engine, "leak: mean.shuffled >= 0.6");
  has(check, "My rule: it says “I can’t tell” if anyone has rows in both groups, or if fewer than half of the rows it used come from people the usual test had in both training and test. If not, 60% or more in the usual test on coin-flip groups means these numbers can recognize people, and under 60% means I found no strong sign.");
});

test("the counts file agrees with scores-v6.json, and the old double-rounded numbers are gone", () => {
  for (const set of ["A_dementia", "A_parkinsons"]) {
    const c = v6counts[set];
    const pairs = [[c.all, v6[set].all.right], ...Object.keys(v6[set].band).map((b) => [c.band[b], v6[set].band[b].right])];
    for (const [{ right, total }, saved] of pairs) {
      assert.equal(total, v6[set].test_pieces);
      assert.ok(Math.abs(right / total - saved) <= 0.00005 + 1e-9, `${set}: ${right} of ${total} is not ${saved}`);
    }
  }
  const groups = v6counts.A_dementia.all_by_group;
  for (const [g, { right, total }] of Object.entries(groups)) assert.ok(Math.abs(right / total - v6.A_dementia.all_by_group[g]) <= 0.00005 + 1e-9, g);
  for (const key of ["right", "total"]) assert.equal(Object.values(groups).reduce((sum, g) => sum + g[key], 0), v6counts.A_dementia.all[key]);
  const { A_dementia: own, A_parkinsons: second } = v6counts;
  const row = (name, a, b) => `| ${name} | ${share(a)}% | ${share(b)}% |`;
  has(read("SOURCES.md"), [row("All bands", own.all, second.all), ...["Delta", "Theta", "Alpha", "Beta", "Gamma"].map((b) => row(b, own.band[b.toLowerCase()], second.band[b.toLowerCase()]))].join("\n"));
  for (const page of [home, how, check, read("README.md"), read("SOURCES.md"), read("docs/gallery/CAPTIONS.md")]) assert.doesNotMatch(page, /(?<![\d.])(7\.3|30\.7)%/);
});

test("three kinds of AI on coin flips: the table matches the three score files", () => {
  const { nearest_neighbor: near, logistic } = v3.coin_flip;
  const cell = (usual, strict, rounds) => `Usual ${one(usual)}% Strict ${one(strict)}% ${rounds} rounds`;
  const mean = (m) => cell(m.shuffled_mean, m.by_person_mean, m.repeats);
  has(how, `Nearest neighbor (the one in the check) ${cell(near.shuffled_mean, near.by_person_mean, v3.repeats)} ${cell(v4.coin_flip_mean.shuffled, v4.coin_flip_mean.by_person, v4.coin_flip.length)}`);
  has(how, `Logistic regression ${cell(logistic.shuffled_mean, logistic.by_person_mean, v3.repeats)} ${mean(v6.B_parkinsons_logistic)}`);
  has(how, `Random forest ${mean(v6.B_dementia_random_forest)} ${mean(v6.B_parkinsons_random_forest)}`);
  assert.deepEqual([one(v6.B_dementia_random_forest.shuffled_mean), one(v6.B_parkinsons_random_forest.shuffled_mean)], ["81.4", "89.2"]);
  const readme = read("README.md");
  for (const [name, a, b] of [["Logistic regression", logistic, v6.B_parkinsons_logistic], ["Random forest", v6.B_dementia_random_forest, v6.B_parkinsons_random_forest]])
    has(readme, `| ${name} | ${one(a.shuffled_mean)}% / ${one(a.by_person_mean)}% (${a.repeats ?? v3.repeats} rounds) | ${one(b.shuffled_mean)}% / ${one(b.by_person_mean)}% (${b.repeats} rounds) |`);
});

test("no run 6, 7 or 8 number is typed into the page code: all are read from the score files", () => {
  const code = ["src/pages.mjs", "src/numbers.mjs", "src/gallery.mjs", "src/js/tool.js"].map(read).join("\n");
  const all = [v6counts.A_dementia, v6counts.A_parkinsons].flatMap((m) => [m.all, ...Object.values(m.band)]).map(share);
  for (const x of [...all, ...cuts.flat().map(share), ...["B_parkinsons_logistic", "B_dementia_random_forest", "B_parkinsons_random_forest"].flatMap((k) => [v6[k].shuffled_mean, v6[k].by_person_mean].map(one))])
    assert.ok(!new RegExp(`(?<![\\d.])${x.replace(".", "\\.")}(?!\\d)`).test(code), `${x} is typed in the code`);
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
  const block = `It is still happening on these exact recordings. In 2026 the people who published them reviewed 46 papers built on them. Only 12 passed all of their checks. Where papers reported an Alzheimer’s-or-healthy score, the average was 90.8% overall and 82.1% in that top group. My own AI, with people kept apart, got ${((pos_called_pos + neg_called_neg) / scores.A_vs_C.n * 100).toFixed(1)}%.`;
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
