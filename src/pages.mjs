import { LINKS } from "./numbers.mjs";

// Link previews need a full address. Set SITE_URL, or the host fills it in while building.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const SITE = process.env.SITE_URL || (host ? `https://${host}` : "");

const TITLE = "Nineteen Wires: a trust test for brain-wave AI";
const NOT = "Research demo, not a diagnosis.";
const link = (href, words) => `<a href="${href}" rel="noreferrer">${words}</a>`;

const GLYPHS = {
  alzheimers: `<svg class="glyph g-alzheimers" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8"/></svg>`,
  healthy: `<svg class="glyph g-healthy" viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="1.5"/></svg>`,
  ftd: `<svg class="glyph g-ftd" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 .8 19.2 10 10 19.2.8 10Z"/></svg>`,
};

function shell({ title, description, assets, path, body, home = false, tool = false }) {
  const at = (id) => (home ? `#${id}` : `/#${id}`);
  return `<!doctype html>
<html lang="en" data-base="${assets}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="theme-color" content="#0e3129">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:image" content="${SITE}/share.jpg">
<meta property="og:image:alt" content="${TITLE}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="preload" href="${assets}display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${assets}text.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${assets}styles.css">
${home ? `<link rel="modulepreload" href="${assets}eeg.js"><link rel="modulepreload" href="${assets}trace.js">\n` : ""}<script type="module" src="${assets}app.js"></script>${tool ? `\n<script type="module" src="${assets}tool.js"></script>` : ""}
</head>
<body${home ? "" : ' class="reading"'}>
<a class="skip" href="#main">Skip to the page</a>
<header class="bar"><div class="wrap">
<a class="brand" href="/"${path === "/" ? ' aria-current="page"' : ""}><svg viewBox="0 0 28 20" aria-hidden="true"><path d="M1 4h6l2-3 3 6 2-3h13M1 10h9l2-4 3 8 2-4h10M1 16h4l2-3 3 6 2-3h15"/></svg>Nineteen Wires</a>
<nav aria-label="Main"><a href="/check/"${path === "/check/" ? ' aria-current="page"' : ""}>Check<span class="wide"> your numbers</span></a><a href="${at("people")}">All 88 people</a><a href="${at("score")}">Scoreboard</a><a href="/how/"${path === "/how/" ? ' aria-current="page"' : ""}>How it works</a></nav>
</div></header>
<main id="main">
${body}
</main>
<footer><div class="wrap foot">
<p class="foot-lead">${NOT} It cannot tell you or anyone else if they have dementia. If you are worried about someone’s memory, talk to a doctor.</p>
<div>
<p>Built by Vedhanth Mellamputi, Irvington High School, Fremont CA.</p>
<p>I built this with Claude Code, an AI coding tool. It wrote the code and ran the tests.</p>
</div>
<div>
<p>Recordings: ${link(LINKS.data, "Miltiadous and others, 2023")}, free for anyone to use (CC0).</p>
<p><a href="/how/#files">Data, code and raw scores</a><br><a href="/privacy/">Privacy</a></p>
</div>
</div></footer>
</body>
</html>
`;
}

// A row of strokes, one per person. Filled = right, except in the "fooled" row, where orange = wrong.
function strokes(right, n, label, mark, fooled) {
  const gap = 600 / n;
  const width = Math.min(gap * 0.56, 12);
  const bars = Array.from({ length: n }, (_, i) => `<rect class="${i < right ? "on" : "off"}" x="${(i * gap + (gap - width) / 2).toFixed(2)}" width="${width.toFixed(2)}" height="44" rx="1"/>`).join("");
  const line = mark ? `<path class="mark" d="M${(mark.at * gap).toFixed(1)} -6V52"/>` : "";
  return `<figure class="strokes${fooled ? " fooled" : ""}"><svg viewBox="0 -8 600 62" preserveAspectRatio="none" role="img" aria-label="${label}">${bars}${line}</svg>${mark ? `<figcaption>${mark.words}</figcaption>` : ""}</figure>`;
}

const finding = ({ big, small, title, text, side }) => `<article class="score">
<p class="big">${big} <small>${small}</small></p>
<div class="score-words"><h3>${title}</h3><p>${text}</p></div>
${side}
</article>`;

const counted = (right, n) => ({ big: `<span data-count>${right}</span>`, small: `of ${n}` });

// A bar with its number. With an id, the number is filled in by tool.js.
const usual = "Usual test (windows shuffled):";
const strict = "Strict test (people kept apart):";
const bar = (words, kind, value) => `<div class="bar-row"><p><span>${words}</span> <b class="bar-number">${value}%</b></p><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect class="track" width="100" height="10"/><rect class="${kind}" width="${value}" height="10"/></svg></div>`;
const liveBar = (id, words, kind) => `<div class="bar-row"><p><span>${words}</span> <b class="bar-number" id="${id}">–</b></p><div class="live-track" aria-hidden="true"><i class="${kind}" id="${id}-bar"></i></div></div>`;

const coinFlips = (sampleBytes) => `<section class="coins" id="coins" aria-labelledby="coins-title" data-bytes="${sampleBytes}">
<div class="wrap">
<div class="grid heading">
<h2 id="coins-title">I made up two groups with coin flips. The usual test still “found” them.</h2>
<div class="intro"><p>${PIECES}</p><p>Here are 65 of the real people, 30 pieces (windows) each. Give every person a coin flip. The groups mean nothing, so an honest test should score about 50%, the same as guessing.</p></div>
</div>
<div class="grid coin-play">
<div class="coin-side">
<div class="coin-field" aria-hidden="true">${`<i class="coin"></i>`.repeat(65)}</div>
<button class="main-button" id="flip" type="button">Flip the coins</button>
<noscript><p>The coins need JavaScript turned on. The results of my own rounds are just below.</p></noscript>
</div>
<div class="coin-bars">
${liveBar("flip-usual", usual, "wrongway")}
${liveBar("flip-strict", strict, "rightway")}
<progress id="flip-progress" max="1" value="0" aria-label="Running both tests" hidden></progress>
<p class="flip-says" id="flip-says" aria-live="polite">Every press runs both tests again, right here in your browser, with new coins.</p>
</div>
</div>
</div>
</section>`;

