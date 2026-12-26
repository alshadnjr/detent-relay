// Realistic Skeuomorphic Mechanical Sound Synthesizer using Web Audio API
// Synthesizes layered mechanical gear shifts, H-gate clicks, and body resonance

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.muted = false;
    this.volume = 0.8;
    this.sampleBuffers = {
      engage: null,
      neutral: null,
      reset: null,
    };
    this.lastNeutralTime = 0;

    // Load persisted volume & mute state
    if (typeof window !== 'undefined') {
      const savedMuted = localStorage.getItem('detent_relay_muted');
      const savedVol = localStorage.getItem('detent_relay_volume');
      if (savedMuted !== null) this.muted = savedMuted === 'true';
      if (savedVol !== null) this.volume = Math.max(0, Math.min(1, parseFloat(savedVol)));

      // Eagerly initialize audio and resume on first user interaction
      this.init();
      const resumeAudio = () => {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
      };
      window.addEventListener('pointerdown', resumeAudio, { once: true });
      window.addEventListener('keydown', resumeAudio, { once: true });

      // Preload custom audio samples if present in /assets/sounds/
      this.loadCustomSamples();
    }
  }

  init() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
        this.generateNoiseBuffer();
      }
    }
  }

  generateNoiseBuffer() {
    if (!this.ctx) return;
    const duration = 1.0;
    const bufferSize = this.ctx.sampleRate * duration;
    this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  async loadCustomSamples() {
    if (typeof window === 'undefined' || !this.ctx) return;
    const samples = [
      { key: 'engage', url: '/assets/sounds/engage.mp3' },
      { key: 'neutral', url: '/assets/sounds/neutral.mp3' },
      { key: 'reset', url: '/assets/sounds/reset.mp3' },
    ];

    for (const { key, url } of samples) {
      try {
        const response = await fetch(url);
        if (response.ok) {
          const arrayBuffer = await response.arrayBuffer();
          this.sampleBuffers[key] = await this.ctx.decodeAudioData(arrayBuffer);
        }
      } catch {
        // Fall back to synthetic audio if sample not found
      }
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (typeof window !== 'undefined') {
      localStorage.setItem('detent_relay_muted', String(this.muted));
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime);
    }
  }

  isMuted() {
    return this.muted;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (typeof window !== 'undefined') {
      localStorage.setItem('detent_relay_volume', String(this.volume));
    }
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  getVolume() {
    return this.volume;
  }

  // Play pre-decoded sample if available
  playSample(key) {
    if (this.sampleBuffers[key] && this.ctx && !this.muted) {
      const source = this.ctx.createBufferSource();
      source.buffer = this.sampleBuffers[key];
      source.connect(this.masterGain);
      source.start();
      return true;
    }
    return false;
  }

  // 1. Realistic Multi-Layered Gear Shift Sound
  playShift(gearKey = '1') {
    if (this.muted) return;
    this.init();
    if (!this.ctx || this.ctx.state === 'suspended') {
      this.ctx?.resume();
    }
    if (!this.ctx) return;

    // Check if custom audio sample is available
    if (gearKey === 'R' && this.playSample('reset')) return;
    if (this.playSample('engage')) return;

    const t = this.ctx.currentTime;

    // Gear specific base pitch variation (±5%) + subtle random jitter (±2%)
    const gearPitchMap = {
      '1': 1.04,
      '2': 1.00,
      '3': 0.96,
      '4': 1.02,
      'R': 0.93,
    };
    const baseRatio = gearPitchMap[gearKey] || 1.0;
    const randomJitter = 1 + (Math.random() * 0.04 - 0.02);
    const pitch = baseRatio * randomJitter;
    const isReset = gearKey === 'R';

    // Layer a) Short sharp metallic click (bandpass-filtered noise burst, ~8-14 ms)
    if (this.noiseBuffer) {
      const noiseSource = this.ctx.createBufferSource();
      noiseSource.buffer = this.noiseBuffer;

      const clickFilter = this.ctx.createBiquadFilter();
      clickFilter.type = 'bandpass';
      clickFilter.frequency.setValueAtTime((isReset ? 3200 : 4200) * pitch, t);
      clickFilter.Q.setValueAtTime(3.8, t);

      const clickGain = this.ctx.createGain();
      const clickVol = isReset ? 0.32 : 0.48;
      clickGain.gain.setValueAtTime(clickVol, t);
      clickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.014);

      noiseSource.connect(clickFilter);
      clickFilter.connect(clickGain);
      clickGain.connect(this.masterGain);

      noiseSource.start(t);
      noiseSource.stop(t + 0.016);
    }

    // Layer b) Low mechanical thunk (sine/triangle with fast exponential decay, ~120 ms)
    const thunkOsc = this.ctx.createOscillator();
    const thunkGain = this.ctx.createGain();
    thunkOsc.type = isReset ? 'sine' : 'triangle';

    const startFreq = (isReset ? 78 : 95) * pitch;
    const endFreq = isReset ? 38 : 45;
    thunkOsc.frequency.setValueAtTime(startFreq, t);
    thunkOsc.frequency.exponentialRampToValueAtTime(endFreq, t + 0.09);

    const thunkVol = isReset ? 0.45 : 0.65;
    thunkGain.gain.setValueAtTime(thunkVol, t);
    thunkGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    thunkOsc.connect(thunkGain);
    thunkGain.connect(this.masterGain);

    thunkOsc.start(t);
    thunkOsc.stop(t + 0.13);

    // Layer c) Soft console body resonance (filtered noise tail, ~90-140 ms)
    if (this.noiseBuffer) {
      const resSource = this.ctx.createBufferSource();
      resSource.buffer = this.noiseBuffer;

      const resFilter = this.ctx.createBiquadFilter();
      resFilter.type = 'bandpass';
      resFilter.frequency.setValueAtTime(560 * pitch, t);
      resFilter.Q.setValueAtTime(2.2, t);

      const resGain = this.ctx.createGain();
      resGain.gain.setValueAtTime(0.22, t + 0.004);
      resGain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

      resSource.connect(resFilter);
      resFilter.connect(resGain);
      resGain.connect(this.masterGain);

      resSource.start(t + 0.004);
      resSource.stop(t + 0.12);
    }
  }

  // 2. Light metallic click when crossing the neutral crossbar
  playNeutral() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    // Rate-limit neutral clicks so rapid oscillations don't spam
    const now = Date.now();
    if (now - this.lastNeutralTime < 90) return;
    this.lastNeutralTime = now;

    if (this.playSample('neutral')) return;

    const t = this.ctx.currentTime;

    // Short metallic friction click
    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2800 + Math.random() * 300, t);
      filter.Q.setValueAtTime(3.0, t);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.018);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      noise.start(t);
      noise.stop(t + 0.02);
    }

    // High pitch subtle snap
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(820, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.025);

    oscGain.gain.setValueAtTime(0.12, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.035);
  }

  // 3. Command Failure / Grind Tone
  playError() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;

    // Dual detuned low sawtooth oscillators (mechanical grind)
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(140, t);
    osc1.frequency.exponentialRampToValueAtTime(80, t + 0.2);

    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(148, t);
    osc2.frequency.exponentialRampToValueAtTime(86, t + 0.2);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, t);

    gain.gain.setValueAtTime(0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.23);
    osc2.stop(t + 0.23);
  }

  // 4. Subtle CLI Sync Confirmation Chime
  playSyncBeep() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1500, t);
    osc.frequency.setValueAtTime(2200, t + 0.025);

    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.07);
  }
}

export const soundEngine = new SoundEngine();
