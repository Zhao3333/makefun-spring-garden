/**
 * Procedural Web Audio soundscape for tactile gardening feedback.
 * Lazily opens AudioContext on user gesture and supports clean muting.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = muted;
  }

  playTone(freq, duration, type = 'sine', gainPeak = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  stepRatio(step = 0) {
    return [1, 1.12, 1.25, 1.33, 1.5, 1.67][Math.max(0, Math.min(5, step))];
  }

  playWater(step = 0) {
    const r = this.stepRatio(step);
    this.playTone(460 * r, 0.09, 'sine', 0.06, 0);
    this.playTone(612 * r, 0.11, 'sine', 0.055, 0.05);
    this.playTone(768 * r, 0.13, 'triangle', 0.045, 0.105);
  }

  playPlant(step = 0) {
    const r = this.stepRatio(step);
    this.playTone(220 * r, 0.08, 'triangle', 0.07, 0);
    this.playTone(320 * r, 0.1, 'sine', 0.055, 0.045);
  }

  playHarvest(step = 0) {
    const r = this.stepRatio(step);
    this.playTone(523.25 * r, 0.11, 'triangle', 0.07, 0);
    this.playTone(659.25 * r, 0.12, 'triangle', 0.07, 0.055);
    this.playTone(783.99 * r, 0.16, 'sine', 0.075, 0.11);
    this.playTone(1046.5 * r, 0.18, 'sine', 0.045, 0.16);
  }

  playNextDay() {
    this.playTone(392, 0.16, 'sine', 0.055, 0);
    this.playTone(493.88, 0.18, 'sine', 0.055, 0.085);
    this.playTone(587.33, 0.24, 'triangle', 0.05, 0.17);
  }

  playCoin() {
    this.playTone(880, 0.09, 'sine', 0.05, 0);
    this.playTone(1174.66, 0.14, 'sine', 0.05, 0.06);
  }
}