const checker = (n, bytes, alone) => {
  const [h, h3] = alone ? ["h1", "h2"] : ["h2", "h3"];
  const h4 = alone ? "h3" : "h4";
  const sampleButton = (name, words, full) => `<button class="sample" type="button" data-sample="${name}" data-bytes="${bytes[name]}" data-name="${full}">${words}</button>`;
  return `<section class="check" id="check" aria-labelledby="check-title"${alone ? ' data-alone="yes"' : ""}>
<div class="wrap">
<div class="grid heading">
<${h} id="check-title">Check your own numbers</${h}>
<div class="intro"><p>${PIECES}</p><p>${OWN_MODEL}</p></div>
</div>
<div class="grid tool">
<div class="tool-in">
<label class="drop" id="drop"><input type="file" id="file" accept=".csv,text/csv" disabled><b id="file-words">Getting the checker ready…</b><span class="mouse-only">or drop it here</span></label>
<noscript><p>The checker needs JavaScript turned on.</p></noscript>
<p class="promise">Your file stays on this device. The check runs inside your browser, and nothing is sent anywhere.</p>
${alone ? `<p class="quiet">On the recordings this site uses, ${link(LINKS.review, "a 2026 review")} found only 12 of 46 papers passed all of its checks.</p>
` : ""}<${h3} class="small-title">No file? Use one of mine</${h3}>
<div class="samples">
${sampleButton("sample-windows", "Try it on my real brain-wave windows", "My real brain-wave windows")}
${sampleButton("sample-second-dataset", "Try it on a second public dataset (Parkinson’s, 149 people)", "Second public dataset (Parkinson’s, 149 people)")}
<p class="quiet">Second dataset, recorded with eyes open (my own data is eyes closed): “Rest eyes open” by Singh, Cole, Espinoza, Cavanagh and Narayanan, ${link(LINKS.second, "OpenNeuro ds004584, doi:10.18112/openneuro.ds004584.v1.0.0")}, free to use (CC0). It is the slowest one.</p>
${sampleButton("sample-no-leak", "Try a made-up file with no leak", "Made-up file with no leak")}
</div>
<details class="shape"><summary>What should my file look like?</summary>
<div class="table-box" tabindex="0" role="region" aria-label="What goes in each part of the file"><table><tbody><tr><th scope="row">Each row</th><td>one piece of a recording</td></tr><tr><th scope="row">Column 1</th><td>which person</td></tr><tr><th scope="row">Column 2</th><td>the group (two groups)</td></tr><tr><th scope="row">The rest</th><td>your numbers</td></tr></tbody></table></div>
<p>It is a CSV file with column names on top, like this:</p>
<div class="table-box" tabindex="0" role="region" aria-label="Example table"><table><thead><tr><th scope="col">person</th><th scope="col">label</th><th scope="col">slow</th><th scope="col">fast</th></tr></thead>
<tbody><tr><td>p01</td><td>sick</td><td>0.42</td><td>0.11</td></tr><tr><td>p01</td><td>sick</td><td>0.39</td><td>0.14</td></tr><tr><td>p02</td><td>healthy</td><td>0.20</td><td>0.31</td></tr></tbody></table></div>
<p>It needs at least 20 people and several rows for each. I use up to 6,000 rows and 400 number columns. If your file has more rows, I keep every second or third row (and so on) and tell you. A very big file can take a minute or two.</p>
<p>Don’t put names in it. A code for each person is enough.</p>
<p><a href="/data/sample-windows.csv" download>Download the sample</a></p>
</details>
</div>
<div class="tool-out" id="tool-out">
<p id="tool-empty" tabindex="-1">The answer shows up here, usually in a few seconds.</p>
<div id="tool-running" hidden>
<${h3} id="running-name"></${h3}>
<p id="running-words"></p>
<progress id="running-bar" max="1" value="0" aria-label="How far the check is"></progress>
<button class="small-button" id="cancel" type="button">Cancel</button>
</div>
<div id="tool-problem" tabindex="-1" hidden>
<${h3}>I can’t check this one yet</${h3}>
<p id="problem-words"></p>
</div>
<div id="tool-result" hidden>
<p class="result-name" id="result-name"></p>
<${h3} id="verdict" tabindex="-1"></${h3}>
<div id="result-notes"></div>
${alone ? `<p class="quiet" id="rule">${RULE}</p>\n` : ""}<div class="pair">
<${h4}>Coin-flip groups, where there is nothing real to find</${h4}>
${liveBar("coin-usual", usual, "wrongway")}
${liveBar("coin-strict", strict, "rightway")}
<p class="quiet">Average of 5 rounds of coin flips. About 50% is what guessing gets.</p>
</div>
<div class="pair">
<${h4}>Your real groups</${h4}>
${liveBar("real-usual", usual, "wrongway")}
${liveBar("real-strict", strict, "rightway")}
<p class="quiet"><span id="gap"></span> <span id="guess"></span></p>
</div>
<div class="pair">
<${h4}>Can these numbers name the person?</${h4}>
<p id="who-says"></p>
<p class="quiet" id="who-means">High here means your numbers carry who the person is. That is what a shuffled test can score on.</p>
</div>
<div class="next"><${h4}>What do I do now?</${h4}><p>Test with people kept apart and report that number.</p></div>
<p class="quiet" id="result-size"></p>
<p class="quiet">“No problem found” can still be wrong. This uses one simple model, so a stronger model might recognize people from numbers this one can’t. It only looks for this one mistake.</p>
</div>
</div>
</div>
</div>
</section>`;
};

// The rule in engine.js (`fits` and `leak`) and tool.js, in words.
const RULE = "My rule: it says “I can’t tell” if anyone has rows in both groups, or if fewer than half of the rows it used come from people the usual test had in both training and test. If not, 60% or more in the usual test on coin-flip groups means these numbers can recognize people, and under 60% means I found no strong sign.";
const PIECES = "Each recording is cut into short pieces. Shuffling the pieces puts the same person on both sides of the test, so an AI can score well just by recognizing the person.";
const OWN_MODEL = "It doesn’t run your model. It runs a simple model of its own on your numbers, two ways. If made-up coin-flip groups score high the usual way, a shuffled score on these numbers can’t be trusted, whatever model made it.";

const lane = (group, name, n, says) => `<section class="lane" data-group="${group}" aria-label="${name}">
<h3>${GLYPHS[group]}<span>${name}</span></h3><p>${says}</p>
<div class="dots" role="group" aria-label="${n} people. Use the arrow keys to move."></div>
</section>`;

const BANDS = [["delta", "Delta", "0.5 to 4"], ["theta", "Theta", "4 to 8"], ["alpha", "Alpha", "8 to 13"], ["beta", "Beta", "13 to 25"], ["gamma", "Gamma", "25 to 45"]];

// One bar on a 0% to 80% scale, its number beside it, and a thin line where guessing is. Positions are
// attributes in percent, so the bar stretches with the page and the words do not.
const nameBar = (kind, value, guess, says) => {
  const at = (v) => `${(v * 1.25).toFixed(3)}%`;
  return `<svg class="name-bar" role="img" aria-label="${says}: ${value}%"><rect class="${kind}" y="4" width="${at(value)}" height="20" rx="2"/><rect class="guessing" x="${at(guess)}" width="2" height="28"/><text x="${at(value)}" y="20" dx="8">${value}%</text></svg>`;
};

