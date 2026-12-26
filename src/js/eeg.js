// Pure functions: no page access, so the tests can run them in Node.
export const CHANNELS = 19;
export const SAMPLES = 1000;
export const HZ = 100;
export const CLIP_BYTES = CHANNELS * SAMPLES * 2;

/** One clip: int16 little-endian, channel after channel, 0.1 microvolt per step. Returns microvolts. */
export function decodeClip(buffer, byteOffset = 0) {
  if (buffer.byteLength - byteOffset < CLIP_BYTES) throw new Error("This recording is incomplete.");
  const view = new DataView(buffer, byteOffset, CLIP_BYTES);
  return Array.from({ length: CHANNELS }, (_, c) => {
    const channel = new Float32Array(SAMPLES);
    for (let i = 0; i < SAMPLES; i++) channel[i] = view.getInt16((c * SAMPLES + i) * 2, true) / 10;
    return channel;
  });
}

// Welch's method, set up like the model's own features: 2-second pieces,
// half overlapping, each with its average removed and a Hann window.
const SEG = 2 * HZ;
const HOP = SEG / 2;
const HANN = Float64Array.from({ length: SEG }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SEG));
const COS = Float64Array.from({ length: SEG }, (_, i) => Math.cos((2 * Math.PI * i) / SEG));
const SIN = Float64Array.from({ length: SEG }, (_, i) => Math.sin((2 * Math.PI * i) / SEG));
const FIRST_BIN = 1; // 0.5 Hz (bins are half a hertz apart)
const LAST_BIN = 90; // 45 Hz

/** Power in each half-hertz bin from 0.5 to 45 Hz. Index = bin number. */
export function spectrum(channel) {
  const power = new Float64Array(LAST_BIN + 1);
  const piece = new Float64Array(SEG);
  for (let start = 0; start + SEG <= channel.length; start += HOP) {
    let mean = 0;
    for (let i = 0; i < SEG; i++) mean += channel[start + i];
    mean /= SEG;
    for (let i = 0; i < SEG; i++) piece[i] = (channel[start + i] - mean) * HANN[i];
    for (let k = FIRST_BIN; k <= LAST_BIN; k++) {
      let re = 0;
      let im = 0;
      for (let i = 0, j = 0; i < SEG; i++, j = (j + k) % SEG) {
        re += piece[i] * COS[j];
        im -= piece[i] * SIN[j];
      }
      power[k] += re * re + im * im;
    }
  }
  return power;
}

function sumBins(power, fromHz, toHz) {
  let total = 0;
  for (let k = fromHz * 2; k < toHz * 2; k++) total += power[k];
  return total;
}

/** Slow (theta, 4-8 Hz) share divided by faster (alpha, 8-13 Hz) share, each averaged over the channels. */
export function thetaAlphaRatio(channels) {
  let theta = 0;
  let alpha = 0;
  for (const channel of channels) {
    const power = spectrum(channel);
    let all = 0;
    for (let k = FIRST_BIN; k <= LAST_BIN; k++) all += power[k];
    if (all === 0) continue;
    theta += sumBins(power, 4, 8) / all;
    alpha += sumBins(power, 8, 13) / all;
  }
  return alpha === 0 ? Infinity : theta / alpha;
}

/** 0.9987 -> "99.9%". Never rounds up to 100% or down to 0%. */
export function percent(p) {
  if (p > 0.999) return "more than 99.9%";
  if (p < 0.001) return "less than 0.1%";
  return p > 0.99 || p < 0.01 ? `${(p * 100).toFixed(1)}%` : `${Math.round(p * 100)}%`;
}

export const isWrong = (person) => person.call !== "cant_tell" && person.call !== person.group;

/**
 * Where each dot sits: columns run from 0% to 100%, split into three zones so a dot can never
 * land in the wrong zone. A full column pushes its next dot one column inward.
 */
export function layoutDots(people, zones, cap) {
  const spots = new Map();
  const [left, middle, right] = zones;
  const plan = [
    { from: 0, to: 0.35, first: 0, count: left, edge: "low", call: "healthy" },
    { from: 0.35, to: 0.65, first: left, count: middle, edge: "low", call: "cant_tell" },
    { from: 0.65, to: 1, first: left + middle, count: right, edge: "high", call: "alzheimers" },
  ];
  for (const zone of plan) {
    const heights = new Array(zone.count).fill(0);
    const inZone = people.filter((p) => p.call === zone.call);
    const high = zone.edge === "high";
    inZone.sort((a, b) => (high ? b.p_alz - a.p_alz : a.p_alz - b.p_alz) || a.id.localeCompare(b.id));
    let last = high ? zone.count - 1 : 0;
    for (const person of inZone) {
      const natural = Math.min(zone.count - 1, Math.max(0, Math.floor(((person.p_alz - zone.from) / (zone.to - zone.from)) * zone.count)));
      let col = high ? Math.min(natural, last) : Math.max(natural, last);
      const step = high ? -1 : 1;
      while (heights[col] >= cap && heights[col + step] !== undefined) col += step;
      spots.set(person.id, { col: zone.first + col, row: heights[col]++ });
      last = col;
    }
  }
  return spots;
}
