// Words and drawings for the Devpost gallery cards. Every number comes from numbers() (data/scores.json
// and data/people.json, open-data/scores-v*.json), so a card cannot drift from the data. tests/unit/gallery.test.mjs checks them again.
import { CHANNELS, SAMPLES } from "./js/eeg.js";

const C = { scrub: "#0e3129", up: "#164338", top: "#21564a", wire: "#5f8779", deep: "#0a241e", bone: "#f3efdf", soft: "#c5d3c8", paper: "#f0f3ea", card: "#fbfcf7", down: "#dfe7da", ink: "#11261f", alz: "#c4461a", alzDeep: "#aa3a13", healthy: "#1b6c98", ftd: "#f5c542", own: "#0a7a5c", second: "#a86c00" };
const NOT = "Research demo, not a diagnosis.";

/** The 19 real lines of one 10-second clip as one SVG path. */
export function waves(channels, { x = 0, y = 0, w, h, microvolts = 78, from = 0, to = SAMPLES }) {
  const row = h / (CHANNELS - 1);
  return channels.map((c, r) => {
    const mean = c.reduce((s, v) => s + v, 0) / SAMPLES;
    let d = "";
    for (let i = from; i < to; i++) d += `${i === from ? "M" : "L"}${(x + ((i - from) / (to - from - 1)) * w).toFixed(1)} ${(y + r * row - ((c[i] - mean) / microvolts) * row).toFixed(1)}`;
    return d;
  }).join("");
}

const svg = (w, h, inside, style = "") => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="${style}">${inside}</svg>`;
const wavesSvg = (channels, { w, h, color, line = 3, style = "", pad = 60, ...rest }) => svg(w, h, `<path d="${waves(channels, { w, h: h - pad * 2, y: pad, ...rest })}" fill="none" stroke="${color}" stroke-width="${line}" stroke-linejoin="round"/>`, style);
const diamond = (x, y, r, attrs) => `<path d="M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z" ${attrs}/>`;

/** n: numbers(); him: his decoded clip; shots: data URLs of real screens. */
export function cards(n, { him = [], shots = {} } = {}) {
  const f = n.calls.ftd;
  const { own, second } = n.named;
  const strokes = (right, all, on, off) => svg(620, 130, Array.from({ length: all }, (_, i) => `<rect x="${(i * 620) / all}" y="0" width="${(620 / all) * 0.6}" height="130" rx="2" fill="${i < right ? on : off}"/>`).join(""), "display:block");
  return [
    {
      file: "01-sure-and-wrong", bg: C.alz, ink: C.bone, screen: false,
      caption: `My AI was ${n.him.sure}% sure this real ${n.him.age}-year-old man had Alzheimer’s. He had a different disease.`,
      html: `${wavesSvg(him, { w: 1800, h: 1200, color: C.alzDeep, line: 5, pad: 40, style: "position:absolute;inset:0" })}
<div class="safe middle"><p class="h2">My AI was</p><p class="huge">${n.him.sure}%</p><p class="h1">sure he had Alzheimer’s.<br>He didn’t.</p><p class="note">${NOT}</p></div>`,
    },
    {
      file: "02-coin-flips", bg: C.ftd, ink: C.ink, screen: false,
      caption: `${n.coins.second.whole}%: what the usual test gave an AI for two groups I made up with coin flips. Keeping people apart gave ${n.coins.second.strict}%.`,
      html: `<div class="safe middle"><p class="huge">${n.coins.second.whole}%</p><h1 class="h2">what the usual test gave an AI for two groups I made up with coin flips</h1>
<p class="note">${n.coins.second.people} people, Parkinson’s data (eyes open). It was ${n.coins.own.whole}% on the dementia data (eyes closed). An honest test gives about 50%.</p></div>`,
    },
    {
      file: "03-check-your-own-numbers", bg: C.down, ink: C.ink, screen: true,
      caption: "Check your own numbers: it runs a simple model of its own on your table, two ways. Your file stays on your device.",
      html: `<div class="safe split"><div class="words"><h1 class="h1">Can your numbers recognize people?</h1><p class="body">Then a shuffled test score on them can’t be trusted. Check in your browser.</p><p class="body">This is the real answer for my own data.</p></div><img class="panel" src="${shots.tool}"></div>`,
    },
    {
      file: "04-the-other-disease", bg: C.scrub, ink: C.bone, screen: false,
      caption: `${n.groups.ftd} people had a disease my AI was never taught. It flagged ${f.alzheimers} of them as Alzheimer’s.`,
      html: `<div class="safe middle"><p class="big">${f.alzheimers} <small>of ${n.groups.ftd}</small></p><h1 class="h2">people with frontotemporal dementia were flagged as Alzheimer’s</h1>