// Two bars for each row of a chart: my dementia data and the second dataset.
const chartKey = `<p class="band-key"><span><i class="key own"></i>Dementia data</span><span><i class="key second"></i>Parkinson’s data</span><span><i class="key guess"></i>Guessing</span></p>`;
const pairRow = ({ own, second }, name, detail, a, b, says = name) => `<div class="band"><p><b>${name}</b>${detail ? ` <span>${detail}</span>` : ""}</p><div>${nameBar("own", a, own.guess, `${says}, dementia data`)}${nameBar("second", b, second.guess, `${says}, Parkinson’s data`)}</div></div>`;

// Which rhythm gives a person away? (run 6, on /how/)
const bandChart = ({ named: set }) => `<div class="figure">
${chartKey}
${BANDS.map(([id, name, speed]) => pairRow(set, `${name} only`, `${speed} waves a second`, set.own.band[id], set.second.band[id])).join("\n")}
</div>`;

// Is it just muscle? (run 8) In the order of scores-v8.json: [bands, wires].
const WITHOUT = [
  ["Everything", "all bands, all wires"],
  ["No gamma", "all wires"],
  ["No gamma or beta", "all wires"],
  ["No gamma", "no edge wires"],
  ["No gamma or beta", "no edge wires"],
  ["No gamma or beta", "no edge or back wires"],
];
const muscleChart = ({ named: set, muscle }) => `${chartKey}
${WITHOUT.map(([name, detail], i) => pairRow(set, name, detail, muscle.own.rows[i].share, muscle.second.rows[i].share, `${name}, ${detail}`)).join("\n")}`;
const muscleWords = ({ named: { own, second }, muscle }) => `On the scalp, fast activity also picks up ${link(LINKS.muscle, "muscle tension")} in the head, jaw and neck. So I took out where muscle is strongest: the two fast bands, and the wires at the forehead, temples, jaw and back of the head. I worked the shares out again from only the slow bands, so no fast power was left in the numbers. What stayed was much weaker but still far above guessing: ${muscle.own.last.share}% of the time out of ${own.people} people (guessing ${own.guess}%) and ${muscle.second.last.share}% out of ${second.people} (guessing ${second.guess}%). That is about ${muscle.own.times} and ${muscle.second.times} times guessing.`;
const MUSCLE_LIMIT = "Slow signals can still carry some muscle and eye movement, so this can’t prove what is brain. It shows the person is still recognizable after the most muscle-prone parts are gone.";
const SAME_VISIT = "Both halves come from the same visit. This shows a person can be recognized within one recording, not across days.";

const modelsTable = ({ models }) => `<table class="models-table">
<thead><tr><th scope="col">Model</th><th scope="col">Dementia</th><th scope="col">Parkinson’s</th></tr></thead>
<tbody>${models.map(([name, note, ...sets]) => `<tr><th scope="row">${name}${note ? ` <span>(${note})</span>` : ""}</th>${sets.map((s) => `<td><p>Usual <b>${s.usual}%</b></p><p>Strict <b>${s.strict}%</b></p><span>${s.rounds} rounds</span></td>`).join("")}</tr>`).join("\n")}</tbody>
</table>`;

const named = (n) => {
  const { own, second } = n.named;
  return `<section class="named" id="named" aria-labelledby="named-title">
<div class="wrap">
<div class="grid heading">
<h2 id="named-title">Why it is fooled: it can tell who you are</h2>
<p>From one 4-second piece of a recording, the same simple model named the right person ${own.all}% of the time out of ${own.people} people. Guessing gets ${own.guess}%. On the second dataset it was ${second.all}% out of ${second.people}.</p>
</div>
<div class="grid named-big">
<p><b class="big">${own.all}%</b><span><i class="key own"></i>Dementia data, ${own.people} people. Guessing gets ${own.guess}%.</span></p>
<p><b class="big">${second.all}%</b><span><i class="key second"></i>Parkinson’s data, ${second.people} people. Guessing gets ${second.guess}%.</span></p>
</div>
<div class="grid bands">
<div class="band-chart">
<h3>Is it just muscle?</h3>
<p>How often it named the right person with parts of the signal taken out. Gamma and beta are the two fast bands. Edge wires are the ones at the forehead, temples and jaw.</p>
${muscleChart(n)}
</div>
<div class="band-words">
<p>${muscleWords(n)}</p>
<p>${MUSCLE_LIMIT}</p>
<p>${SAME_VISIT}</p>
<p>Of the five rhythm bands, the fastest one, gamma, gave people away the most in both datasets.</p>
<p class="more"><a href="/how/#muscle">The muscle test, with every count</a><a href="/how/#bands">All five rhythm bands</a><a href="/how/#models">Three kinds of model, same result</a></p>
</div>
</div>
</div>
</section>`;
};

