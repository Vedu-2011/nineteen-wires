import { decodeClip, thetaAlphaRatio, percent, layoutDots, isWrong, CLIP_BYTES } from "./eeg.js";
import { Trace, reducedMotion } from "./trace.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const HIM = "sub-085";
const METER_MAX = 6; // every whole recording and every 10-second clip is under this

const GROUPS = {
  alzheimers: { name: "Alzheimer’s disease", light: "--alz-lit" },
  healthy: { name: "Healthy, no dementia", light: "--healthy-lit" },
  ftd: { name: "Frontotemporal dementia", light: "--ftd-lit" },
};

// ---------- recordings: one file with all 88, fetched once, then no network needed ----------
const base = document.documentElement.dataset.base;
let pack;
let people = [];
const get = async (path, options) => {
  const response = await fetch(base + path, options);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response;
};
// A cut-off or wrong file counts as a failed download, so it is never drawn or kept.
async function recordings(path, count, options) {
  const bytes = await (await get(path, options)).arrayBuffer();
  if (bytes.byteLength !== count * CLIP_BYTES) throw new Error(`${path}: ${bytes.byteLength} bytes`);
  return bytes;
}
let packOptions; // after a failure, the next try skips every saved copy
const loadPack = () => (pack ??= recordings("clips.bin", people.length, packOptions).catch((e) => { pack = undefined; packOptions = { cache: "reload" }; throw e; }));
async function clipOf(id) {
  if (id === HIM) {
    const own = await him.catch(() => null); // his small file failed: use the big one
    if (own) return decodeClip(own);
  }
  return decodeClip(await loadPack(), people.findIndex((p) => p.id === id) * CLIP_BYTES);
}
const him = recordings("him.bin", 1);
// The first screen goes first: the big downloads wait for his small file, then a moment more. A tap starts them at once.
const firstLook = him.catch(() => {}).then(() => new Promise((r) => setTimeout(r, 1500)));

function playButton(button, trace) {
  const label = (on) => {
    button.textContent = on ? "Pause" : "Play";
    button.setAttribute("aria-label", on ? "Pause the brain waves" : "Play the brain waves");
  };
  trace.onPlayChange = label;
  label(trace.playing);
  button.addEventListener("click", () => trace.setPlaying(!trace.playing));
}

// ---------- first screen ----------
const hero = $("#first");
if (hero) {
  const trace = new Trace($("#hero-trace"), { head: true, color: token("--bone"), wire: token("--wire") });
  playButton($("#hero-play"), trace);
  him.then((b) => trace.show(decodeClip(b))).catch(() => { $("#hero-error").hidden = false; }).finally(() => { $("#hero-wait").hidden = true; });
  $("#reveal").addEventListener("click", () => {
    $$("[data-before]", hero).forEach((el) => { el.hidden = true; });
    $$("[data-after]", hero).forEach((el) => { el.hidden = false; });
    $("#answer").focus({ preventScroll: true });
    trace.recolor(token("--ftd-lit"));
  });
  startPeople().catch(() => {
    $("#people-wait").hidden = true;
    $("#people-error").hidden = false;
    $(".filters").hidden = true;
  });
  countUp();
}