${svg(1350, 330, Array.from({ length: n.groups.ftd }, (_, i) => {
  const x = 52 + (i % 12) * 113, y = 90 + Math.floor(i / 12) * 140;
  return i < f.alzheimers ? diamond(x, y, 50, `fill="${C.ftd}"`) : i < f.alzheimers + f.cant_tell ? diamond(x, y, 50, `fill="${C.wire}"`) : diamond(x, y, 45, `fill="none" stroke="${C.ftd}" stroke-width="7"`);
}).join(""), "display:block;margin-top:30px")}
<div class="key"><span>${svg(44, 44, diamond(22, 22, 21, `fill="${C.ftd}"`))}${f.alzheimers} flagged</span><span>${svg(44, 44, diamond(22, 22, 21, `fill="${C.wire}"`))}${f.cant_tell} can’t tell</span><span>${svg(44, 44, diamond(22, 22, 17, `fill="none" stroke="${C.ftd}" stroke-width="5"`))}${f.healthy} called healthy</span></div>
<p class="note">My AI was never taught this disease. ${NOT}</p></div>`,
    },
    {
      file: "05-one-tap", bg: C.healthy, ink: "#fff", screen: true,
      caption: "The first screen on a phone, before and after one tap. The lines are his real brain waves.",
      html: `<div class="safe top"><h1 class="h1 center">One tap shows what he really had</h1></div>
<div class="phones"><div><p>Before</p><img src="${shots.before}"></div><div><p>After</p><img src="${shots.after}"></div></div>`,
    },
    {
      file: "06-all-88-people", bg: C.down, ink: C.ink, screen: true,
      caption: `All ${n.people} people, and where my AI put each one. The recordings are public, anonymous and free to use (CC0).`,
      html: `<div class="safe split"><div class="words"><h1 class="h1">${n.people} real people. Where my AI put each one.</h1>
<p class="body">Public, anonymous recordings, free for anyone to use (CC0).</p>
<p class="body">Data: Miltiadous and others, 2023, OpenNeuro ds004504.</p></div><img class="chart" src="${shots.chart}"></div>`,
    },
    {
      file: "07-the-wrong-test", bg: C.alz, ink: C.bone, screen: false,
      caption: `Testing on people the AI has already seen makes it look ${n.leak.gap} points better than it is.`,
      html: `<div class="safe middle"><h1 class="h1">Test an AI the wrong way and it looks ${n.leak.gap} points better</h1>
${[[n.leak.mixed, C.ftd, "Wrong way: same person in training and test"], [n.leak.apart, C.bone, "Honest way: people kept apart"]].map(([v, color, words]) => `<div class="bar"><p class="number">${v}%</p>${svg(1350, 90, `<rect width="1350" height="90" rx="8" fill="${C.alzDeep}"/><rect width="${13.5 * v}" height="90" rx="8" fill="${color}"/>`, "display:block")}<p class="body">${words}</p></div>`).join("")}
<p class="note">${n.leak.windows} pieces of recording, 4 seconds each.</p></div>`,
    },
    {
      file: "08-one-number", bg: C.paper, ink: C.ink, screen: false,
      caption: `My AI uses 95 numbers and got ${n.main.right} of ${n.main.n}. One number, how slow the waves are, got ${n.one.right}.`,
      html: `<div class="safe middle"><h1 class="h1">95 numbers did not clearly beat one</h1>
<div class="two"><div><p class="big">${n.main.right} <small>of ${n.main.n}</small></p>${strokes(n.main.right, n.main.n, C.top, "#c9d5c4")}<p class="body">My AI, with 95 numbers per person</p></div>
<div><p class="big">${n.one.right} <small>of ${n.one.n}</small></p>${strokes(n.one.right, n.one.n, C.top, "#c9d5c4")}<p class="body">One number: how slow the waves are</p></div></div>
<p class="note">Alzheimer’s or healthy? Always saying “Alzheimer’s” gets ${n.main.always} of ${n.main.n}.</p></div>`,
    },
    {
      file: "09-cant-tell", bg: C.top, ink: C.bone, screen: false,
      caption: `When it is not sure, my AI says “can’t tell”. For the ${n.sure.n} people it did answer, it got ${n.sure.right} right.`,
      html: `<div class="safe middle"><p class="big">${n.sure.right} <small>of ${n.sure.n}</small></p><h1 class="h2">right, when it is allowed to say “can’t tell”</h1>