export function home(n, assets, bytes) {
  const him = `${n.him.age}-year-old man`;
  const body = `
<section class="first" id="first">
<div class="wrap grid first-words">
<p class="first-link">A score that isn’t real ends up as a wrong answer about a person.</p>
<h1>
<span data-before>My AI is ${n.him.sure}% sure this man has Alzheimer’s.</span>
<span data-after hidden id="answer" tabindex="-1">Frontotemporal dementia. <b>A different disease.</b></span>
</h1>
<div class="first-side" aria-live="polite">
<div data-before>
<p>He is a real ${him}. Below are 10 seconds of his brain waves, from a routine brain-wave test (EEG) with 19 wires on his scalp.</p>
<noscript><p>His real diagnosis is frontotemporal dementia, a different disease. My AI was wrong. This page needs JavaScript turned on to draw his brain waves.</p></noscript>
<button class="main-button" id="reveal" type="button">See his real diagnosis</button>
</div>
<div data-after hidden>
<p>My AI leans on how slow brain waves are. In these recordings, the people with his disease had slower waves too. So it was fooled.</p>
<p>It takes ${link(LINKS.ftd, "3.6 years on average")} to get this diagnosis right. It is often mistaken for Alzheimer’s.</p>
<a class="main-button" href="#coins">See how a score can fool you</a>
</div>
<p class="quiet">${NOT}</p>
</div>
</div>
<div class="trace-field">
<canvas id="hero-trace" role="img" aria-label="Ten seconds of this man’s brain waves: 19 wavy lines, one for each wire on his scalp."></canvas>
<p class="trace-error late" id="hero-wait">Loading his brain waves. If nothing shows up, reload the page.</p>
<p class="trace-error" id="hero-error" hidden>His recording did not load. Check your connection and reload the page.</p>
<button class="small-button" id="hero-play" type="button">Pause</button>
</div>
</section>

${coinFlips(bytes["sample-windows"])}

<section class="leak" id="leak" aria-labelledby="leak-title">
<div class="wrap">
<div class="grid heading">
<h2 id="leak-title">It is not just these coins</h2>
<p>The AI recognizes whose brain waves a piece came from. If the same person is in the training and the test, it already knows the answer for them. Even if the answer was a coin.</p>
</div>
<div class="grid sets">
<div class="set"><h3>Dementia data, ${n.coins.own.people} people, eyes closed</h3><p class="quiet">Average of ${n.coins.own.rounds} rounds of coin flips</p>
${bar(usual, "wrongway", n.coins.own.usual)}
${bar(strict, "rightway", n.coins.own.strict)}
<p class="quiet">${n.coins.own.usual}% is the average of ${n.coins.own.rounds} rounds (${n.coins.own.range[0]}% to ${n.coins.own.range[1]}%). These are for the simplest AI (nearest neighbor). Another kind (logistic regression) got ${n.coins.logistic.usual}% and ${n.coins.logistic.strict}%.</p></div>
<div class="set"><h3>Parkinson’s data, ${n.coins.second.people} people, eyes open</h3><p class="quiet">Average of ${n.coins.second.rounds} rounds of coin flips</p>
${bar(usual, "wrongway", n.coins.second.usual)}
${bar(strict, "rightway", n.coins.second.strict)}
<p class="quiet">${n.coins.second.usual}% is the average of ${n.coins.second.rounds} rounds (${n.coins.second.range[0]}% to ${n.coins.second.range[1]}%). I did the same kind of check on a second dataset from different labs. The effect was bigger. The two runs are not exactly alike: this one used ${n.second.rows} pieces and recordings with no cleaning. ${link(LINKS.second, "OpenNeuro ds004584")}, CC0.</p></div>
</div>
<div class="grid sets real-labels">
<div class="set"><h3>With the real diagnoses, the same mistake makes an AI look ${n.leak.gap} points better</h3>
<p>Alzheimer’s or healthy, ${n.leak.windows} single pieces of recording, 4 seconds each. The bars are for logistic regression. Nearest neighbor got ${n.near.usual}% and ${n.near.strict}%.</p>
<p>A review looked at 63 papers that used AI on brain waves. ${link(LINKS.leak, "Only 17 clearly avoided this mistake.")}</p>
<p>It is still happening on these exact recordings. In 2026 the people who published them ${link(LINKS.review, "reviewed 46 papers")} built on them. Only 12 passed all of their checks. Where papers reported an Alzheimer’s-or-healthy score, the average was 90.8% overall and 82.1% in that top group. My own AI, with people kept apart, got ${n.accuracy.whole}%.</p></div>
<div class="set">
${bar("Usual test, same person in training and test:", "wrongway", n.leak.mixed)}
${bar("Strict test, people kept apart:", "rightway", n.leak.apart)}
<p class="quiet">My main score further down, ${n.accuracy.whole}%, is a different question: it scores whole people, and this ${n.leak.apart}% scores single pieces.</p></div>
</div>
</div>
</section>

${named(n)}

${checker(n, bytes, false)}

<section class="people" id="people" aria-labelledby="people-title">
<div class="wrap">
<div class="grid heading">
<h2 id="people-title">Then I tested my own AI, with people kept apart</h2>
<p>${n.people} real people, and where my AI put each one. Each shape is one person. The color shows the real diagnosis. Tap anyone to see their brain waves.</p>
</div>
<div class="filters" role="group" aria-label="Show">
<button type="button" data-filter="all" aria-pressed="true">Everyone</button>
<button type="button" data-filter="alzheimers" aria-pressed="false">${GLYPHS.alzheimers}Alzheimer’s</button>
<button type="button" data-filter="healthy" aria-pressed="false">${GLYPHS.healthy}Healthy</button>
<button type="button" data-filter="ftd" aria-pressed="false">${GLYPHS.ftd}Frontotemporal</button>
<button type="button" data-filter="wrong" aria-pressed="false">AI was wrong</button>
<button type="button" data-filter="cant_tell" aria-pressed="false">AI said can’t tell</button>
</div>
<p class="filter-note" id="filter-note" aria-live="polite"></p>
<p class="quiet chart-note">${NOT}</p>
<p class="trace-error late" id="people-wait">Loading the ${n.people} people. If nothing shows up, reload the page.</p>
<p class="trace-error" id="people-error" hidden>The list of people did not load. Check your connection and reload the page.</p>
<div class="grid explore">
<div class="chart" id="chart">
<div class="zones" aria-hidden="true"><span>AI says healthy</span><span>Can’t tell</span><span>AI says Alzheimer’s</span></div>
${lane("ftd", "Frontotemporal dementia", n.groups.ftd, `${n.calls.ftd.alzheimers} flagged as Alzheimer’s, ${n.calls.ftd.cant_tell} can’t tell, ${n.calls.ftd.healthy} called healthy`)}
${lane("alzheimers", "Alzheimer’s", n.groups.alzheimers, `${n.calls.alzheimers.alzheimers} flagged, ${n.calls.alzheimers.cant_tell} can’t tell, ${n.calls.alzheimers.healthy} called healthy`)}
${lane("healthy", "Healthy", n.groups.healthy, `${n.calls.healthy.healthy} called healthy, ${n.calls.healthy.cant_tell} can’t tell, ${n.calls.healthy.alzheimers} flagged as Alzheimer’s`)}
</div>
<article class="person" id="person" hidden aria-labelledby="person-name">
<header><h3 id="person-name" aria-live="polite">A ${him}</h3><p id="person-him">The man from the top of the page</p>
<div class="steps"><button class="small-button" id="previous" type="button" aria-label="Back to the previous person">Back</button><button class="small-button" id="next" type="button" aria-label="Next person">Next</button></div></header>
<div class="person-trace"><p class="trace-wait" id="clip-wait" hidden>Loading this recording…</p><canvas id="person-trace" role="img" aria-label="Ten seconds of this person’s brain waves, 19 lines."></canvas><button class="small-button" id="person-play" type="button">Pause</button></div>
<p class="trace-error" id="clip-error" hidden>This recording did not load. Check your connection and tap the person again. If that does not work, reload the page.</p>
<dl class="answers">
<div><dt>My AI’s answer</dt><dd id="person-ai"></dd><dd class="detail" id="person-chance"></dd></div>
<div><dt>Real diagnosis</dt><dd><span id="person-glyph"></span><span id="person-truth"></span></dd><dd class="detail" id="person-result"></dd></div>
</dl>
<div class="meter">
<div class="meter-top"><h4>Slow-wave meter</h4><p><output id="ratio">–</output> in these 10 seconds</p></div>
<div class="scale" aria-hidden="true"><svg viewBox="0 0 600 39" preserveAspectRatio="none" id="marks"></svg><div id="needle"></div></div>
<div class="ends" aria-hidden="true"><span>Faster waves</span><span>Slower waves</span></div>
<p>Slow waves compared with faster ones, worked out in your browser just now. Over the whole recording, which my AI used: <span id="whole"></span>. Each small mark is one person’s whole recording.</p>
</div>
<p class="quiet">${NOT}</p>
</article>
</div>
</div>
</section>

<section class="scoreboard" id="score" aria-labelledby="score-title">
<div class="wrap">
<div class="grid heading">
<h2 id="score-title">How good is it, honestly?</h2>
<p>I wrote each test plan down before I saw its scores. I show every result, the bad ones too. ${NOT}</p>
</div>
${finding({ big: `<span data-count>${n.coins.second.whole}</span>%`, small: "on coin flips", title: "The usual test is that easy to fool", text: `What the usual test gave an AI on the Parkinson’s data (eyes open), for two groups I made up with coin flips. The strict test gave ${n.coins.second.strict}%.`, side: `<div class="beside"><p class="beside-number">${n.coins.own.whole}%</p><p>on my dementia data (eyes closed), same coin flips. The strict test gave ${n.coins.own.strict}%.</p></div>` })}
${finding({ ...counted(n.ftd.flagged, n.ftd.n), title: "Fooled by the other disease", text: `People with frontotemporal dementia it puts on the Alzheimer’s side when it has to answer. (With “can’t tell” allowed, it is the ${n.calls.ftd.alzheimers} in the chart above.)`, side: strokes(n.ftd.flagged, n.ftd.n, `${n.ftd.flagged} of ${n.ftd.n}`, undefined, true) })}
${finding({ ...counted(n.main.right, n.main.n), title: "Alzheimer’s or healthy, people kept apart", text: `One number, how slow the waves are, gets ${n.one.right}. My AI uses 95 numbers and did not clearly beat it.`, side: strokes(n.main.right, n.main.n, `${n.main.right} of ${n.main.n}`, { at: n.main.always, words: `The line: always saying “Alzheimer’s” gets ${n.main.always} of ${n.main.n}` }) })}
<h3 class="all-title">All the numbers</h3>
<ul class="all">
<li><b>${n.main.low}% to ${n.main.high}%</b><span>The group is small, so the true score behind ${n.main.right} of ${n.main.n} is probably in this range (the 95% range).</span></li>
<li><b>${n.sure.right} of ${n.sure.n}</b><span>Right when it may say “can’t tell”. It says that for the other ${n.sure.silent}.</span></li>
<li><b>${n.versus.right} of ${n.versus.n}</b><span>Right when asked to tell Alzheimer’s and frontotemporal dementia apart. Always guessing Alzheimer’s gets the same.</span></li>
<li><b>${n.place.right} of ${n.place.n}</b><span>I then looked at WHERE the slow waves are, front against back. It did not help: ${n.place.right} of ${n.place.n}, and it caught ${n.place.caught.replace("of ", "of the ")} people with frontotemporal dementia. This was a second look after the first results.</span></li>
<li><b>${n.second.usual}%, then ${n.second.strict}%</b><span>Parkinson’s or not, on the second dataset: usual test, then strict test. Always saying Parkinson’s gets ${n.second.always}% (${n.second.sick} of ${n.second.people}), so with people kept apart this simple model did not beat guessing.</span></li>
</ul>
</div>
</section>

<section class="who" id="who" aria-labelledby="who-title">
<div class="wrap grid">
<h2 id="who-title">Who this is for</h2>
<div class="who-words">
<p>You just got a high score from a brain-wave AI, or you are reading a paper that did, and you want to know if you can trust it. <a href="#check">Check the numbers</a> it learned from first.</p>
<p>It matters because of the patient at the end. ${link(LINKS.undiagnosed, "75% of 55 million people")} with dementia around the world are not diagnosed, and a brain-wave test is a routine hospital test. So could AI use it to help find dementia sooner? My honest answer today is: not yet.</p>
</div>
<div class="who-limits">
<h3>What this is not</h3>
<ul>
<li>It is not a medical test. It cannot diagnose anyone.</li>
<li>It was tested on ${n.people} people from one hospital.</li>
<li>No doctor has reviewed it.</li>
</ul>
<a class="text-link" href="/how/">See how I tested it</a>
</div>
</div>
</section>
${Object.entries(GLYPHS).map(([g, svg]) => `<template id="glyph-${g}">${svg}</template>`).join("\n")}`;
  return shell({
    title: TITLE,
    description: `An AI scored ${n.coins.second.whole}% on groups I made up with coin flips. Check your own brain-wave numbers in your browser, and see where my AI gets ${n.people} real people wrong.`,
    assets, path: "/", body, home: true, tool: true,
  });
}

