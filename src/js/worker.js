// Runs the engine off the page, so the page never freezes. It never asks the network for anything.
import { readTable, check, flip, FileProblem } from "./engine.js";

let current = 0;
class Stopped extends Error {}
let coinTable; // the sample behind "Flip the coins", read once

onmessage = async ({ data }) => {
  const { job, kind, file, coins } = data;
  current = job; // a new job, or a cancel, stops the one that is running
  if (kind === "cancel") return;
  const tell = (message) => { if (job === current) postMessage({ job, ...message }); };
  const pause = (stage) => async (share) => {
    tell({ stage, share });
    await new Promise((r) => setTimeout(r)); // lets a cancel message in
    if (job !== current) throw new Stopped();
  };
  try {
    if (kind === "flip") {
      if (file) coinTable = await readTable(file, pause("read"));
      tell({ result: await flip(coinTable, coins, pause("test")) });
    } else {
      tell({ result: await check(await readTable(file, pause("read")), pause("test")) });
    }
  } catch (error) {
    if (error instanceof Stopped) return;
    if (error instanceof FileProblem) return tell({ problem: error.message });
    if (error instanceof DOMException) return tell({ problem: "Your browser could not read this. Pick one CSV file, not a folder. If the file is open or was moved, pick it again." });
    tell({ broken: true });
  }
};
postMessage({ ready: true });