// ---------- all 88 people ----------
async function startPeople() {
  people = (await (await get("people.json")).json()).people;
  $("#people-wait").hidden = true;
  $("#person").hidden = false;
  const dots = new Map();
  const named = () => new URLSearchParams(location.search).get("person");
  const fromAddress = () => (people.some((p) => p.id === named()) ? named() : HIM);
  let selected = fromAddress();
  let filter = "all";
  let token_ = 0;

  const filters = {
    all: { test: () => true, note: () => `All ${people.length} people. The surprise is the gold diamonds: people with frontotemporal dementia, a disease my AI was never taught.` },
    alzheimers: { test: (p) => p.group === "alzheimers", note: (l) => `${l.length} people with Alzheimer’s. My AI flags ${count(l, "alzheimers")}, can’t tell for ${count(l, "cant_tell")}, and calls ${count(l, "healthy")} healthy.` },
    healthy: { test: (p) => p.group === "healthy", note: (l) => `${l.length} healthy people. My AI calls ${count(l, "healthy")} healthy, can’t tell for ${count(l, "cant_tell")}, and flags ${count(l, "alzheimers")} as Alzheimer’s.` },
    ftd: { test: (p) => p.group === "ftd", note: (l) => `${l.length} people with frontotemporal dementia, a disease my AI was never taught. It flags ${count(l, "alzheimers")} as Alzheimer’s.` },
    wrong: { test: isWrong, note: (l) => `${l.length} wrong answers. ${l.filter((p) => p.group === "ftd").length} of them are people with frontotemporal dementia, a disease my AI was never taught.` },
    cant_tell: { test: (p) => p.call === "cant_tell", note: (l) => `For ${l.length} people my AI says “can’t tell” and does not guess.` },
  };
  const count = (list, call) => list.filter((p) => p.call === call).length;
  const matching = () => people.filter(filters[filter].test);
  const wordFor = (p) => (p.sex === "F" ? "woman" : "man");
  const answerFor = (p) => ({ alzheimers: "Alzheimer’s", healthy: "Healthy", cant_tell: "Can’t tell" })[p.call];

  // Dots
  for (const lane of $$(".lane")) {
    const box = $(".dots", lane);
    for (const p of people.filter((q) => q.group === lane.dataset.group)) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "dot";
      dot.dataset.id = p.id;
      dot.append($(`#glyph-${p.group}`).content.cloneNode(true));
      dot.setAttribute("aria-label", `${wordFor(p)}, ${p.age}. Real diagnosis: ${GROUPS[p.group].name}. My AI: ${answerFor(p)}.`);
      dot.addEventListener("click", () => select(p.id, { fromTap: true }));
      box.append(dot);
      dots.set(p.id, dot);
    }
  }
  const narrow = matchMedia("(max-width: 760px)");
  let reading = [];
  function place() {
    reading = [];
    const zones = narrow.matches ? [5, 4, 5] : [10, 9, 10];
    const columns = zones[0] + zones[1] + zones[2];
    const chart = $("#chart");
    chart.style.setProperty("--columns", columns);
    chart.style.setProperty("--left", zones[0]);
    chart.style.setProperty("--middle", zones[1]);
    chart.style.setProperty("--right", zones[2]);
    for (const lane of $$(".lane")) {
      const spots = layoutDots(people.filter((p) => p.group === lane.dataset.group), zones, 8);
      lane.style.setProperty("--rows", Math.max(...[...spots.values()].map((s) => s.row)) + 1);
      reading.push(...[...spots].sort(([, a], [, b]) => a.col - b.col || a.row - b.row).map(([id]) => id));
      for (const [id, { col, row }] of spots) {
        dots.get(id).style.setProperty("--col", col);
        dots.get(id).style.setProperty("--row", row);
      }
    }
  }
  place();
  narrow.addEventListener("change", place);

  // Dots settle into place once, from the middle.
  if (!reducedMotion()) {
    const chart = $("#chart");
    new IntersectionObserver(([entry], observer) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const middle = chart.getBoundingClientRect();
      [...dots.values()].forEach((dot, i) => {
        const r = dot.getBoundingClientRect();
        dot.animate([{ transform: `translateX(${middle.left + middle.width / 2 - r.left}px)`, opacity: 0 }, { transform: "none", opacity: 1 }],
          { duration: 620, delay: (i % 30) * 9, easing: "cubic-bezier(0.23,1,0.32,1)", fill: "backwards" });
      });
    }, { threshold: 0.25 }).observe(chart);
  }

  // Arrow keys move between dots, so the chart is one tab stop.
  $("#chart").addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    const id = event.target.dataset?.id;
    if (!step || !id) return;
    event.preventDefault();
    const usable = reading.filter((r) => matching().some((p) => p.id === r));
    const next = usable[(usable.indexOf(id) + step + usable.length) % usable.length];
    dots.get(next).focus();
    dots.get(next).tabIndex = 0;
    if (next !== id) dots.get(id).tabIndex = -1;
  });

  // Meter marks: every person's whole recording
  const marks = $("#marks");
  for (const p of people) {
    const mark = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    mark.setAttribute("x", (p.theta_alpha_ratio / METER_MAX) * 600 - 1);
    mark.setAttribute("y", { alzheimers: 0, healthy: 14, ftd: 28 }[p.group]);
    mark.setAttribute("width", 2.4);
    mark.setAttribute("height", 11);
    mark.setAttribute("class", `mark-${p.group}`);
    marks.append(mark);
  }

  // One person
  const trace = new Trace($("#person-trace"), { color: token("--bone"), wire: token("--wire") });
  playButton($("#person-play"), trace);
  async function select(id, { fromTap = false, first = false } = {}) {
    selected = id;
    const mine = ++token_;
    const p = people.find((q) => q.id === id);
    for (const [key, dot] of dots) {
      dot.setAttribute("aria-pressed", key === id);
      dot.tabIndex = key === id ? 0 : -1;
    }
    $("#person-name").textContent = `A ${p.age}-year-old ${wordFor(p)}`;
    $("#person-him").hidden = id !== HIM;
    $("#person-ai").textContent = answerFor(p);
    $("#person-chance").textContent = p.call === "alzheimers" ? `${upper(percent(p.p_alz))} sure.` : `It gives Alzheimer’s a chance of ${percent(p.p_alz)}.`;
    $("#person-truth").textContent = GROUPS[p.group].name;
    $("#person-glyph").replaceChildren($(`#glyph-${p.group}`).content.cloneNode(true));
    $("#person-result").textContent = p.call === "cant_tell" ? "My AI did not guess." : isWrong(p) ? "My AI was wrong." : "My AI was right.";
    $("#person").dataset.group = p.group;
    $("#whole").textContent = `${p.theta_alpha_ratio.toFixed(1)}×`;
    if (!first) {
      const url = new URL(location.href);
      url.searchParams.set("person", id);
      history.replaceState(null, "", url);
    }
    if (fromTap && matchMedia("(max-width: 1000px)").matches) {
      $("#person").scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
    } else if (fromTap) {
      // Laptop: only moves if the brain waves are partly off the screen.
      $(".person-trace").scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "nearest" });
    }
    $("#ratio").textContent = "–";
    $("#needle").style.opacity = 0;
    $("#clip-wait").hidden = false;
    $("#clip-error").hidden = true;
    trace.clear();
    try {
      const channels = await clipOf(id);
      if (mine !== token_) return;
      $("#clip-wait").hidden = true;
      const ratio = thetaAlphaRatio(channels);
      $("#ratio").textContent = `${ratio.toFixed(1)}×`;
      $("#needle").style.opacity = 1;
      $("#needle").style.transform = `translateX(${Math.min(100, (ratio / METER_MAX) * 100)}%)`;
      trace.show(channels, token(GROUPS[p.group].light));
    } catch {
      if (mine !== token_) return;
      $("#clip-wait").hidden = true;
      $("#clip-error").hidden = false;
    }
  }
  const upper = (s) => s[0].toUpperCase() + s.slice(1);
  function step(by) {
    const list = matching();
    const at = list.findIndex((p) => p.id === selected);
    select(list[(at + by + list.length) % list.length].id);
  }
  $("#previous").addEventListener("click", () => step(-1));
  $("#next").addEventListener("click", () => step(1));

  for (const button of $$("[data-filter]")) {
    button.addEventListener("click", () => {
      filter = button.dataset.filter;
      $$("[data-filter]").forEach((b) => b.setAttribute("aria-pressed", b === button));
      const list = matching();
      const ids = new Set(list.map((p) => p.id));
      for (const [id, dot] of dots) dot.classList.toggle("faded", !ids.has(id));
      $("#filter-note").textContent = filters[filter].note(list);
      if (!ids.has(selected)) select(list[0].id);
    });
  }
  $("#filter-note").textContent = filters.all.note();
  // A shared link opens on the person it names. (A reload keeps the visitor's own place.)
  const shared = named() === selected && performance.getEntriesByType("navigation")[0]?.type !== "reload";
  const opening = select(selected, { first: true });
  // Before the download, so it never pulls a reader back. No glide: a busy phone can drop one halfway and stop short.
  if (shared) $("#person").scrollIntoView({ behavior: "instant", block: "start" });
  // Back and Forward: show the person the address names.
  addEventListener("popstate", () => { if (fromAddress() !== selected) select(fromAddress(), { first: true }); });
  await opening;
  document.documentElement.dataset.ready = "yes";
  firstLook.then(loadPack).then(() => { document.documentElement.dataset.pack = "yes"; }).catch(() => {});
}

// ---------- scoreboard numbers count up once ----------
function countUp() {
  if (reducedMotion()) return;
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      seen.unobserve(target);
      const goal = Number(target.textContent);
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - start) / 800);
        target.textContent = Math.round(goal * (1 - (1 - t) ** 3));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }, { threshold: 0.8 });
  $$("[data-count]").forEach((el) => seen.observe(el));
}

// Keeps a copy of the page on this device so it works with the network off.
if ("serviceWorker" in navigator) firstLook.then(() => navigator.serviceWorker.register("/sw.js")).catch(() => {});
