// Procedural Web Audio API Sound Effects for Word Fight Arena

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, type, duration, gainVal = 0.2, slideTo = null, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  playNoiseBurst(duration = 0.12, gainVal = 0.25, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noise.start(now);
  }

  playHit(combo = 1) {
    const pitchBoost = Math.min(combo * 35, 220);
    this.playNoiseBurst(0.1, 0.28);
    this.playTone(180 + pitchBoost, 'sawtooth', 0.14, 0.22, 65);
    this.playTone(520 + pitchBoost, 'triangle', 0.08, 0.16, 220);
  }

  playUltimate() {
    this.playNoiseBurst(0.25, 0.35);
    this.playTone(120, 'sawtooth', 0.35, 0.3, 45);
    this.playTone(440, 'square', 0.15, 0.18, 880, 0.04);
    this.playTone(660, 'triangle', 0.25, 0.22, 1320, 0.1);
  }

  playWrong() {
    this.playTone(160, 'sawtooth', 0.18, 0.18, 95);
    this.playTone(130, 'square', 0.16, 0.14, 75, 0.08);
  }

  playBlock() {
    this.playTone(720, 'sine', 0.09, 0.18, 420);
    this.playTone(980, 'triangle', 0.07, 0.14, 600, 0.03);
  }

  playKO() {
    this.playNoiseBurst(0.45, 0.45);
    this.playTone(110, 'sawtooth', 0.6, 0.35, 32);
    this.playTone(220, 'square', 0.4, 0.22, 55, 0.05);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 'triangle', 0.24, 0.2, null, idx * 0.11);
    });
  }

  playStart() {
    this.playTone(330, 'triangle', 0.12, 0.18, 440, 0);
    this.playTone(440, 'triangle', 0.12, 0.18, 660, 0.12);
    this.playTone(660, 'sawtooth', 0.25, 0.22, 880, 0.24);
  }
}

export const sound = new SoundEngine();
