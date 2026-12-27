// Every number on the site is worked out here from data/scores.json, data/people.json and open-data/scores-v2, v3, v4, v6, v6-counts, v7 and v8.json.
// The few outside numbers come from SOURCES.md, with their links.
export function numbers(scores, people, { v2, v3, v4, v6, v6counts, v7, v8 }) {
  const a = scores.A_vs_C;
  const f = scores.A_vs_F;
  const right = a.confusion.pos_called_pos + a.confusion.neg_called_neg;
  const pct = (x) => Math.round(x * 100);
  const ages = people.map((p) => p.age);
  const him = people.find((p) => p.id === "sub-085");
  const inGroup = (g) => people.filter((p) => p.group === g);
  const middle = (g) => { // median of the slow-wave number
    const l = inGroup(g).map((p) => p.theta_alpha_ratio).sort((a, b) => a - b);
    return ((l[(l.length - 1) >> 1] + l[l.length >> 1]) / 2).toFixed(1);
  };
  const p1 = (x) => (x * 100 + 1e-9).toFixed(1); // 0.7415 -> "74.2"
  const pair = (usual, strict) => ({ usual: p1(usual), strict: p1(strict) });
  const range = (m, key) => [p1(m[`${key}_min`]), p1(m[`${key}_max`])];
  const { nearest_neighbor: near, logistic } = v3.coin_flip;
  const calls = (g) => Object.fromEntries(["alzheimers", "cant_tell", "healthy"].map((c) => [c, inGroup(g).filter((p) => p.call === c).length]));
  // Who is this? comes from the raw counts. The shares in scores-v6.json are already rounded, and rounding twice moved two of them.
  const share = (c) => p1(c.right / c.total);
  const shares = (counts) => Object.fromEntries(Object.entries(counts).map(([key, c]) => [key, share(c)]));
  const named = (set) => ({ people: v6[set].people, guess: p1(v6[set].chance), all: share(v6counts[set].all), band: shares(v6counts[set].band) });
  // Is it just muscle? (run 8) Every count there is [right, total]. Of run 7 only the row without edge wires still stands.
  const counted = ([right, total]) => ({ right, total, share: share({ right, total }) });
  const without = (set) => {
    const { people: all, guessing, inner_wires: inner, core_wires: core, ...runs } = v8[set];
    const rows = Object.values(runs).map(counted);
    const last = rows.at(-1);
    return { inner, core, rows, last, times: Math.round(last.right / last.total / guessing), edgeOnly: counted(v7[set]["3_no_edge_wires"]) };
  };
  const flips = (m) => ({ ...pair(m.shuffled_mean, m.by_person_mean), rounds: m.repeats });
  return {
    people: people.length,
    groups: { alzheimers: inGroup("alzheimers").length, healthy: inGroup("healthy").length, ftd: inGroup("ftd").length },
    calls: { alzheimers: calls("alzheimers"), healthy: calls("healthy"), ftd: calls("ftd") },
    him: { age: him.age, sure: (him.p_alz * 100).toFixed(1), group: him.group, sex: him.sex },
    ageMin: Math.min(...ages),
    ageMax: Math.max(...ages),
    main: { right, n: a.n, always: a.n_pos, low: pct(a.acc_ci[0]), high: pct(a.acc_ci[1]), caught: a.confusion.pos_called_pos, sick: a.n_pos, cleared: a.confusion.neg_called_neg, well: a.n - a.n_pos },
    sure: { right: a.cant_tell.right_of_answered, n: a.cant_tell.answered, silent: a.n - a.cant_tell.answered },
    one: { right: Math.round(a.ratio_acc * a.n), n: a.n },
    ftd: { flagged: scores.F_scored_by_A_vs_C.called_alz, n: scores.F_scored_by_A_vs_C.n },
    versus: { right: f.confusion.pos_called_pos + f.confusion.neg_called_neg, n: f.n, always: f.n_pos },
    middle: { alzheimers: middle("alzheimers"), healthy: middle("healthy"), ftd: middle("ftd") },
    coins: {
      own: { ...pair(near.shuffled_mean, near.by_person_mean), range: range(near, "shuffled"), rounds: v3.repeats, people: v3.people, windows: v3.windows.toLocaleString("en-US"), whole: pct(near.shuffled_mean) },
      logistic: pair(logistic.shuffled_mean, logistic.by_person_mean),
      second: { ...pair(v4.coin_flip_mean.shuffled, v4.coin_flip_mean.by_person), rounds: v4.coin_flip.length, people: v4.people, whole: pct(v4.coin_flip_mean.shuffled), range: [Math.min, Math.max].map((end) => p1(end(...v4.coin_flip.map((c) => c.shuffled)))) },
    },
    // From one 4-second piece, was the right person named? (run 6)
    named: { own: named("A_dementia"), second: named("A_parkinsons"), group: shares(v6counts.A_dementia.all_by_group) },
    muscle: { own: without("dementia"), second: without("parkinsons") },
    // Three kinds of AI on the same coin flips: [name, dementia data, Parkinson's data]
    models: [
      ["Nearest neighbor", "the one in the check", { ...pair(near.shuffled_mean, near.by_person_mean), rounds: v3.repeats }, { ...pair(v4.coin_flip_mean.shuffled, v4.coin_flip_mean.by_person), rounds: v4.coin_flip.length }],
      ["Logistic regression", "", { ...pair(logistic.shuffled_mean, logistic.by_person_mean), rounds: v3.repeats }, flips(v6.B_parkinsons_logistic)],
      ["Random forest", "", flips(v6.B_dementia_random_forest), flips(v6.B_parkinsons_random_forest)],
    ],
    near: pair(v3.real_labels_nearest_neighbor.shuffled, v3.real_labels_nearest_neighbor.by_person),
    second: { ...pair(v4.real.shuffled, v4.real.by_person), people: v4.people, rows: v4.rows.toLocaleString("en-US"), sick: 100, always: p1(100 / v4.people) }, // 100 with Parkinson's: SOURCES.md
    place: { right: v2.ten_numbers.right, n: v2.ten_numbers.n, caught: v2.ten_numbers.ftd_caught },
    accuracy: { whole: p1(right / a.n) },
    leak: { mixed: (scores.leak.shuffled_windows_acc * 100).toFixed(1), apart: (scores.leak.by_person_acc * 100).toFixed(1), windows: scores.leak.windows.toLocaleString("en-US"),
      gap: ((scores.leak.shuffled_windows_acc - scores.leak.by_person_acc) * 100).toFixed(1) },
  };
}

export const LINKS = {
  undiagnosed: "https://www.alzint.org/news-events/news/over-41-million-cases-of-dementia-go-undiagnosed-across-the-globe-world-alzheimer-report-reveals/",
  ftd: "https://theaftd.org/what-is-ftd/disease-overview",
  slowing: "https://doi.org/10.1155/2014/349249",
  leak: "https://doi.org/10.3389/fnins.2024.1373515",
  data: "https://doi.org/10.3390/data8060095",
  openneuro: "https://openneuro.org/datasets/ds004504",
  second: "https://doi.org/10.18112/openneuro.ds004584.v1.0.0",
  review: "https://doi.org/10.1007/s11571-026-10464-w",
  reviewFree: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13184051/",
  muscle: "https://doi.org/10.3389/fnhum.2013.00138",
  earlier: "https://arxiv.org/abs/2001.09424",
  others: "https://github.com/jgtux/eeg-dementia-leakage",
};
