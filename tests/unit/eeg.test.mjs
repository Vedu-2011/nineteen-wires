import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { decodeClip, thetaAlphaRatio, percent, layoutDots, CLIP_BYTES } from "../../src/js/eeg.js";

const DATA = new URL("../../data/", import.meta.url);
const people = JSON.parse(readFileSync(new URL("people.json", DATA))).people;
const clip = (id) => {
  const b = readFileSync(new URL(`clips/${id}.bin`, DATA));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const sine = (hz) => Array.from({ length: 19 }, () => Float32Array.from({ length: 1000 }, (_, i) => 20 * Math.sin((2 * Math.PI * hz * i) / 100)));

test("decoder: first 5 samples of sub-001 channel 1 match a plain byte read, and Python's", () => {
  const raw = readFileSync(new URL("clips/sub-001.bin", DATA));
  const plain = [0, 1, 2, 3, 4].map((i) => raw.readInt16LE(i * 2));
  assert.deepEqual(plain, [165, 371, 330, 360, 332]); // struct.unpack('<19000h') in Python gives the same
  const first = decodeClip(clip("sub-001"))[0];
  plain.forEach((v, i) => assert.ok(Math.abs(first[i] - v / 10) < 1e-4));
});

test("decoder: channel 2 starts 1,000 samples in", () => {
  const second = decodeClip(clip("sub-001"))[1];
  [146, 351, 324, 318, 312].forEach((v, i) => assert.ok(Math.abs(second[i] - v / 10) < 1e-4));
});

test("decoder: every one of the 88 clips is whole, and a short one is refused", () => {
  assert.equal(readdirSync(new URL("clips/", DATA)).length, 88);
  for (const p of people) assert.equal(clip(p.id).byteLength, CLIP_BYTES);
  assert.throws(() => decodeClip(new ArrayBuffer(100)), /incomplete/);
});

test("slow-wave meter: 6 Hz is high, 10 Hz is low", () => {
  assert.ok(thetaAlphaRatio(sine(6)) > 100);
  assert.ok(thetaAlphaRatio(sine(10)) < 0.01);
});

test("slow-wave meter: matches SciPy's welch (hann, 2 s pieces) on real clips", () => {
  // scipy.signal.welch(d, fs=100, nperseg=200), shares of 0.5-45 Hz, run Dec 26 2026
  const scipy = { "sub-001": 3.3302, "sub-037": 2.7695, "sub-039": 0.3626, "sub-085": 4.699, "sub-086": 2.3641 };
  for (const [id, want] of Object.entries(scipy)) assert.ok(Math.abs(thetaAlphaRatio(decodeClip(clip(id))) - want) < 0.001, id);
});

test("percent never claims 100% or 0%", () => {
  assert.equal(percent(0.9987), "99.9%");
  assert.equal(percent(1), "more than 99.9%");
  assert.equal(percent(0.0002), "less than 0.1%");
  assert.equal(percent(0.6406), "64%");
});

for (const [name, zones, cap] of [["wide", [10, 9, 10], 8], ["phone", [5, 4, 5], 8]]) {
  test(`dots (${name}): everyone has their own spot, in the zone that matches the AI's answer, in order`, () => {
    for (const group of ["alzheimers", "healthy", "ftd"]) {
      const list = people.filter((p) => p.group === group);
      const spots = layoutDots(list, zones, cap);
      assert.equal(spots.size, list.length);
      assert.equal(new Set([...spots.values()].map((s) => `${s.col}:${s.row}`)).size, list.length);
      for (const p of list) {
        const { col, row } = spots.get(p.id);
        const zone = col < zones[0] ? "healthy" : col < zones[0] + zones[1] ? "cant_tell" : "alzheimers";
        assert.equal(zone, p.call);
        assert.ok(row < cap);
        for (const q of list) if (q.p_alz > p.p_alz) assert.ok(spots.get(q.id).col >= col);
      }
    }
  });
}
