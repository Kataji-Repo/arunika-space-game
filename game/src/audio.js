// ARUNIKA: synthesised sound. One clear job: every sound effect the game makes, built from
// WebAudio oscillators and filtered noise — no audio files, no network, nothing licensed.
// The context is created lazily on the first player gesture, so the page never auto-plays.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.thrustNodes = null;
  }

  /** Create the context on a user gesture. Safe to call repeatedly. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) this.stopThrust();
  }

  _tone({ type = 'sine', from = 440, to = null, duration = 0.2, volume = 0.15, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + duration);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  _noise({ duration = 0.3, volume = 0.2, frequency = 1200, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    source.connect(filter).connect(gain).connect(this.ctx.destination);
    source.start(t0);
  }

  /** Looping thrust rumble, held while the ship burns. */
  startThrust() {
    if (!this.ctx || this.muted || this.thrustNodes) return;
    const length = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.09, this.ctx.currentTime + 0.08);
    source.connect(filter).connect(gain).connect(this.ctx.destination);
    source.start();
    this.thrustNodes = { source, gain };
  }

  stopThrust() {
    if (!this.thrustNodes || !this.ctx) return;
    const { source, gain } = this.thrustNodes;
    this.thrustNodes = null;
    gain.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.08);
    setTimeout(() => {
      try { source.stop(); } catch { /* already stopped */ }
    }, 120);
  }

  laser() {
    this._tone({ type: 'square', from: 880, to: 220, duration: 0.12, volume: 0.08 });
  }

  pickup() {
    this._tone({ type: 'sine', from: 660, duration: 0.09, volume: 0.12 });
    this._tone({ type: 'sine', from: 990, duration: 0.12, volume: 0.1, when: 0.07 });
  }

  /** A warm two-note chime when a world is scanned. */
  discovery() {
    this._tone({ type: 'triangle', from: 523, duration: 0.25, volume: 0.14 });
    this._tone({ type: 'triangle', from: 784, duration: 0.35, volume: 0.12, when: 0.12 });
  }

  /** A rising fanfare when an ancient artefact is recovered. */
  artefact() {
    const notes = [392, 523, 659, 784];
    notes.forEach((note, i) => {
      this._tone({ type: 'triangle', from: note, duration: 0.4, volume: 0.14, when: i * 0.13 });
    });
  }

  explosion() {
    this._noise({ duration: 0.35, volume: 0.22, frequency: 900 });
    this._tone({ type: 'sine', from: 160, to: 40, duration: 0.3, volume: 0.18 });
  }

  dock() {
    this._tone({ type: 'sine', from: 440, duration: 0.15, volume: 0.12 });
    this._tone({ type: 'sine', from: 587, duration: 0.2, volume: 0.12, when: 0.1 });
  }

  hit() {
    this._tone({ type: 'sawtooth', from: 200, to: 70, duration: 0.18, volume: 0.12 });
  }
}