${svg(1350, 440, Array.from({ length: n.sure.n + n.sure.silent }, (_, i) => {
  const x = 48 + (i % 13) * 104.5, y = 44 + Math.floor(i / 13) * 88;
  if (i < n.sure.right) return `<circle cx="${x}" cy="${y}" r="36" fill="${C.bone}"/>`;
  if (i < n.sure.n) return `<circle cx="${x}" cy="${y}" r="36" fill="#ff9466"/>`;
  return `<circle cx="${x}" cy="${y}" r="32" fill="none" stroke="${C.bone}" stroke-width="6"/>`;
}).join(""), "display:block;margin-top:34px")}
<div class="key"><span>${svg(44, 44, `<circle cx="22" cy="22" r="20" fill="${C.bone}"/>`)}${n.sure.right} right</span><span>${svg(44, 44, `<circle cx="22" cy="22" r="20" fill="#ff9466"/>`)}${n.sure.n - n.sure.right} wrong</span><span>${svg(44, 44, `<circle cx="22" cy="22" r="18" fill="none" stroke="${C.bone}" stroke-width="5"/>`)}${n.sure.silent} can’t tell</span></div>
<p class="note">Alzheimer’s or healthy, ${n.main.n} people. ${NOT}</p></div>`,
    },
    {
      file: "10-how-it-works", bg: C.scrub, ink: C.bone, screen: false,
      caption: `How it works: 19 wires times 5 wave speeds is 95 numbers per person. Then I test each person with a model that never saw them.`,
      html: `<div class="safe middle"><h1 class="h1">How my AI reads brain waves</h1>
<div class="flow"><div>${wavesSvg(him, { w: 400, h: 330, color: C.bone, line: 2.4, pad: 24, to: 260 })}<p class="number">19 wires</p><p class="body">on the scalp</p></div>
<div>${svg(400, 330, [1.5, 3, 5, 9, 17].map((k, r) => `<path d="${Array.from({ length: 201 }, (_, i) => `${i ? "L" : "M"}${i * 2} ${(38 + r * 63 - Math.sin((i / 200) * Math.PI * 2 * k) * 21).toFixed(1)}`).join("")}" fill="none" stroke="${C.ftd}" stroke-width="5" stroke-linejoin="round"/>`).join(""))}<p class="number">5 speeds</p><p class="body">from slow to fast</p></div>
<div>${svg(400, 330, Array.from({ length: 95 }, (_, i) => `<rect x="${(i % 19) * 21}" y="${10 + Math.floor(i / 19) * 63}" width="15" height="48" rx="2" fill="${C.bone}" opacity="${[0.95, 0.75, 0.6, 0.45, 0.3][Math.floor(i / 19)]}"/>`).join(""))}<p class="number">95 numbers</p><p class="body">for each person</p></div></div>
<p class="h2 last">Then I leave one person out, train on the rest, and test on the one it never saw.</p></div>`,
    },
    {
      file: "11-front-against-back", bg: C.scrub, ink: C.bone, screen: false,
      caption: `I looked at where the slow waves are, front against back. It caught ${n.place.caught} people. It failed, and I’m showing it.`,
      html: `<div class="safe middle"><p class="big">${n.place.caught.replace(/ (of \d+)/, " <small>$1</small>")}</p><h1 class="h2">people with frontotemporal dementia caught by looking at the front and back of the head</h1>
<p class="body gap">The second thing I tried also failed, and I’m showing it.</p>
<p class="note">Overall it got ${n.place.right} of ${n.place.n}. Always saying “Alzheimer’s” gets ${n.versus.right}. ${NOT}</p></div>`,
    },
    {
      file: "12-what-it-cant-do", bg: C.ftd, ink: C.ink, screen: false,
      caption: `What it can’t do: it can’t diagnose anyone. I tested it on ${n.people} people from one hospital, and no doctor has reviewed it.`,
      html: `<div class="safe middle"><h1 class="h0">What it can’t do</h1>
<ul class="limits"><li>It can’t diagnose anyone.</li><li>I only tested it on ${n.people} people.</li><li>They all came from one hospital.</li><li>No doctor has reviewed it.</li><li>It can’t tell the two diseases apart.</li></ul>
<p class="note">${NOT} If you are worried about someone’s memory, talk to a doctor.</p></div>`,
    },
    {
      file: "13-who-is-this", bg: C.down, ink: C.ink, screen: false,
      caption: `From one 4-second piece, it named the right person ${own.all}% and ${second.all}% of the time. Guessing gets ${own.guess}% and ${second.guess}%.`,
      html: `<div class="safe middle"><h1 class="h2">From one 4-second piece, AI named the right person</h1>
