import { LINKS } from "./numbers.mjs";

// Link previews need a full address. Set SITE_URL, or the host fills it in while building.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const SITE = process.env.SITE_URL || (host ? `https://${host}` : "");

const NOT = "Research demo, not a diagnosis.";
const link = (href, words) => `<a href="${href}" rel="noreferrer">${words}</a>`;

const GLYPHS = {
  alzheimers: `<svg class="glyph g-alzheimers" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8"/></svg>`,
  healthy: `<svg class="glyph g-healthy" viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="1.5"/></svg>`,
  ftd: `<svg class="glyph g-ftd" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 .8 19.2 10 10 19.2.8 10Z"/></svg>`,
};

function shell({ title, description, assets, path, body, home = false }) {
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
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="preload" href="${assets}display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${assets}text.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${assets}styles.css">
${home ? `<link rel="modulepreload" href="${assets}eeg.js"><link rel="modulepreload" href="${assets}trace.js">\n` : ""}<script type="module" src="${assets}app.js"></script>
</head>
<body${home ? "" : ' class="reading"'}>
<a class="skip" href="#main">Skip to the page</a>
<header class="bar"><div class="wrap">
<a class="brand" href="/"${path === "/" ? ' aria-current="page"' : ""}><svg viewBox="0 0 28 20" aria-hidden="true"><path d="M1 4h6l2-3 3 6 2-3h13M1 10h9l2-4 3 8 2-4h10M1 16h4l2-3 3 6 2-3h15"/></svg>Nineteen Wires</a>
<nav aria-label="Main"><a href="${at("people")}">All 88 people</a><a href="${at("score")}">Scoreboard</a><a href="/how/"${path === "/how/" ? ' aria-current="page"' : ""}>How it works</a></nav>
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

const row = ({ right, n, title, text, mark, fooled }) => `<article class="score">
<p class="big"><span data-count>${right}</span> <small>of ${n}</small></p>
<div class="score-words"><h3>${title}</h3><p>${text}</p></div>
${strokes(right, n, `${right} of ${n}`, mark, fooled)}
</article>`;

const lane = (group, name, n, says) => `<section class="lane" data-group="${group}" aria-label="${name}">
<h3>${GLYPHS[group]}<span>${name}</span></h3><p>${says}</p>
<div class="dots" role="group" aria-label="${n} people. Use the arrow keys to move."></div>
</section>`;

export function home(n, assets) {
  const him = `${n.him.age}-year-old man`;
  const body = `
<section class="first" id="first">
<div class="wrap grid first-words">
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
<p>My AI mostly measures how slow brain waves are. In these recordings, the people with his disease had slower waves too. So it was fooled.</p>
<p>It takes ${link(LINKS.ftd, "3.6 years on average")} to get this diagnosis right. It is often mistaken for Alzheimer’s.</p>
<a class="main-button" href="#people">Meet all ${n.people} people</a>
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

<section class="people" id="people" aria-labelledby="people-title">
<div class="wrap">
<div class="grid heading">
<h2 id="people-title">${n.people} real people, and where my AI put each one</h2>
<p>Each shape is one person. The color shows the real diagnosis. Tap anyone to see their brain waves.</p>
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
<p>I wrote the test plan down before I saw any score. These are the first and only results. ${NOT}</p>
</div>
${row({ right: n.main.right, n: n.main.n, title: "Alzheimer’s or healthy?", text: `Each person was scored by a model that never saw them. The group is small, so the true score is probably between ${n.main.low}% and ${n.main.high}% (the 95% range). Here it always has to answer: 50% or more counts as Alzheimer’s.`, mark: { at: n.main.always, words: `The line: always saying “Alzheimer’s” gets ${n.main.always} of ${n.main.n}` } })}
${row({ right: n.sure.right, n: n.sure.n, title: "When it is sure", text: `Same people, but now it may say “can’t tell”. It does that for the other ${n.sure.silent}.` })}
${row({ right: n.one.right, n: n.one.n, title: "What one number gets", text: `That number is how slow the waves are. My AI uses 95 numbers, and it did not clearly beat this one.` })}
${row({ right: n.ftd.flagged, n: n.ftd.n, title: "Fooled by the other disease", text: `People with frontotemporal dementia it puts on the Alzheimer’s side when it has to answer. (With “can’t tell” allowed, it is the ${n.calls.ftd.alzheimers} in the chart above.) Asked to tell the two diseases apart, it got ${n.versus.right} of ${n.versus.n}, the same as always guessing Alzheimer’s.`, fooled: true })}
</div>
</section>

<section class="leak" id="leak" aria-labelledby="leak-title">
<div class="wrap grid">
<div class="leak-words">
<h2 id="leak-title">The same kind of AI can look ${n.leak.gap} points better if you test it wrong</h2>
<p>The mistake: putting the same person’s brain waves in both the training and the test. The AI gets to know the person, not the disease.</p>
<p>A review looked at 63 papers that used AI on brain waves. ${link(LINKS.leak, "Only 17 clearly avoided this mistake.")}</p>
</div>
<div class="bars">
<div><p class="bar-number">${n.leak.mixed}%</p><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect class="track" width="100" height="10"/><rect class="wrongway" width="${n.leak.mixed}" height="10"/></svg><p>Same person in training and test</p></div>
<div><p class="bar-number">${n.leak.apart}%</p><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect class="track" width="100" height="10"/><rect class="rightway" width="${n.leak.apart}" height="10"/></svg><p>People kept apart, the honest way</p></div>
<p class="quiet">This test scored ${n.leak.windows} single pieces of recording, 4 seconds each. The scores above are for whole people, so the two don’t compare.</p>
</div>
</div>
</section>

<section class="who" id="who" aria-labelledby="who-title">
<div class="wrap grid">
<h2 id="who-title">75% of people with dementia are not diagnosed</h2>
<div class="who-words">
<p>That is ${link(LINKS.undiagnosed, "75% of 55 million people")} around the world. A brain-wave test is a routine hospital test. So could AI use it to help find dementia sooner?</p>
<p>That is why I built this. My honest answer today is: not yet. This page is for anyone who hears “AI can spot dementia” and wants to see what that really means, one person at a time.</p>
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
    title: "Nineteen Wires: what AI can and can’t tell from brain waves",
    description: `My AI is ${n.him.sure}% sure a real ${him} has Alzheimer’s. He doesn’t. See the brain waves of ${n.people} real people and where the AI gets it wrong.`,
    assets, path: "/", body, home: true,
  });
}

export function how(n, assets, model) {
  const strength = model.C.toFixed(1);
  const body = `<article class="wrap page">
<h1>How it works</h1>
<p class="lead">One hospital, ${n.people} people, 95 numbers each, and a test plan I wrote before I saw any score.</p>

<h2>The people</h2>
<p>The recordings come from ${n.people} people at AHEPA General University Hospital of Thessaloniki in Greece: ${n.groups.alzheimers} with Alzheimer’s disease, ${n.groups.ftd} with frontotemporal dementia, and ${n.groups.healthy} healthy people. They are ${n.ageMin} to ${n.ageMax} years old. Each person sat with their eyes closed and wore 19 small wires on the scalp.</p>
<p>The hospital’s team published the recordings for anyone to use: ${link(LINKS.data, "Miltiadous and others, “A Dataset of Scalp EEG Recordings of Alzheimer’s Disease, Frontotemporal Dementia and Healthy Subjects from Routine EEG”, Data, 2023")}. The files are ${link(LINKS.openneuro, "ds004504 on OpenNeuro")}, version 1.0.9. I used their cleaned recordings. They have also written ${link(LINKS.review, "a review of papers that use this data")}.</p>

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
<p>I wrote the plan and saved it with a time stamp before I ran any score. <a href="/open-data/PLAN.md">Read the plan</a> and <a href="/open-data/PLAN-commit-log.txt">its time stamp</a>. The plan was committed at 22:30 UTC on December 26, 2026, before the scores file existed. Anyone can check with <code>git clone plan-history.bundle</code>, using <a href="/open-data/plan-history.bundle" download>this file</a>. A commit time comes from the computer that made it, so this shows the order I worked in, not proof to a stranger.</p>
<p>I also ran the wrong kind of test on purpose, to see how much it flatters an AI. For that I used a simpler version that scores single 4-second pieces, ${n.leak.windows} of them. Mixing one person’s pieces into training and test gave ${n.leak.mixed}%. Keeping people apart gave ${n.leak.apart}%.</p>

<h2>Why it gets fooled</h2>
<p>Slower brain waves are a ${link(LINKS.slowing, "known sign of Alzheimer’s")}. In these recordings, the people with frontotemporal dementia had slower waves too. The middle person’s slow-wave number was ${n.middle.healthy} in the healthy group, ${n.middle.alzheimers} with Alzheimer’s and ${n.middle.ftd} with frontotemporal dementia. That is only what I measured here. The same review says this test usually looks normal in frontotemporal dementia.</p>

<h2>The meter on each person</h2>
<p>When you tap a person, your browser reads their 10 seconds and compares slow waves (theta) with faster ones (alpha), averaged over the 19 wires. A short clip can differ from the whole recording, so I show both. My AI used the whole recording.</p>
<p>The clips are the real recordings with fewer points per second (100 instead of 500), starting one minute in.</p>

<h2>What is weak about this</h2>
<ul>
<li>The group is small: ${n.people} people.</li>
<li>They all come from one hospital, so it may do worse somewhere else.</li>
<li>There is one recording per person.</li>
<li>The recordings were already cleaned. Raw ones are messier.</li>
<li>Every healthy person here got a perfect 30 on the memory test. Real clinics see people in between, and that is harder.</li>
<li>No doctor has reviewed this.</li>
</ul>

<h2>What I want to do next</h2>
<ul>
<li>Test it, unchanged, on people from a second hospital.</li>
<li>Look for signs that are special to frontotemporal dementia, not just slow waves.</li>
</ul>

<h2 id="files">All the files</h2>
<ul>
<li><a href="/open-data/PLAN.md">The test plan</a> and <a href="/open-data/PLAN-commit-log.txt">when it was saved</a></li>
<li><a href="/open-data/plan-history.bundle" download>The plan’s full history</a>, a git bundle</li>
<li><a href="/open-data/features.py">Script that makes the 95 numbers</a></li>
<li><a href="/open-data/score.py">Script that trains and scores</a></li>
<li><a href="/open-data/package.py">Script that made the files for this site</a></li>
<li><a href="/open-data/scores-v1.json">Raw scores for every person</a></li>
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
<li>There is nothing to type in. The person you tap is worked out on your device and is not sent to me.</li>
<li>Your browser keeps a copy of this site so it works with the network off. You can remove it by clearing this site’s data in your browser settings.</li>
<li>The person you are looking at appears in the page address, so you can share it. If you reload, come back to, or share that address, the company that hosts this site can see it, the way any website host can see which page was asked for and from what internet address.</li>
</ul>
<h2>The ${n.people} people in the recordings</h2>
<p>Their recordings are public research data. The hospital team removed names and released the files under CC0, which means anyone may use them. I show only what the team published (age, sex, diagnosis and brain waves) plus my AI’s answer.</p>
<p>Source: ${link(LINKS.data, "Miltiadous and others, Data, 2023")}, ${link(LINKS.openneuro, "OpenNeuro ds004504")}.</p>
<p>Please be kind with them. These are real patients. Do not try to find out who they are.</p>
<p class="quiet">Last changed December 26, 2026.</p>
</article>`;
  return shell({ title: "Privacy | Nineteen Wires", description: "Nineteen Wires collects nothing about you.", assets, path: "/privacy/", body });
}

export function notFound(assets) {
  return shell({ title: "Page not found | Nineteen Wires", description: "This page does not exist.", assets, path: "/404", body: `<article class="wrap page"><h1>There is no page here</h1><p class="lead">The link may be old or mistyped.</p><p><a href="/">Go to the first page</a></p></article>` });
}