export function check(n, assets, bytes) {
  return shell({ title: "Check your own numbers | Nineteen Wires", description: "Can your brain-wave numbers recognize people? Then a shuffled test score on them can’t be trusted. Check in your browser. Your file stays on your device.", assets, path: "/check/", body: checker(n, bytes, true), tool: true });
}

export function how(n, assets, model) {
  const strength = model.C.toFixed(1);
  const body = `<article class="wrap page">
<h1>How it works</h1>
<p class="lead">Nineteen Wires is a trust test for brain-wave AI. Here is what the checker does, how I tested my own AI, and what is weak about both.</p>

<h2>The checker</h2>
<p>Many brain-wave AIs learn from short pieces of recordings, with many pieces from each person. The usual test shuffles all the pieces and hides some of them. The hidden pieces then come from people the AI has already seen, so it can score high by recognizing the person. The strict test hides whole people.</p>
<p><a href="/check/">The checker</a> doesn’t run your model. It runs a simple model of its own on your numbers, both ways. Then it gives every person a coin flip instead of their real group and runs both again. Coin flips mean nothing, so any score well above 50% is the AI recognizing people.</p>
<ul>
<li>The model is the simplest there is: it finds the most similar row it was trained on and copies that row’s group (nearest neighbor). All columns are put on the same scale first, using the training rows only.</li>
<li>Both tests use 10 rounds. In each round, one tenth of the rows, or of the people, is hidden.</li>
<li>The checker uses 5 fixed sets of coin flips, so the same file always gives the same answer. The coins on the first page are new every time you press the button.</li>
<li>If the usual test averages 60% or more on coin flips, it says your numbers can recognize people. The 60% line is my own choice, and it is not in my saved plans. If a file does not fit this check (one row per person, or people in both groups), it says it can’t tell.</li>
<li>It also tries to name the person. It trains on the first 40% of each person’s rows, in the order they are in your file, and is tested on the last 40%. This does not change what it says about your file. If anyone has fewer than 5 rows, it says the number is rough.</li>
<li>It uses at most 6,000 rows and 400 number columns.</li>
</ul>
<p>I also wrote the maths of the two tests and the coin flips in Python. The browser gives the same answers on all three sample files, to 4 decimals. A low coin-flip score does not prove a test is sound: a different AI, or a different mistake, could still fool it.</p>

<h2>The people</h2>
<p>My own AI learned from one hospital, ${n.people} people, 95 numbers each. The recordings come from ${n.people} people at AHEPA General University Hospital of Thessaloniki in Greece: ${n.groups.alzheimers} with Alzheimer’s disease, ${n.groups.ftd} with frontotemporal dementia, and ${n.groups.healthy} healthy people. They are ${n.ageMin} to ${n.ageMax} years old. Each person sat with their eyes closed and wore 19 small wires on the scalp.</p>
<p>The hospital’s team published the recordings for anyone to use: ${link(LINKS.data, "Miltiadous and others, “A Dataset of Scalp EEG Recordings of Alzheimer’s Disease, Frontotemporal Dementia and Healthy Subjects from Routine EEG”, Data, 2023")}. The files are ${link(LINKS.openneuro, "ds004504 on OpenNeuro")}, version 1.0.9. I used their cleaned recordings. They have also reviewed 46 papers that use this data: ${link(LINKS.review, "Miltiadous and others, “The AHEPA EEG benchmark: setting the standard for machine learning in dementia diagnosis, a scoping review”, Cognitive Neurodynamics, 2026")} (${link(LINKS.reviewFree, "free copy")}).</p>
<h3>The second dataset</h3>
<p>I also ran the checker on “Rest eyes open”, by Arun Singh, Rachel Cole, Arturo Espinoza, Jim Cavanagh and Nandakumar Narayanan: ${link(LINKS.second, "ds004584 on OpenNeuro, version 1.0.0, doi:10.18112/openneuro.ds004584.v1.0.0")}, free for anyone to use (CC0). It has ${n.second.people} people: ${n.second.sick} with Parkinson’s disease and ${n.second.people - n.second.sick} without. I used the raw recordings with no cleaning, 30 pieces per person, ${n.second.rows} rows in all. These people had their eyes open. In the dementia data, eyes were closed. One of the 19 wires (Pz) is not in this dataset, so each row has 90 numbers.</p>

<h2>What my AI looks at</h2>
<p>Brain waves come in speeds. I split each recording into 4-second pieces. For each wire, I measured how much of the signal sits in each of five speeds, from very slow to very fast. Then I took the middle value over all the pieces.</p>
<table>
<caption>The five speeds</caption>
<thead><tr><th scope="col">Name</th><th scope="col">Waves per second</th></tr></thead>
<tbody><tr><td>Delta</td><td>0.5 to 4</td></tr><tr><td>Theta (the “slow waves” in the meter)</td><td>4 to 8</td></tr><tr><td>Alpha (the “faster waves” in the meter)</td><td>8 to 13</td></tr><tr><td>Beta</td><td>13 to 25</td></tr><tr><td>Gamma</td><td>25 to 45</td></tr></tbody>
</table>
<p>19 wires times 5 speeds is 95 numbers per person. My AI never sees age, sex or memory test scores.</p>
<p>The model is a logistic regression. It gives each of the 95 numbers a weight, adds them up, and turns the total into a chance from 0% to 100%. It is one of the simplest kinds of AI. That makes it easier to see why it fails. (Setting for the final model: C = ${strength}.)</p>

<h2>How I tested it</h2>
<p>I left one person out, trained on everyone else, and scored the person I left out. Then I did it again for each of the ${n.main.n} people with Alzheimer’s or no dementia. So nobody was ever scored by a model that had seen them.</p>
<ul>
<li>It got ${n.main.right} of ${n.main.n} right. It caught ${n.main.caught} of ${n.main.sick} people with Alzheimer’s and cleared ${n.main.cleared} of ${n.main.well} healthy people.</li>
<li>If the chance is between 35% and 65%, it says “can’t tell”. I set that rule before scoring.</li>
<li>For the ${n.ftd.n} people with frontotemporal dementia, I trained on all ${n.main.n} others and then scored them. The model was never taught that this disease exists.</li>
</ul>
<p>I ran seven tests (1, 2, 3, 4, 6, 7 and 8), and saved a plan with a time stamp before the scores of each one. Part of test 7 is withdrawn, and plan 5 was stopped. The second was a second look: I planned it after I had seen the first results. The third and fourth are the coin flips. Plan 5 was going to be my own count of how papers that use these recordings tested their AI. I stopped it before counting anything, because the people who published the recordings had <a href="/open-data/RESULT-5.md">already published that count</a>. Test 6 asks if the AI can name the person. Test 7 asks if that is just muscle, and I planned it after I had seen test 6. Test 8 does test 7 again the right way.</p>
<div class="table-box" tabindex="0" role="region" aria-label="Plans and scores"><table>
<caption>When each plan and its scores were saved (UTC, December 26 and 27, 2026)</caption>
<thead><tr><th scope="col">Test</th><th scope="col">Plan</th><th scope="col">Scores</th></tr></thead>
<tbody>
<tr><td><a href="/open-data/PLAN.md">1. Alzheimer’s or healthy</a></td><td>Dec 26, 22:30</td><td>after the plan</td></tr>
<tr><td><a href="/open-data/PLAN-2.md">2. Front against back</a></td><td>Dec 27, 02:00</td><td>Dec 27, 02:01</td></tr>
<tr><td><a href="/open-data/PLAN-3.md">3. Coin flips</a></td><td>Dec 27, 02:01</td><td>Dec 27, 02:13</td></tr>
<tr><td><a href="/open-data/PLAN-4.md">4. Second dataset</a></td><td>Dec 27, 02:25</td><td>Dec 27, 02:26</td></tr>
<tr><td><a href="/open-data/PLAN-5-paper-count.md">5. Count of papers</a></td><td>Dec 27, 07:08</td><td>stopped Dec 27, 07:09, no scores</td></tr>
<tr><td><a href="/open-data/PLAN-6.md">6. Who is this?</a></td><td>Dec 27, 07:17</td><td>Dec 27, 07:33</td></tr>
<tr><td><a href="/open-data/PLAN-7.md">7. Is it just muscle?</a></td><td>Dec 27, 13:41:49</td><td>Dec 27, 13:41:52 (<a href="/open-data/RESULT-7.md">part withdrawn</a>)</td></tr>
<tr><td><a href="/open-data/PLAN-8.md">8. Is it just muscle, done right</a></td><td>Dec 27, 14:35:32</td><td>Dec 27, 14:35:36</td></tr>
</tbody></table></div>
<p>The first test’s scores were only added to that history later, with test 8, so it can’t show when they were made. Anyone can check <a href="/open-data/PLAN-commit-log.txt">the time stamps</a> with <code>git clone plan-history.bundle</code>, using <a href="/open-data/plan-history.bundle" download>this file</a>. A commit time comes from the computer that made it, so this shows the order I worked in, not proof to a stranger. The times typed inside plans 2, 3, 4, 6, 7 and 8 and the note on plan 5 were rough guesses and run late. Go by the saved ones. Tests 7 and 8 take about a second to run, so their plans and scores were saved three and four seconds apart. That history also holds the numbers test 8 reads: run <code>python code/score8.py</code> inside it (it needs numpy) to get the same counts. Where plan 7 says “judges asked”, it means AI judges I practiced with, not people.</p>
<p>I also ran the wrong kind of test on purpose, to see how much it flatters an AI. For that I used a simpler version that scores single 4-second pieces, ${n.leak.windows} of them. Mixing one person’s pieces into training and test gave ${n.leak.mixed}%. Keeping people apart gave ${n.leak.apart}%.</p>
<p>Then the coin flips. On all ${n.coins.own.people} people (${n.coins.own.windows} pieces, ${n.coins.own.rounds} rounds of coins), the usual test gave nearest neighbor ${n.coins.own.usual}% on average and the strict test ${n.coins.own.strict}%. On the second dataset it was ${n.coins.second.usual}% and ${n.coins.second.strict}% (${n.coins.second.rounds} rounds).</p>
<h3 id="models">Three kinds of model, same result</h3>
<p>Is it only the simplest model? No. I ran the same coin flips with two other kinds of AI. Guessing gets about 50%.</p>
${modelsTable(n)}
<h3 id="who-is-this">Who is this?</h3>
<p>Test 6 asks if one 4-second piece is enough to name the person it came from. It uses the same nearest neighbor and the same numbers. It trains on the first 40% of each person’s pieces and is tested on the last 40%. The middle is dropped, so the two parts are not side by side.</p>
<div class="table-box" tabindex="0" role="region" aria-label="How often the right person was named"><table>
<caption>How often it named the right person</caption>
<thead><tr><th scope="col">Numbers used</th><th scope="col">Dementia, ${n.named.own.people} people (guessing ${n.named.own.guess}%)</th><th scope="col">Parkinson’s, ${n.named.second.people} people (guessing ${n.named.second.guess}%)</th></tr></thead>
<tbody>
<tr><td>All five speeds</td><td>${n.named.own.all}%</td><td>${n.named.second.all}%</td></tr>
${BANDS.map(([id, name]) => `<tr><td>${name}</td><td>${n.named.own.band[id]}%</td><td>${n.named.second.band[id]}%</td></tr>`).join("\n")}
</tbody></table></div>
<h3 id="bands">All five rhythm bands</h3>
<p>Which rhythm gives a person away? These are the same numbers as a chart, one speed of brain waves at a time.</p>
${bandChart(n)}
<p>In both datasets it was the fastest band, gamma. The slow theta band, the one my Alzheimer’s AI leans on, gave away the least on the dementia data. An earlier study of 109 people also found the fast bands identified people better than the slow ones (${link(LINKS.earlier, "Demuru and Fraschini, 2020")}).</p>
<p>By group on the dementia data, with all five speeds: ${n.named.group.alzheimers}% for pieces from people with Alzheimer’s, ${n.named.group.frontotemporal}% with frontotemporal dementia and ${n.named.group.healthy}% for healthy people. I also ran it on one part of the head at a time. Those parts have different numbers of wires, so I don’t rank them. They are in <a href="/open-data/scores-v6.json">the raw scores</a>.</p>
<p>The exact file for this test is <a href="/open-data/scores-v6-counts.json">the count of right answers</a>. The shares of right answers above are worked out from it. The raw scores file has the same results, already rounded.</p>
<p>${SAME_VISIT} These are anonymous public recordings, so the AI only matches a piece to one of the people in the same file.</p>
<h3 id="muscle">Is it just muscle?</h3>
<p>${muscleWords(n)} (${link(LINKS.muscle, "Muthukumaraswamy, Frontiers in Human Neuroscience, 2013")}.)</p>
<p>Test 8 is test 6 again, with the same pieces, the same split and the same model. Only the numbers it may use change. Each band number is a share of that wire’s total. When a band is taken out, the shares are worked out again from the bands that stay.</p>
<div class="table-box" tabindex="0" role="region" aria-label="Naming the person with parts taken out"><table>
<caption>How often it named the right person, with parts taken out</caption>
<thead><tr><th scope="col">Numbers used</th><th scope="col">Dementia, ${n.named.own.people} people (guessing ${n.named.own.guess}%)</th><th scope="col">Parkinson’s, ${n.named.second.people} people (guessing ${n.named.second.guess}%)</th></tr></thead>
<tbody>
${["Everything (test 6)", "No gamma, all wires", "No gamma or beta, all wires", "No gamma, no edge wires", "No gamma or beta, no edge wires", "No gamma or beta, no edge wires, no back wires"].map((name, i) => `<tr><td>${name}</td>${[n.muscle.own, n.muscle.second].map(({ rows }) => `<td><b>${rows[i].share}%</b><br>${rows[i].right} of ${rows[i].total}</td>`).join("")}</tr>`).join("\n")}
</tbody></table></div>
<ul>
<li>Edge wires, taken out: Fp1, Fp2, F7, F8, T3, T4, T5 and T6. The second dataset calls the last four T7, T8, P7 and P8.</li>
<li>Back wires, taken out in the last row: O1 and O2.</li>
<li>Wires left in the last row, dementia data (${n.muscle.own.core.length}): ${n.muscle.own.core.join(", ")}.</li>
<li>Wires left in the last row, Parkinson’s data (${n.muscle.second.core.length}): ${n.muscle.second.core.join(", ")}.</li>
<li>The three slow bands are delta, theta and alpha.</li>
</ul>
<p>${MUSCLE_LIMIT}</p>
<p>${SAME_VISIT}</p>
<p>Test 7 tried this first but left fast power inside the slow numbers. A review before release caught it. Its band rows are <a href="/open-data/RESULT-7.md">withdrawn</a>; test 8 replaces them. Its row without edge wires, with all five bands, still stands: ${n.muscle.own.edgeOnly.share}% (${n.muscle.own.edgeOnly.right} of ${n.muscle.own.edgeOnly.total}) and ${n.muscle.second.edgeOnly.share}% (${n.muscle.second.edgeOnly.right} of ${n.muscle.second.edgeOnly.total}).</p>
<p>Plan 8 was not blind. The check on test 7 had already shown me three of the Parkinson’s numbers in this table, and a smaller version of the dementia test.</p>
<p>Fewer numbers can also make it harder to name anyone, so the drop is not a measure of how much was muscle.</p>
<h3>Others have measured this too</h3>
<p>A public project measured the same leak on these recordings in December 2026 with scripts and notebooks (${link(LINKS.others, "github.com/jgtux/eeg-dementia-leakage")}). What Nineteen Wires adds is a check anyone can run on their own numbers in a browser, the coin-flip test, and a second dataset.</p>

<h2>Why it gets fooled</h2>
<p>Slower brain waves are a ${link(LINKS.slowing, "known sign of Alzheimer’s")}. In these recordings, the people with frontotemporal dementia had slower waves too. The middle person’s slow-wave number was ${n.middle.healthy} in the healthy group, ${n.middle.alzheimers} with Alzheimer’s and ${n.middle.ftd} with frontotemporal dementia. That is only what I measured here. The same review says this test usually looks normal in frontotemporal dementia.</p>

<h2>The meter on each person</h2>
<p>When you tap a person, your browser reads their 10 seconds and compares slow waves (theta) with faster ones (alpha), averaged over the 19 wires. A short clip can differ from the whole recording, so I show both. My AI used the whole recording.</p>
<p>The clips are the real recordings with fewer points per second (100 instead of 500), starting one minute in.</p>

<h2>What is weak about this</h2>
<ul>
<li>The group is small: ${n.people} people.</li>
<li>They all come from one hospital, so my AI may do worse somewhere else. The second dataset only tested the checker, not my AI.</li>
<li>The checker looks for one mistake with one simple model.</li>
<li>There is one recording per person. So when I say an AI recognizes the person, it could also be recognizing that day’s recording: the cap, the room, the machine. Either way, the score is not about the disease.</li>
<li>The recordings were already cleaned. Raw ones are messier.</li>
<li>Every healthy person here got a perfect 30 on the memory test. Real clinics see people in between, and that is harder.</li>
<li>No doctor has reviewed this.</li>
</ul>

<h2>What I want to do next</h2>
<ul>
<li>Test it, unchanged, on people from a second hospital.</li>
<li>Look for signs that are special to frontotemporal dementia. Front against back did not work.</li>
</ul>

<h2 id="files">All the files</h2>
<ul>
<li>The seven test plans: <a href="/open-data/PLAN.md">1</a>, <a href="/open-data/PLAN-2.md">2</a>, <a href="/open-data/PLAN-3.md">3</a>, <a href="/open-data/PLAN-4.md">4</a>, <a href="/open-data/PLAN-6.md">6</a>, <a href="/open-data/PLAN-7.md">7</a> and <a href="/open-data/PLAN-8.md">8</a>, and <a href="/open-data/PLAN-commit-log.txt">when they were saved</a></li>
<li>The plan I stopped: <a href="/open-data/PLAN-5-paper-count.md">5</a>, and <a href="/open-data/RESULT-5.md">why</a></li>
<li>The part of test 7 I withdrew, and <a href="/open-data/RESULT-7.md">why</a></li>
<li><a href="/open-data/plan-history.bundle" download>The full history of the plans</a>, a git bundle (7 MB)</li>
<li><a href="/open-data/features.py">Script that makes the 95 numbers</a></li>
<li>Scripts that train and score: <a href="/open-data/score.py">test 1</a>, <a href="/open-data/score2.py">test 2</a>, <a href="/open-data/score3.py">test 3</a>, <a href="/open-data/run4.py">test 4</a>, <a href="/open-data/score6.py">test 6</a>, <a href="/open-data/score7.py">test 7</a> and <a href="/open-data/score8.py">test 8</a></li>
<li><a href="/open-data/tool_ref.py">The two tests and the coin flips in Python</a>, which the browser must match</li>
<li><a href="/open-data/package.py">Script that made the files for this site</a></li>
<li>Raw scores: <a href="/open-data/scores-v1.json">test 1, every person</a>, <a href="/open-data/scores-v2.json">test 2</a>, <a href="/open-data/scores-v3.json">test 3</a>, <a href="/open-data/scores-v4.json">test 4</a>, <a href="/open-data/scores-v6.json">test 6</a>, with its <a href="/open-data/scores-v6-counts.json">exact counts</a>, <a href="/open-data/scores-v7.json">test 7</a> (part withdrawn) and <a href="/open-data/scores-v8.json">test 8</a></li>
<li>The checker’s samples: <a href="/data/sample-windows.csv" download>my real windows</a>, <a href="/data/sample-second-dataset.csv" download>the second dataset</a> and <a href="/data/sample-no-leak.csv" download>the made-up file</a></li>
<li>The answers the checker must give: <a href="/data/sample-reference.json">real windows</a>, <a href="/data/sample-second-dataset-reference.json">second dataset</a> and <a href="/data/sample-no-leak-reference.json">made-up file</a></li>
<li><a href="/data/people.json">The ${n.people} people</a>, <a href="/data/scores.json">the scores</a> and <a href="/data/model.json">the model’s weights</a></li>
</ul>
</article>`;
  return shell({ title: "How it works | Nineteen Wires", description: `How I tested an AI on the brain waves of ${n.people} real people, and what is weak about it.`, assets, path: "/how/", body });
}

