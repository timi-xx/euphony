/* ------------------------------------------------------------------
   Sound engine.
   Tracks with a `src` (or a file the listener added) play through an
   <audio> element. Everything else is composed live with Web Audio:
   the same seed always gives the same tune, so seeking works.
------------------------------------------------------------------- */
(function () {
  "use strict";
  const BPM = { pop: 104, hiphop: 84, rock: 126, edm: 124, jazz: 108, classical: 76 };
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
  const PROG = [[0, 5, 2, 6], [0, 3, 4, 3], [5, 3, 0, 4], [0, 4, 5, 3], [0, 2, 3, 4]];
  const FREQS = [60, 230, 910, 3600, 14000];
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  class Engine extends EventTarget {
    constructor() { super(); this.track = null; this.playing = false; this.offset = 0; this.duration = 0; this.vol = .8; this.eq = [0, 0, 0, 0, 0]; this.token = 0; }
    emit(n) { this.dispatchEvent(new Event(n)); }

    boot() {
      if (this.ctx) return;
      const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.input = c.createGain();
      this.bands = FREQS.map((f, i) => { const b = c.createBiquadFilter(); b.type = i === 0 ? "lowshelf" : i === 4 ? "highshelf" : "peaking"; b.frequency.value = f; b.Q.value = .9; b.gain.value = this.eq[i]; return b; });
      const comp = c.createDynamicsCompressor(); this.master = c.createGain(); this.master.gain.value = this.vol ** 2;
      this.meter = c.createAnalyser(); this.meter.fftSize = 256; this.meter.smoothingTimeConstant = .8;
      [this.input, ...this.bands, comp, this.meter, this.master, c.destination].reduce((a, b) => (a.connect(b), b));
      const n = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }

    /* --- public controls --- */
    load(track, at = 0, src = track.src) {
      this.halt(); this.track = track; this.offset = at; this.duration = track.dur; this.token++;
      if (this.el) { this.el.pause(); this.el.removeAttribute("src"); }
      this.file = src || null;
      if (src) {
        if (!this.el) {
          this.el = new Audio();
          this.el.addEventListener("ended", () => this.file && this.finish());
          this.el.addEventListener("loadedmetadata", () => { if (isFinite(this.el.duration)) { this.duration = this.el.duration; this.emit("state"); } });
          this.el.addEventListener("error", () => { if (this.file && this.el.getAttribute("src")) { this.playing = false; this.emit("error"); this.emit("state"); } });
        }
        this.el.src = src; this.el.currentTime = at;
      } else this.compose(track);
      this.emit("state");
    }
    async play() {
      if (!this.track || this.playing) return;
      const mine = ++this.token; this.boot(); this.playing = true; this.emit("state");
      if (this.ctx.state !== "running") await this.ctx.resume();
      if (mine !== this.token) return;
      if (this.file) {
        if (!this.node) { this.node = this.ctx.createMediaElementSource(this.el); this.node.connect(this.input); }
        try { await this.el.play(); } catch (e) { if (mine === this.token) { this.playing = false; this.emit("state"); } }
      } else this.run();
    }
    pause() { const t = this.time; this.token++; this.halt(); this.offset = t; if (this.el && this.file) this.el.pause(); this.emit("state"); }
    toggle() { this.playing ? this.pause() : this.play(); }
    seek(t) {
      t = Math.max(0, Math.min(t, this.duration - .25));
      if (this.file) { this.el.currentTime = t; this.offset = t; }
      else { const was = this.playing; this.halt(); this.offset = t; if (was) { this.playing = true; this.run(); } }
      this.emit("state");
    }
    get time() {
      if (this.file && this.el) return this.el.currentTime || (this.playing ? 0 : this.offset);
      return this.playing && this.began != null ? Math.max(this.offset, Math.min(this.duration, this.offset + this.ctx.currentTime - this.began)) : this.offset;
    }
    setVolume(v) { this.vol = v; if (this.master) this.master.gain.setTargetAtTime(v * v, this.ctx.currentTime, .02); }
    setEq(i, db) { this.eq[i] = db; if (this.bands) this.bands[i].gain.setTargetAtTime(db, this.ctx.currentTime, .03); }
    levels(n) {
      if (!this.meter || !this.playing) return new Array(n).fill(0);
      const d = this.buf || (this.buf = new Uint8Array(this.meter.frequencyBinCount)); this.meter.getByteFrequencyData(d);
      return Array.from({ length: n }, (_, i) => d[Math.floor((i / n) ** 1.6 * 84) + 1] / 255);
    }
    finish() { this.halt(); this.offset = 0; this.emit("ended"); }
    halt() {
      this.playing = false; this.began = null; clearInterval(this.timer);
      if (this.bus) { const b = this.bus, t = this.ctx.currentTime; b.gain.cancelScheduledValues(t); b.gain.setValueAtTime(b.gain.value, t); b.gain.linearRampToValueAtTime(0, t + .04); setTimeout(() => b.disconnect(), 90); this.bus = null; }
    }

    /* --- composer --- */
    compose(t) {
      const r = rng(t.seed), pick = a => a[Math.floor(r() * a.length)];
      const minor = t.genre === "hiphop" || r() < .45;
      const s = this.song = { bpm: BPM[t.genre] + Math.floor(r() * 9) - 4, scale: minor ? MIN : MAJ, root: 110 * 2 ** (Math.floor(r() * 8) / 12), prog: pick(PROG), prog2: pick(PROG), tune: [], g: t.genre };
      let deg = pick([0, 2, 4]);
      for (let i = 0; i < 64; i++) { // a four-bar melody that walks by small steps
        const on = r() < (i % 4 === 0 ? .72 : i % 2 === 0 ? .4 : .08);
        if (on) { deg += pick([-2, -1, -1, 0, 1, 1, 2]); if (deg > 8) deg -= 3; if (deg < -2) deg += 3; }
        s.tune.push(on ? { d: deg, len: pick([1, 2, 2, 3]) } : null);
      }
      s.step = 60 / s.bpm / 4;
    }
    run() {
      const c = this.ctx; this.bus = c.createGain(); this.bus.connect(this.input); this.began = c.currentTime + .06;
      const s = this.song; let i = Math.ceil(this.offset / s.step - 1e-6);
      const pump = () => {
        const until = this.offset + (c.currentTime - this.began) + 1.5;
        while (i * s.step < until && i * s.step < this.duration - .4) { this.beat(i, this.began + i * s.step - this.offset); i++; }
        if (this.time >= this.duration - .05) this.finish();
      };
      pump(); this.timer = setInterval(pump, 180);
    }
    hz(d, o = 0) { const s = this.song; return s.root * 2 ** ((s.scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)) / 12 + o); }
    tone(type, f, t, len, vol, { a = .008, cut = 0, bend = 0, det = 0 } = {}) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det;
      if (bend) o.frequency.exponentialRampToValueAtTime(bend, t + len * .4);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + Math.max(len, a + .03));
      let out = g; if (cut) { out = c.createBiquadFilter(); out.type = "lowpass"; out.frequency.value = cut; g.connect(out); }
      o.connect(g); out.connect(this.bus); o.start(t); o.stop(t + Math.max(len, a + .03) + .02);
    }
    hit(t, len, vol, cut, type = "highpass") {
      const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.noise; f.type = type; f.frequency.value = cut;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); n.connect(f); f.connect(g); g.connect(this.bus); n.start(t, (t * 7) % .5); n.stop(t + len + .02);
    }
    kick(t, v = .7) { this.tone("sine", 140, t, .32, v, { a: .003, bend: 42 }); }
    snare(t, v = .3) { this.hit(t, .19, v, 1500); this.tone("triangle", 190, t, .1, v * .7, { a: .002, bend: 120 }); }

    beat(i, t) {
      const s = this.song, bar = Math.floor(i / 16), p = i % 16, bars = this.duration / (s.step * 16), part = Math.floor(bar / 8) % 4;
      const intro = bar < 4, outro = bar > bars - 5, soft = intro || outro || part === 3;
      const ch = (part === 2 ? s.prog2 : s.prog)[bar % 4], n = s.tune[i % 64], L = s.step, swing = s.g === "jazz" && p % 4 === 2 ? L * .6 : 0; t += swing;
      const chord = (ext = 0) => ext ? [ch, ch + 2, ch + 4, ch + 6] : [ch, ch + 2, ch + 4];
      switch (s.g) {
        case "pop":
          if (p % 8 === 0) chord().forEach((d, k) => this.tone("triangle", this.hz(d, 1), t + k * .012, L * 8, .12, { a: .02, cut: 1900 }));
          if (p % 4 === 2) chord().forEach(d => this.tone("sine", this.hz(d, 2), t, L * 2, .04));
          if (!intro && [0, 6, 8, 14].includes(p)) this.tone("sawtooth", this.hz(ch, -1), t, L * 2.4, .2, { cut: 420 });
          if (!soft) { if (p % 8 === 0 || p === 10) this.kick(t, .6); if (p % 8 === 4) this.snare(t, .22); if (p % 2 === 0) this.hit(t, .04, .07, 8000); }
          if (n && !intro) this.tone("triangle", this.hz(n.d, 2), t, L * n.len * 1.7, .15, { a: .015 });
          break;
        case "hiphop":
          if (p === 0 || p === 6) chord(1).forEach(d => this.tone("triangle", this.hz(d, 1), t, L * 7, .075, { a: .03, cut: 1100 }));
          if (!intro && [0, 7, 10].includes(p)) this.tone("sine", this.hz(ch, -1), t, L * 5, .5, { a: .005 });
          if (!soft) { if ([0, 7, 10].includes(p)) this.kick(t, .6); if (p === 4 || p === 12) this.snare(t, .3); this.hit(t, .03, p % 2 ? .035 : .075, 9000); if (bar % 4 === 3 && p > 12) this.hit(t + L / 2, .03, .06, 9000); }
          if (n && p % 2 === 0) this.tone("sine", this.hz(n.d, 2), t, L * 4, .12, { a: .004 });
          break;
        case "rock":
          if (p % 2 === 0 && !(soft && p % 8)) [ch, ch + 4, ch + 7].forEach((d, k) => this.tone("sawtooth", this.hz(d), t, L * (soft ? 9 : 1.9), .11, { cut: soft ? 900 : 1700, det: k * 6 - 6 }));
          if (p % 2 === 0 && !intro) this.tone("square", this.hz(ch, -1), t, L * 1.8, .11, { cut: 500 });
          if (!soft) { if (p === 0 || p === 8 || p === 10) this.kick(t, .7); if (p === 4 || p === 12) this.snare(t, .36); if (p % 2 === 0) this.hit(t, .06, .08, 7000); if (p === 0 && bar % 8 === 0) this.hit(t, 1.1, .2, 5000); }
          if (n && !intro && p % 2 === 0) this.tone("sawtooth", this.hz(n.d, 1), t, L * n.len * 2, .09, { a: .012, cut: 2600 });
          break;
        case "edm":
          if (p % 16 === 0) chord().forEach(d => [-9, 9].forEach(x => this.tone("sawtooth", this.hz(d, 1), t, L * 16, .05, { a: .08, cut: soft ? 800 : 1700, det: x })));
          if (p % 2 === 0) this.tone("square", this.hz(ch + [0, 2, 4, 7, 4, 2, 4, 7][p / 2], 2), t, L * 1.5, .05, { cut: 2600 });
          if (!intro && p % 4 === 2) this.tone("sawtooth", this.hz(ch, -1), t, L * 1.8, .3, { cut: 520 });
          if (!soft) { if (p % 4 === 0) this.kick(t, .8); if (p % 8 === 4) this.snare(t, .18); if (p % 4 === 2) this.hit(t, .07, .13, 8000); }
          if (soft && bar % 8 === 7) this.hit(t, .05, .02 + p * .008, 3000);
          if (n && !soft) this.tone("sawtooth", this.hz(n.d, 2), t, L * n.len, .055, { cut: 3400 });
          break;
        case "jazz": {
          if (p === 0 || p === 10) chord(1).forEach((d, k) => this.tone("triangle", this.hz(d, 1), t + k * .009, L * 5, .085, { a: .006, cut: 1500 }));
          if (p % 4 === 0) this.tone("triangle", this.hz(ch + [0, 2, 4, 5][p / 4], -1), t, L * 3.8, .36, { cut: 650 });
          if (!intro && (p % 4 === 0 || p % 8 === 6)) this.hit(t, .16, .045, 7500);
          if (!soft && p % 8 === 4) this.hit(t, .05, .06, 5000);
          if (n && !intro) this.tone("triangle", this.hz(n.d, 2), t, L * n.len * 2, .15, { a: .02, cut: 2400 });
          break; }
        default: {
          const a = [0, 4, 7, 9, 11, 9, 7, 4];
          if (p % 2 === 0) this.tone("triangle", this.hz(ch + a[p / 2], 0), t, L * 7, .15, { a: .005, cut: 1800 });
          if (p === 0 && !intro) chord().forEach(d => this.tone("sawtooth", this.hz(d, 1), t, L * 18, .022, { a: .7, cut: 1300 }));
          if (n && p % 2 === 0) { this.tone("triangle", this.hz(n.d, 2), t, L * 8, .17, { a: .005 }); this.tone("sine", this.hz(n.d, 3), t, L * 4, .035); }
        }
      }
    }
  }
  window.Engine = Engine; window.EQ_FREQS = FREQS;
})();
