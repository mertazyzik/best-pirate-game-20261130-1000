// Synthesised WebAudio sounds only — no audio files. Every effect is built
// from oscillators and filtered noise, unlocked on the first user gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._unlocked = false;
  }

  unlock() {
    if (this._unlocked) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this._unlocked = true;
    } catch { /* audio stays off; the game must never die for sound */ }
  }

  toggleMute() { this.muted = !this.muted; return this.muted; }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g).connect(this.ctx.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch { /* ignore */ }
  }

  _noise(dur, vol, filterFreq, type = 'lowpass') {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = type; f.frequency.value = filterFreq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(f).connect(g).connect(this.ctx.destination);
      src.start(t0);
    } catch { /* ignore */ }
  }

  fire() { this._noise(0.45, 0.5, 420); this._tone(90, 0.35, 'sine', 0.5, 40); }
  enemyFire() { this._noise(0.4, 0.3, 300); this._tone(70, 0.3, 'sine', 0.3, 35); }
  splash() { this._noise(0.3, 0.22, 1400, 'highpass'); }
  hit() { this._tone(160, 0.18, 'square', 0.25, 60); this._noise(0.15, 0.25, 900); }
  coin() { this._tone(880, 0.09, 'sine', 0.22); setTimeout(() => this._tone(1318, 0.14, 'sine', 0.22), 90); }
  sink() { this._noise(0.9, 0.4, 500); this._tone(220, 0.8, 'sine', 0.3, 40); }
  bell() { this._tone(660, 0.5, 'sine', 0.2); setTimeout(() => this._tone(880, 0.6, 'sine', 0.2), 180); }
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this._tone(f, 0.35, 'triangle', 0.25), i * 140)); }
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this._tone(f, 0.4, 'triangle', 0.22), i * 160)); }
  click() { this._tone(1200, 0.05, 'sine', 0.15); }
}