export function privacy(n, assets) {
  const body = `<article class="wrap page">
<h1>Privacy</h1>
<p class="lead">I collect nothing about you.</p>
<h2>You</h2>
<ul>
<li>There are no accounts, no cookies, no ads and no visitor tracking.</li>
<li>If you check a file, your browser reads it on your device. The file, its name and the answer are not sent anywhere and not saved. They are gone when you close or reload the page.</li>
<li>The person you tap is worked out on your device and is not sent to me.</li>
<li>Your browser keeps a copy of this site so it works with the network off. You can remove it by clearing this site’s data in your browser settings.</li>
<li>The person you are looking at appears in the page address, so you can share it. If you reload, come back to, or share that address, the company that hosts this site can see it, the way any website host can see which page was asked for and from what internet address.</li>
</ul>
<h2>The ${n.people} people in the recordings</h2>
<p>Their recordings are public research data. The hospital team removed names and released the files under CC0, which means anyone may use them. I show only what the team published (age, sex, diagnosis and brain waves) plus my AI’s answer.</p>
<p>The checker’s second sample comes from another public dataset under CC0, ${link(LINKS.second, "OpenNeuro ds004584")}. It holds numbers worked out from the recordings, a code for each person and their group.</p>
<p>Source: ${link(LINKS.data, "Miltiadous and others, Data, 2023")}, ${link(LINKS.openneuro, "OpenNeuro ds004504")}.</p>
<p>Please be kind with them. These are real patients. Do not try to find out who they are.</p>
<p class="quiet">Last changed December 26, 2026.</p>
</article>`;
  return shell({ title: "Privacy | Nineteen Wires", description: "Nineteen Wires collects nothing about you.", assets, path: "/privacy/", body });
}

export function notFound(assets) {
  return shell({ title: "Page not found | Nineteen Wires", description: "This page does not exist.", assets, path: "/404", body: `<article class="wrap page"><h1>There is no page here</h1><p class="lead">The link may be old or mistyped.</p><p><a href="/">Go to the first page</a></p></article>` });
}