<div class="two named">${[[own, C.own, "Dementia data"], [second, C.second, "Parkinson’s data"]].map(([set, color, words]) => `<div><p class="big">${set.all}%</p><p class="body"><i style="background:${color}"></i>${words}, ${set.people} people. Guessing gets ${set.guess}%.</p></div>`).join("")}</div>
<p class="number">Using one speed of brain waves at a time</p>
<div class="bands">${["delta", "theta", "alpha", "beta", "gamma"].map((b) => `<p>${b[0].toUpperCase()}${b.slice(1)}</p><div>${[[own, C.own], [second, C.second]].map(([set, color]) => svg(1130, 38, `<rect width="${set.band[b] * 14}" height="34" rx="4" fill="${color}"/><text x="${set.band[b] * 14 + 14}" y="30" fill="${C.ink}" font-size="36" font-weight="700">${set.band[b]}%</text>`, "display:block")).join("")}</div>`).join("")}</div>
<p class="note">Same visit, not across days. Gamma may be partly muscle.</p></div>`,
    },
    {
      file: "14-three-models", bg: C.scrub, ink: C.bone, screen: false,
      caption: "Three kinds of AI scored well on groups I made up with coin flips. With people kept apart, all three fell back to about 50%.",
      html: `<div class="safe middle"><h1 class="h2">Three kinds of AI, all fooled by coin flips</h1>
<table class="kinds"><thead><tr><td></td><th>Dementia data</th><th>Parkinson’s data</th></tr></thead>
<tbody>${n.models.map(([name, , ...sets]) => `<tr><th>${name}</th>${sets.map((s) => `<td><b>${s.usual}%</b><span>Kept apart: ${s.strict}%</span></td>`).join("")}</tr>`).join("")}</tbody></table>
<p class="note">Big number: the usual test. Small: people kept apart. Guessing gets about 50%. Averages of 5 or 20 rounds.</p></div>`,
    },
    {
      file: "15-muscle-test", bg: C.paper, ink: C.ink, screen: false,
      caption: `With the fast bands, edge wires and back wires removed, it named the right person ${n.muscle.own.last.share}% and ${n.muscle.second.last.share}% of the time. Guessing: ${own.guess}% and ${second.guess}%.`,
      html: `<div class="safe middle"><h1 class="h2">Is it just muscle? I took out where muscle is strongest. It still beat guessing.</h1>
<p class="body cut-label">Fast bands, edge wires and back wires removed:</p>
<div class="two named">${[[own, n.muscle.own, C.own, "Dementia data"], [second, n.muscle.second, C.second, "Parkinson’s data"]].map(([set, cut, color, words]) => `<div><p class="big">${cut.last.share}%</p><p class="body"><i style="background:${color}"></i>${words}, ${set.people} people. Guessing gets ${set.guess}%.</p></div>`).join("")}</div>
<p class="number">How often it named the right person</p>
<div class="bands cuts">${[[0, "Nothing removed"], [2, "Fast bands removed"], [5, "Edge and back wires too"]].map(([i, name]) => `<p>${name}</p><div>${[[n.muscle.own, C.own], [n.muscle.second, C.second]].map(([cut, color]) => svg(800, 38, `<rect width="${cut.rows[i].share * 10}" height="34" rx="4" fill="${color}"/><text x="${cut.rows[i].share * 10 + 14}" y="30" fill="${C.ink}" font-size="36" font-weight="700">${cut.rows[i].share}%</text>`, "display:block")).join("")}</div>`).join("")}</div>
<p class="note">Same visit. Slow signals can still carry some muscle, so this can’t prove what is brain.</p></div>`,
    },
  ];
}

export function thumbnail(n, { shots = {} } = {}) {
  return `<div class="thumb"><img src="${shots.laptop}">
