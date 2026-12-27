// "Flip the coins" and "Check your own numbers". The maths runs in a worker (worker.js + engine.js), never on the page.
import { percent1 } from "./engine.js";
import { reducedMotion } from "./trace.js";

const $ = (selector, root = document) => root.querySelector(selector);
const base = document.documentElement.dataset.base;
const count = (n) => n.toLocaleString("en-US");

/** One worker. `run` starts a job and drops the one before it. */
class Engine {
  constructor() {
    this.job = 0;
    this.ready = new Promise((yes, no) => {
      this.worker = new Worker(`${base}worker.js`, { type: "module" });
      this.worker.onmessage = ({ data }) => (data.ready ? yes() : data.job === this.job && this.hear?.(data));
      this.worker.onerror = (event) => { event.preventDefault(); this.dead = true; no(new Error("worker")); this.hear?.({ broken: true }); };
    });
    this.ready.catch(() => {});
  }
  run(message, hear) {
    this.job++;
    this.hear = hear;
    if (this.dead) return hear({ broken: true });
    this.worker.postMessage({ job: this.job, ...message });
  }
  cancel() {
    this.run({ kind: "cancel" }, () => {});
  }
}

/** One of my sample files. A cut-off copy counts as a failed download, so it is never tested. */
async function sample(name, bytes) {
  for (const cache of ["default", "reload"]) {
    try {
      const response = await fetch(`/data/${name}.csv`, { cache });
      const blob = response.ok && await response.blob();
      if (blob && blob.size === Number(bytes)) return blob;
    } catch {}
  }
  throw new Error(name);
}

const near = (element, start) => new IntersectionObserver((entries, observer) => {
  if (!entries.some((e) => e.isIntersecting)) return;
  observer.disconnect();
  start();
}, { rootMargin: "900px" }).observe(element);

function setBar(id, share) {
  $(`#${id}`).textContent = share === undefined ? "–" : `${percent1(share)}%`;
  $(`#${id}-bar`).style.transform = `scaleX(${share ?? 0})`;
}

// ---------- flip the coins ----------
const coinsBox = $("#coins");
if (coinsBox) {
  const coins = [...coinsBox.querySelectorAll(".coin")];
  const button = $("#flip");
  // Not `disabled`: that would throw a keyboard user off the button on every flip.
  const busy = (on) => button.setAttribute("aria-disabled", on);
  const says = $("#flip-says");
  const rounds = [];
  let engine;
  let file;
  let sent = false;
  const prepare = () => {
    if (!engine || engine.dead) { engine = new Engine(); sent = false; }
    file ??= sample("sample-windows", coinsBox.dataset.bytes).catch((e) => { file = undefined; throw e; });
    file.catch(() => {});
  };
  setTimeout(() => near(coinsBox, prepare), 1500); // let the first screen finish loading; a click gets it sooner

  const stop = (words) => {
    says.textContent = words;
    busy(false);
    $("#flip-progress").hidden = true;
  };
  const spread = (key) => {
    const all = rounds.map((r) => r[key]);
    return `${percent1(Math.min(...all))}% to ${percent1(Math.max(...all))}%`;
  };
  button.addEventListener("click", async () => {
    if (button.getAttribute("aria-disabled") === "true") return;
    busy(true); // one round at a time
    prepare();
    const mine = crypto.getRandomValues(new Uint8Array(coins.length)).map((b) => b & 1);
    setBar("flip-usual");
    setBar("flip-strict");
    coins.forEach((coin, i) => {
      coin.className = `coin ${mine[i] ? "tails" : "heads"}`;
      coin.textContent = mine[i] ? "T" : "H";
      if (!reducedMotion()) coin.animate([{ transform: "rotateX(0)" }, { transform: "rotateX(720deg)" }], { duration: 620, delay: (i % 13) * 22, easing: "cubic-bezier(0.23,1,0.32,1)", fill: "backwards" });
    });
    const tails = mine.reduce((s, c) => s + c, 0);
    const flipped = `${coins.length - tails} heads, ${tails} tails.`;
    says.textContent = `${flipped} Running both tests now…`;
    const bars = $("#flip-strict-bar").parentElement; // on a phone the scores can sit under the edge of the screen
    if (bars.getBoundingClientRect().bottom > innerHeight) bars.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "end" });
    const progress = $("#flip-progress");
    progress.hidden = false;
    progress.value = 0;
    let blob;
    try {
      blob = await file;
    } catch {
      return stop("The brain waves for this did not load. Check your connection and press the button again.");
    }
    engine.run({ kind: "flip", file: sent ? undefined : blob, coins: mine }, (news) => {
      if (news.share !== undefined) { if (news.stage === "test") progress.value = news.share; return; }
      if (!news.result) { sent = false; return stop("The test stopped working. Reload the page and try again."); }
      sent = true;
      const { shuffled, by_person } = news.result;
      rounds.push(news.result);
      setBar("flip-usual", shuffled);
      setBar("flip-strict", by_person);
      stop(rounds.length === 1
        ? `${flipped} The usual test scored ${percent1(shuffled)}% on groups that mean nothing. The strict test scored ${percent1(by_person)}%.`
        : `${flipped} Your ${rounds.length} rounds so far: usual test ${spread("shuffled")}, strict test ${spread("by_person")}.`);
      button.textContent = "Flip them again";
    });
  });
}

