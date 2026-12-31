'use strict';
/* Sonido sintetizado con WebAudio: no hay archivos de audio. */
const Snd = {
  ctx: null, loops: {}, muted: false,
  init() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); return; }
    try {
      const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.out = C.createGain(); this.out.gain.value = this.muted ? 0 : .8; this.out.connect(C.destination);
      const b = this.noise = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      for (const [id, type, f, q] of [['foam', 'bandpass', 900, 1.2], ['water', 'highpass', 2400, .5], ['steam', 'bandpass', 5200, .4], ['roll', 'lowpass', 340, 2], ['mask', 'bandpass', 520, 1.5]]) {
        const s = C.createBufferSource(), fl = C.createBiquadFilter(), g = C.createGain(); s.buffer = b; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(this.out); s.start(0, Math.random()); this.loops[id] = g;
      }
      this.music();
    } catch (e) { this.ctx = null; }
  },
  setMute(m) { this.muted = m; if (this.ctx) this.out.gain.value = m ? 0 : .8; },
  loop(id, v) { for (const k in this.loops) this.loops[k].gain.setTargetAtTime(k === id ? v : 0, this.ctx.currentTime, .06); },
  tone(f, d = .2, type = 'sine', v = .2, to = f, at = 0) {
    if (!this.ctx) return; const C = this.ctx, t = C.currentTime + at, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(this.out); o.start(t); o.stop(t + d + .02);
  },
  burst(f, d, v) { if (!this.ctx) return; const C = this.ctx, t = C.currentTime, s = C.createBufferSource(), l = C.createBiquadFilter(), g = C.createGain(); s.buffer = this.noise; l.type = 'lowpass'; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(120, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(l).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + d); },
  pop(r = 12) { const k = clamp(12 / r, .5, 2.2); this.tone(260 * k, .13 / Math.sqrt(k), 'sine', .5, 900 * k); this.burst(3000, .16 / k, .35); },
  tick2() { this.tone(rnd(1500, 1100), .05, 'sine', .22, 2200); this.burst(5200, .04, .12); },
  ooze() { this.tone(rnd(190, 120), .16, 'triangle', .16, rnd(420, 260)); this.burst(900, .14, .14); },
  rip() { this.burst(9000, .3, .7); this.tone(500, .22, 'sawtooth', .08, 1500); },
  squish() { this.tone(180, .2, 'triangle', .3, 420); this.burst(1400, .22, .25); },
  pluck() { this.tone(1400, .08, 'triangle', .3, 500); },
  bad() { this.tone(220, .3, 'sawtooth', .13, 110); },
  tick() { this.tone(660, .05, 'sine', .1); },
  good() { [660, 880].forEach((f, i) => this.tone(f, .22, 'sine', .16, f, i * .08)); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, .6, 'triangle', .17, f, i * .11)); },
  music() {
    const S = [262, 294, 330, 392, 440, 523, 587, 659]; let i = 3;
    const step = () => { if (!document.hidden && !this.quiet && this.ctx.state === 'running') { i = Math.max(0, Math.min(7, i + Math.floor(Math.random() * 5) - 2)); this.tone(S[i], 1.5, 'sine', .035); if (Math.random() < .4) this.tone(S[i % 4] / 2, 2.4, 'triangle', .03); } setTimeout(step, 420 + Math.floor(Math.random() * 3) * 210); }; step();
  },
};
const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} };
