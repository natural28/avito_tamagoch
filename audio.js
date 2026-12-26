// Retro 8-bit Web Audio API Chiptune Synthesizer (zero external audio files!)
class RetroAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freq, duration = 0.08, type = 'square', volume = 0.08, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  click() {
    this.tone(880, 0.045, 'square', 0.06);
  }

  confirm() {
    this.tone(660, 0.05, 'square', 0.07, 0);
    this.tone(990, 0.08, 'square', 0.07, 0.055);
  }

  cancel() {
    this.tone(440, 0.05, 'square', 0.06, 0);
    this.tone(290, 0.08, 'square', 0.06, 0.055);
  }

  meow() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.linearRampToValueAtTime(780, now + 0.09);
    osc.frequency.linearRampToValueAtTime(430, now + 0.24);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  coin() {
    this.tone(988, 0.07, 'square', 0.07, 0);
    this.tone(1319, 0.18, 'square', 0.07, 0.07);
  }

  eat() {
    this.tone(320, 0.05, 'square', 0.06, 0);
    this.tone(440, 0.05, 'square', 0.06, 0.08);
    this.tone(360, 0.05, 'square', 0.06, 0.16);
    this.tone(520, 0.08, 'square', 0.06, 0.24);
  }

  angry() {
    this.tone(180, 0.09, 'sawtooth', 0.08, 0);
    this.tone(145, 0.12, 'sawtooth', 0.08, 0.1);
    this.tone(110, 0.16, 'sawtooth', 0.08, 0.22);
  }

  prank() {
    // Cheeky laugh arpeggio
    [523, 659, 784, 659, 1046].forEach((f, i) => {
      this.tone(f, 0.07, 'square', 0.07, i * 0.065);
    });
  }

  fakeDeath() {
    [392, 370, 349, 311].forEach((f, i) => {
      this.tone(f, 0.18, 'triangle', 0.09, i * 0.18);
    });
  }

  notify() {
    this.tone(784, 0.07, 'sine', 0.09, 0);
    this.tone(1046, 0.12, 'sine', 0.09, 0.08);
  }

  fanfare() {
    const notes = [523, 659, 784, 1046, 784, 1046];
    const times = [0, 0.09, 0.18, 0.27, 0.42, 0.52];
    notes.forEach((f, i) => this.tone(f, 0.14, 'square', 0.08, times[i]));
  }
}

window.retroAudio = new RetroAudio();