// ---------- check your own numbers ----------
const box = $("#check");
if (box) {
  const input = $("#file");
  const drop = $("#drop");
  const samples = [...box.querySelectorAll("[data-sample]")];
  const show = (id) => { for (const part of ["tool-empty", "tool-running", "tool-problem", "tool-result"]) $(`#${part}`).hidden = part !== id; };
  let engine;
  let turn = 0;

  const usable = (on) => {
    input.disabled = !on;
    $("#file-words").textContent = on ? "Pick a CSV file" : "Getting the checker ready…";
  };
  // The checker is loaded before a file can be picked, so picking one asks the network for nothing.
  const prepare = () => {
    if (engine && !engine.dead) return;
    usable(false);
    engine = new Engine();
    engine.ready.then(() => usable(true), () => { $("#file-words").textContent = "The checker did not load. Reload the page."; });
  };
  if (box.dataset.alone === "yes") prepare();
  else near(box, prepare);

  function problem(words) {
    $("#problem-words").textContent = words;
    show("tool-problem");
    $("#tool-problem").focus({ preventScroll: true });
    reveal();
  }
  // On a phone the answer sits under the buttons, so the page moves to it.
  function reveal() {
    const { top, bottom } = $("#tool-out").getBoundingClientRect();
    if (top < 0 || top > innerHeight * 0.45 || bottom < 120) $("#tool-out").scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
  }
  function start(name) {
    $("#running-name").textContent = name;
    $("#running-words").textContent = "Reading the file…";
    $("#running-bar").value = 0;
    show("tool-running");
    $("#cancel").focus({ preventScroll: true });
    reveal();
    return ++turn;
  }
  function run(file, name) {
    $("#running-words").textContent = "Reading the file…";
    engine.run({ kind: "check", file }, (news) => {
      if (news.share !== undefined) {
        const reading = news.stage === "read";
        $("#running-bar").value = reading ? news.share * 0.1 : 0.1 + news.share * 0.9;
        $("#running-words").textContent = reading ? "Reading the file…" : `Running the tests: ${Math.floor(news.share * 100)}% done`;
      } else if (news.result) result(news.result, name);
      else if (news.problem) problem(news.problem);
      else problem("The checker stopped working. Reload the page and try again. If it happens again, try a smaller file.");
    });
  }
  function result(r, name) {
    $("#result-name").textContent = name;
    $("#result-size").textContent = `${count(r.rows)} rows, ${count(r.people)} people, ${count(r.features)} number ${r.features === 1 ? "column" : "columns"}. Groups: “${r.labels[0]}” and “${r.labels[1]}”.`;
    $("#verdict").textContent = !r.fits ? "I can’t tell with this file." : r.leak ? "These numbers can recognize people. A shuffled test on them can’t be trusted." : "I found no strong sign of person leak in this file.";
    $("#tool-result").dataset.leak = r.fits && r.leak;
    const notes = [];
    if (r.keepEvery > 1) notes.push(`Your file has ${count(r.total)} rows. I used 1 row in every ${r.keepEvery}, ${count(r.rows)} in all, to keep this quick.`);
    if (r.header_is_numbers) notes.push("Your first row looks like numbers. I read it as column names, so it was not tested.");
    if (r.mixed < 0.5) notes.push(`In ${r.mixed === 0 ? "this file" : "most of this file"}, the usual test never had the same person in training and test, because of the row order or because people have only one row. So the scores below can’t show if it recognizes people.`);
    if (r.in_both) notes.push(`${count(r.in_both)} ${r.in_both === 1 ? "person has" : "people have"} rows in both groups. This check flips one coin per person, so it only fits files where each person is in one group.`);
    $("#result-notes").replaceChildren(...notes.map((words) => Object.assign(document.createElement("p"), { textContent: words })));
    setBar("real-usual", r.real.shuffled);
    setBar("real-strict", r.real.by_person);
    setBar("coin-usual", r.coin_flip_mean.shuffled);
    setBar("coin-strict", r.coin_flip_mean.by_person);
    const gap = Math.round((r.real.shuffled - r.real.by_person) * 100);
    const points = `${Math.abs(gap)} ${Math.abs(gap) === 1 ? "point" : "points"}`;
    $("#gap").textContent = gap === 0 ? "Less than 1 point apart." : gap > 0 ? `The usual test looks about ${points} better.` : `The strict test is about ${points} higher here.`;
    $("#guess").textContent = `Always guessing the bigger group gets ${percent1(r.bigger_group)}%.${r.real.by_person <= r.bigger_group ? " So with people kept apart, this simple model did not beat guessing." : ""}`;
    $("#who-means").hidden = !r.who.tested;
    $("#who-says").textContent = r.who.tested
      ? `From one row, it named the right person ${percent1(r.who.share)}% of the time. Guessing gets ${percent1(r.who.guess)}%.${r.who.rough ? " Some people have fewer than 5 rows, so this number is rough." : ""}`
      : "I can’t tell. This needs at least 2 rows from a person.";
    show("tool-result");
    $("#verdict").focus({ preventScroll: true });
    reveal();
  }
  function own(file) {
    if (!file || input.disabled) return;
    start(file.name);
    run(file, file.name);
  }

  input.addEventListener("change", () => { const [file] = input.files; own(file); input.value = ""; });
  const carriesFile = (event) => event.dataTransfer?.types.includes("Files");
  // A file dropped beside the box must not make the browser leave the page.
  addEventListener("dragover", (event) => { if (carriesFile(event)) { event.preventDefault(); drop.classList.toggle("over", box.contains(event.target)); } });
  addEventListener("dragleave", (event) => { if (!event.relatedTarget) drop.classList.remove("over"); });
  addEventListener("drop", (event) => {
    if (!carriesFile(event)) return;
    event.preventDefault();
    drop.classList.remove("over");
    if (box.contains(event.target)) own(event.dataTransfer.files[0]);
  });

  for (const button of samples) {
    button.addEventListener("click", async () => {
      prepare();
      engine.cancel(); // whatever ran before must not answer under this name
      const { sample: name, bytes, name: title } = button.dataset;
      const mine = start(title);
      $("#running-words").textContent = "Loading the file…";
      try {
        const [blob] = await Promise.all([sample(name, bytes), engine.ready]);
        if (mine === turn) run(blob, title);
      } catch {
        if (mine === turn) problem(engine.dead ? "The checker did not load. Reload the page and try again." : "This sample did not load. Check your connection and try again.");
      }
    });
  }
  $("#cancel").addEventListener("click", () => {
    turn++;
    engine.cancel();
    show("tool-empty");
    $("#tool-empty").textContent = "Stopped. Pick a file or a sample to start again.";
    $("#tool-empty").focus({ preventScroll: true });
  });
}
