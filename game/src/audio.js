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

  playWater() {
    this.playTone(440, 0.09, 'sine', 0.06, 0);
    this.playTone(587, 0.11, 'sine', 0.055, 0.055);
    this.playTone(740, 0.12, 'triangle', 0.045, 0.11);
  }

  playPlant() {
    this.playTone(230, 0.08, 'triangle', 0.07, 0);
    this.playTone(310, 0.09, 'sine', 0.05, 0.04);
  }

  playHarvest() {
    this.playTone(523.25, 0.11, 'triangle', 0.07, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.07, 0.06);
    this.playTone(783.99, 0.16, 'sine', 0.075, 0.12);
  }

  playNextDay() {
    this.playTone(392, 0.16, 'sine', 0.055, 0);
    this.playTone(493.88, 0.18, 'sine', 0.055, 0.09);
    this.playTone(587.33, 0.24, 'triangle', 0.05, 0.18);
  }

  playCoin() {
    this.playTone(880, 0.09, 'sine', 0.05, 0);
    this.playTone(1174.66, 0.14, 'sine', 0.05, 0.06);
  }
}
