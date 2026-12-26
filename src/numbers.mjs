// Every number on the site is worked out here from data/scores.json and data/people.json.
// The few outside numbers come from SOURCES.md, with their links.
export function numbers(scores, people) {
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
  const calls = (g) => Object.fromEntries(["alzheimers", "cant_tell", "healthy"].map((c) => [c, inGroup(g).filter((p) => p.call === c).length]));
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
  review: "https://doi.org/10.1007/s11571-026-10464-w",
};
