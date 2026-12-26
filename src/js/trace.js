import { CHANNELS, SAMPLES, HZ } from "./eeg.js";

// Where the 19 wires sit, looking down at the head, nose up (the standard 10-20 layout).
const SPOTS = {
  Fp1: [-0.28, -0.86], Fp2: [0.28, -0.86], F7: [-0.73, -0.53], F3: [-0.38, -0.47], Fz: [0, -0.45], F4: [0.38, -0.47], F8: [0.73, -0.53],
  T3: [-0.9, 0], C3: [-0.45, 0], Cz: [0, 0], C4: [0.45, 0], T4: [0.9, 0],
  T5: [-0.73, 0.53], P3: [-0.38, 0.47], Pz: [0, 0.45], P4: [0.38, 0.47], T6: [0.73, 0.53], O1: [-0.28, 0.86], O2: [0.28, 0.86],
};
const NAMES = ["Fp1", "Fp2", "F3", "F4", "C3", "C4", "P3", "P4", "O1", "O2", "F7", "F8", "T3", "T4", "T5", "T6", "Fz", "Cz", "Pz"];
// Lines run from the front of the head (top) to the back (bottom), so the wires barely cross.
const ORDER = Object.keys(SPOTS).sort((a, b) => SPOTS[a][1] - SPOTS[b][1] || SPOTS[b][0] - SPOTS[a][0]).map((n) => NAMES.indexOf(n));
const MICROVOLTS_PER_ROW = 78; // the first screen on a phone uses 110, its rows are closer
const GAP = 16; // blank strip in front of the pen, in samples

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Draws one recording like a monitor: a quick draw-in, then the pen sweeps again in real time. */
export class Trace {
  constructor(canvas, { head = false, color, wire, onPlayChange = () => {} }) {
    Object.assign(this, { canvas, head, color, wire, onPlayChange });
    this.ctx = canvas.getContext("2d");
    this.pen = 0;
    this.playing = !reducedMotion();
    this.visible = false;
    this.quick = 0;
    this.frame = this.frame.bind(this);
    new ResizeObserver(() => this.resize()).observe(canvas);
    new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      this.wake();
    }).observe(canvas);
    document.addEventListener("visibilitychange", () => this.wake());
  }

  show(channels, color = this.color) {
    this.channels = channels;
    this.means = channels.map((c) => c.reduce((s, v) => s + v, 0) / SAMPLES);
    this.color = color;
    this.resize(true);
    if (!this.playing) return this.drawAll();
    this.startQuick();
  }

  /** Empty screen, so one person's waves never sit under another person's name. */
  clear() {
    this.channels = undefined;
    this.ctx.clearRect(this.left ?? 0, 0, this.w ?? 0, this.h ?? 0);
  }

  /** Same waves, new color, swept in from the left. */
  recolor(color) {
    this.color = color;
    if (!this.channels) return;
    if (!this.playing) return this.drawAll();
    this.startQuick();
  }

  startQuick() {
    this.pen = 0;
    this.quick = this.head ? 2200 : 1300; // milliseconds for the first pass
    this.last = 0;
    this.wake();
  }

  setPlaying(on) {
    this.playing = on;
    if (!on) this.drawAll();
    this.onPlayChange(on);
    this.last = 0;
    this.wake();
  }

  wake() {
    if (this.request || !this.playing || !this.visible || !this.channels || document.hidden) return;
    this.last = 0;
    this.request = requestAnimationFrame(this.frame);
  }

  resize(force = false) {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    if (!force && w === this.w && h === this.h) return;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    Object.assign(this, { w, h });
    this.canvas.width = Math.round(w * scale);
    this.canvas.height = Math.round(h * scale);
    this.ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const small = w < 700;
    this.radius = this.head ? Math.min(h * 0.36, small ? 46 : 150) : 0;
    this.left = this.head ? this.radius * 2 + (small ? 62 : 190) : 0;
    this.lineWidth = small ? 1.1 : 1.35;
    this.microvolts = small && this.head ? 110 : MICROVOLTS_PER_ROW;
    this.top = h * 0.08;
    this.row = (h * 0.84) / (CHANNELS - 1);
    if (this.head) this.drawHead(small);
    if (this.channels && !force) this.drawAll();
  }

  x(sample) {
    return this.left + (sample / (SAMPLES - 1)) * (this.w - this.left);
  }

  y(row, channel, sample) {
    return this.top + row * this.row - ((this.channels[channel][sample] - this.means[channel]) / this.microvolts) * this.row;
  }

  segment(from, to) {
    const { ctx } = this;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = this.lineWidth;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ORDER.forEach((channel, row) => {
      ctx.moveTo(this.x(from), this.y(row, channel, from));
      for (let s = from + 1; s <= to; s++) ctx.lineTo(this.x(s), this.y(row, channel, s));
    });
    ctx.stroke();
  }

  drawAll() {
    if (!this.channels || !this.w) return;
    this.ctx.clearRect(this.left, 0, this.w, this.h);
    this.segment(0, SAMPLES - 1);
  }

  frame(now) {
    this.request = 0;
    if (!this.channels || !this.playing || !this.visible || document.hidden) return;
    const elapsed = this.last ? Math.min(100, now - this.last) : 16;
    this.last = now;
    const speed = this.quick ? SAMPLES / this.quick : HZ / 1000;
    const from = Math.floor(this.pen);
    this.pen = Math.min(SAMPLES - 1, this.pen + elapsed * speed);
    const to = Math.floor(this.pen);
    if (to > from) {
      const x0 = this.x(from) + (from ? this.lineWidth : 0);
      this.ctx.clearRect(x0, 0, this.x(Math.min(SAMPLES, to + GAP)) - x0 + 1, this.h);
      this.segment(from, to);
    }
    if (this.pen >= SAMPLES - 1) {
      this.pen = 0;
      this.quick = 0;
    }
    this.request = requestAnimationFrame(this.frame);
  }

  drawHead(small) {
    const { ctx, radius: r } = this;
    const cx = r + (small ? 18 : 64);
    const cy = this.top + this.row * 9;
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.strokeStyle = this.wire;
    ctx.lineWidth = small ? 1.5 : 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 1.12, 0, 0, Math.PI * 2);
    ctx.moveTo(cx - r * 0.16, cy - r * 1.1);
    ctx.lineTo(cx, cy - r * 1.27);
    ctx.lineTo(cx + r * 0.16, cy - r * 1.1);
    ctx.stroke();
    ctx.lineWidth = small ? 0.8 : 1.2;
    ORDER.forEach((channel, row) => {
      const [sx, sy] = SPOTS[NAMES[channel]];
      const x = cx + sx * r * 0.92;
      const y = cy + sy * r * 1.02;
      const end = this.top + row * this.row;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(cx + r * 1.25, y, cx + r * 1.1, end, this.left, end);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(x, y, small ? 2.2 : 5, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}