<div class="thumb-words"><p class="thumb-top">My AI was</p><p class="thumb-number">${n.him.sure}%</p><p class="thumb-line">sure he had Alzheimer’s. <span>He didn’t.</span></p></div>
<p class="chip"><i></i>Nineteen Wires</p></div>`;
}

export const CARD_CSS = `
* { box-sizing: border-box; margin: 0; } body { width: 1800px; height: 1200px; overflow: hidden; position: relative; font: 500 46px/1.3 "Text"; }
h1, .h0, .h1, .h2, .huge, .big, .number, .thumb-number, .thumb-line { font-family: "Display"; font-weight: 700; letter-spacing: -0.03em; text-wrap: balance; }
.safe { position: absolute; left: 225px; right: 225px; top: 80px; bottom: 80px; }
.middle { display: flex; flex-direction: column; justify-content: center; } .middle > * { flex-shrink: 0; } .center { text-align: center; }
.h0 { font-size: 168px; line-height: 0.98; } .h1 { font-size: 92px; line-height: 1.06; } .h2 { font-size: 68px; line-height: 1.12; }
.huge { font-size: 520px; line-height: 0.9; letter-spacing: -0.055em; margin: 6px 0 36px -16px; }
.big { font-size: 270px; line-height: 0.95; letter-spacing: -0.02em; margin-left: -8px; white-space: nowrap; } .big small { font-size: 0.42em; font-weight: 600; letter-spacing: -0.02em; }
.number { font-size: 76px; line-height: 1.1; } .body { font-size: 48px; line-height: 1.28; } .note { font-size: 42px; margin-top: 40px; }
.gap { margin-top: 40px; font-weight: 700; }
.key { display: flex; gap: 60px; font-size: 50px; font-weight: 600; margin-top: 10px; } .key span { display: flex; align-items: center; gap: 16px; }
.phones { position: absolute; left: 0; right: 0; top: 222px; display: flex; justify-content: center; gap: 90px; font-weight: 700; font-size: 50px; text-align: center; }
.phones img { display: block; width: 580px; margin-top: 12px; border-radius: 40px; box-shadow: 0 30px 70px rgb(60 40 0 / 0.4); }
.split { display: grid; grid-template-columns: 1fr auto; gap: 70px; align-items: center; } .split .body { margin-top: 34px; }
.split img { display: block; border-radius: 26px; box-shadow: 0 30px 80px rgb(10 36 30 / 0.35); } .chart { height: 1040px; } .panel { height: 1040px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 110px; margin: 50px 0 0; } .two svg { margin: 24px 0 26px; }
.bar { margin-top: 44px; } .bar .number { font-size: 120px; line-height: 1; margin-bottom: 14px; } .bar .body { margin-top: 14px; }
.flow { display: grid; grid-template-columns: repeat(3, 400px); justify-content: space-between; margin: 60px 0 56px; } .flow .number { margin-top: 24px; }
.named { margin: 18px 0 22px; } .named .big { font-size: 180px; } .named .body { font-size: 42px; margin-top: 14px; } .named i { display: inline-block; width: 34px; height: 34px; border-radius: 6px; margin-right: 16px; vertical-align: -4px; }
.named + .number { font-size: 52px; margin-bottom: 18px; } .bands { display: grid; grid-template-columns: 190px 1fr; row-gap: 8px; align-items: center; font-weight: 700; font-size: 44px; } .bands ~ .note { margin-top: 26px; } .cut-label { margin-top: 26px; font-weight: 700; } .cuts { row-gap: 14px; grid-template-columns: 530px 1fr; font-size: 38px; line-height: 1.1; }
.kinds { border-collapse: collapse; margin-top: 24px; width: 100%; text-align: left; } .kinds th { font: 700 50px/1.15 "Display"; letter-spacing: -0.02em; padding: 18px 30px 18px 0; vertical-align: middle; } .kinds thead th { font-size: 42px; color: ${C.soft}; }
.kinds td { padding: 12px 24px 14px 0; } .kinds b { display: block; font: 700 104px/1 "Display"; letter-spacing: -0.04em; color: ${C.ftd}; } .kinds span { font-size: 38px; line-height: 1.3; display: block; margin-top: 8px; }
.limits { list-style: none; padding: 0; margin-top: 44px; font-size: 68px; line-height: 1.4; font-weight: 700; letter-spacing: -0.015em; }
.thumb { position: absolute; inset: 0; width: 1500px; height: 1000px; background: ${C.alz}; color: ${C.bone}; overflow: hidden; }
.thumb-top { font: 700 64px/1 "Display"; letter-spacing: -0.03em; margin-bottom: 22px; }
.thumb img { position: absolute; width: 1180px; left: 700px; top: 420px; transform: rotate(-4deg); border-radius: 30px; box-shadow: 0 40px 100px rgb(0 0 0 / 0.55); }
.thumb-words { position: absolute; left: 90px; top: 70px; } .thumb-number { font-size: 330px; line-height: 0.9; letter-spacing: -0.05em; margin-left: -10px; }
.thumb-line { font-size: 84px; line-height: 1.05; margin-top: 34px; width: 600px; } .thumb-line span { color: #ffd98a; }
.chip { position: absolute; left: 90px; bottom: 80px; display: flex; align-items: center; gap: 18px; background: ${C.bone}; color: ${C.ink}; font-weight: 700; font-size: 44px; padding: 16px 34px 16px 28px; border-radius: 60px; }
.chip i { width: 24px; height: 24px; border-radius: 50%; background: #e0a100; box-shadow: 0 0 0 8px rgb(224 161 0 / 0.28); }
`;
