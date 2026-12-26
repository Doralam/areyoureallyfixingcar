class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;

    // Dismantle loop state
    this.dismantleActive = false;
    this.dismantleLevel = 0;
    this.dismantleProgress = 0;
    this.ratchetTimer = null;
    this.drillNodes = null;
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
    if (!this.noiseBuffer && this.ctx) {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 1.5);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  unlock() {
    if (this.muted) return;
    this.ensureContext();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      this.stopDismantle();
    }
  }

  isMuted() {
    return this.muted;
  }

  playTone(freq, duration, { type = 'sine', gain = 0.12, endFreq = null, delay = 0 } = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise(duration, { filterType = 'bandpass', freq = 1400, q = 2, gain = 0.1, delay = 0, endFreq = null } = {}) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), now + duration);
    }
    filter.Q.setValueAtTime(q, now);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  // ---- Dismantle Hold Loop ----

  startDismantle(drillLevel = 0, { heavy = false } = {}) {
    this.stopDismantle();
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.dismantleActive = true;
    this.dismantleLevel = drillLevel;
    this.dismantleHeavy = Boolean(heavy);
    this.dismantleProgress = 0;

    // Tense low metallic strain oscillator when pulling critical safety hardware
    if (heavy) {
      const now = ctx.currentTime;
      const strainOsc = ctx.createOscillator();
      const strainFilter = ctx.createBiquadFilter();
      const strainAmp = ctx.createGain();
      strainOsc.type = 'sawtooth';
      strainOsc.frequency.setValueAtTime(95, now);
      strainFilter.type = 'bandpass';
      strainFilter.frequency.setValueAtTime(220, now);
      strainFilter.Q.setValueAtTime(4.5, now);
      strainAmp.gain.setValueAtTime(0.0001, now);
      strainAmp.gain.linearRampToValueAtTime(0.055, now + 0.14);
      strainOsc.connect(strainFilter);
      strainFilter.connect(strainAmp);
      strainAmp.connect(ctx.destination);
      strainOsc.start(now);
      this.strainNodes = { osc: strainOsc, filter: strainFilter, amp: strainAmp };
    }

    if (drillLevel > 0 && !heavy) {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const amp = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240 + drillLevel * 30, now);
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(28, now);
      lfoGain.gain.setValueAtTime(18, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(920, now);
      filter.Q.setValueAtTime(2.5, now);

      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.linearRampToValueAtTime(0.055, now + 0.06);

      osc.connect(filter);
      filter.connect(amp);
      amp.connect(ctx.destination);
      osc.start(now);
      lfo.start(now);
      this.drillNodes = { osc, lfo, amp, filter };
    } else {
      const tick = () => {
        if (!this.dismantleActive || this.muted) return;
        const p = Math.min(1, Math.max(0, this.dismantleProgress));
        if (this.dismantleHeavy) {
          // Slow, heavy, sticky metallic clank + creak
          this.playNoise(0.065, { filterType: 'bandpass', freq: 420 + p * 220, q: 4.5, gain: 0.14 });
          this.playTone(155 + p * 95, 0.085, { type: 'sawtooth', gain: 0.065, endFreq: 96 + p * 35 });
          this.playTone(310 + p * 140, 0.06, { type: 'triangle', gain: 0.04, endFreq: 190, delay: 0.05 });
          const nextMs = Math.round(270 - p * 65);
          this.ratchetTimer = window.setTimeout(tick, nextMs);
        } else {
          // Crisp light ratchet
          const freq = 980 + p * 860;
          this.playNoise(0.036, { filterType: 'bandpass', freq, q: 5.5, gain: 0.11 });
          this.playTone(480 + p * 420, 0.025, { type: 'square', gain: 0.045, endFreq: 260 + p * 180 });
          const nextMs = Math.round(132 - p * 56);
          this.ratchetTimer = window.setTimeout(tick, nextMs);
        }
      };
      tick();
    }
  }

  updateDismantleProgress(progress01) {
    this.dismantleProgress = Math.min(1, Math.max(0, progress01));
    if (this.drillNodes && this.ctx && !this.muted) {
      const now = this.ctx.currentTime;
      const base = 240 + this.dismantleLevel * 30;
      this.drillNodes.osc.frequency.setTargetAtTime(base + this.dismantleProgress * 320, now, 0.04);
      this.drillNodes.filter.frequency.setTargetAtTime(920 + this.dismantleProgress * 1200, now, 0.04);
    }
    if (this.strainNodes && this.ctx && !this.muted) {
      const now = this.ctx.currentTime;
      this.strainNodes.osc.frequency.setTargetAtTime(95 + this.dismantleProgress * 60, now, 0.06);
      this.strainNodes.filter.frequency.setTargetAtTime(220 + this.dismantleProgress * 260, now, 0.06);
    }
  }

  stopDismantle() {
    this.dismantleActive = false;
    this.dismantleHeavy = false;
    if (this.ratchetTimer !== null) {
      window.clearTimeout(this.ratchetTimer);
      this.ratchetTimer = null;
    }
    if (this.drillNodes && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.drillNodes.amp.gain.cancelScheduledValues(now);
        this.drillNodes.amp.gain.setTargetAtTime(0.0001, now, 0.015);
        this.drillNodes.osc.stop(now + 0.08);
        this.drillNodes.lfo.stop(now + 0.08);
      } catch {
        // Ignore already-stopped nodes
      }
      this.drillNodes = null;
    }
    if (this.strainNodes && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.strainNodes.amp.gain.cancelScheduledValues(now);
        this.strainNodes.amp.gain.setTargetAtTime(0.0001, now, 0.02);
        this.strainNodes.osc.stop(now + 0.09);
      } catch {
        // Ignore already-stopped nodes
      }
      this.strainNodes = null;
    }
  }

  // ---- Core Gameplay SFX ----

  playPartSuccess(isRare = false) {
    if (this.muted) return;
    // Pop
    this.playTone(320, 0.09, { type: 'sine', gain: 0.14, endFreq: 760 });
    // Metal clink
    this.playNoise(0.06, { filterType: 'highpass', freq: 2600, q: 1.5, gain: 0.06, delay: 0.05 });
    // Cash register ding-dong chord
    this.playTone(1046.5, 0.24, { type: 'triangle', gain: 0.11, delay: 0.08 });
    this.playTone(1318.5, 0.32, { type: 'triangle', gain: 0.11, delay: 0.14 });
    if (isRare) {
      this.playTone(1568, 0.34, { type: 'triangle', gain: 0.11, delay: 0.2 });
      this.playTone(2093, 0.42, { type: 'sine', gain: 0.09, delay: 0.26 });
    }
  }

  playLimitCreak() {
    if (this.muted) return;
    // Metallic twist groan "吱呀"
    this.playTone(185, 0.18, { type: 'sawtooth', gain: 0.055, endFreq: 112 });
    this.playTone(272, 0.24, { type: 'triangle', gain: 0.05, endFreq: 148, delay: 0.07 });
    this.playNoise(0.22, { filterType: 'bandpass', freq: 620, q: 7, gain: 0.06, endFreq: 340, delay: 0.02 });
  }

  playCustomerWarning() {
    if (this.muted) return;
    // Low suspense "噔!" + quick footsteps
    this.playTone(146, 0.24, { type: 'sawtooth', gain: 0.09, endFreq: 88 });
    this.playTone(587, 0.14, { type: 'square', gain: 0.065, endFreq: 440 });
    this.playNoise(0.045, { filterType: 'lowpass', freq: 380, gain: 0.09, delay: 0.16 });
    this.playNoise(0.045, { filterType: 'lowpass', freq: 420, gain: 0.09, delay: 0.27 });
  }

  playCctvFakeout() {
    if (this.muted) return;
    // Comical "咻!" boing + double cough
    this.playTone(320, 0.16, { type: 'sine', gain: 0.12, endFreq: 980 });
    this.playTone(860, 0.12, { type: 'triangle', gain: 0.07, endFreq: 420, delay: 0.14 });
    // Cough-cough
    this.playNoise(0.065, { filterType: 'bandpass', freq: 520, q: 3, gain: 0.11, delay: 0.26 });
    this.playNoise(0.075, { filterType: 'bandpass', freq: 460, q: 3, gain: 0.1, delay: 0.37 });
  }

  playCaughtBuzzer() {
    if (this.muted) return;
    // Loud variety-show "嘟嘟——" buzzer
    this.playTone(190, 0.17, { type: 'sawtooth', gain: 0.11, endFreq: 175 });
    this.playTone(142, 0.17, { type: 'square', gain: 0.08, endFreq: 132 });
    this.playTone(165, 0.44, { type: 'sawtooth', gain: 0.12, endFreq: 110, delay: 0.2 });
    this.playTone(124, 0.44, { type: 'square', gain: 0.085, endFreq: 86, delay: 0.2 });
  }

  playCrashGameOver() {
    if (this.muted) return;
    // 1. Sharp tire screech
    this.playNoise(0.55, { filterType: 'bandpass', freq: 2450, q: 9, gain: 0.11, endFreq: 1650 });
    this.playTone(1780, 0.5, { type: 'sawtooth', gain: 0.04, endFreq: 1180 });
    // 2. Heavy crash boom
    this.playNoise(0.7, { filterType: 'lowpass', freq: 480, q: 1.1, gain: 0.28, endFreq: 110, delay: 0.52 });
    this.playTone(110, 0.45, { type: 'triangle', gain: 0.2, endFreq: 32, delay: 0.52 });
    // 3. Distant ambulance two-tone siren
    this.playTone(698, 0.36, { type: 'sine', gain: 0.055, delay: 1.25 });
    this.playTone(523, 0.36, { type: 'sine', gain: 0.055, delay: 1.62 });
    this.playTone(698, 0.36, { type: 'sine', gain: 0.042, delay: 1.99 });
    this.playTone(523, 0.38, { type: 'sine', gain: 0.032, delay: 2.36 });
  }

  playCountdownTick(secondsLeft = 10) {
    if (this.muted) return;
    const urgency = Math.min(1, Math.max(0, (10 - secondsLeft) / 9));
    // Crisp clock tick
    this.playTone(760 + urgency * 360, 0.045, { type: 'square', gain: 0.032 + urgency * 0.032, endFreq: 520 + urgency * 240 });
    // Muffled heartbeat thump
    this.playTone(88 + urgency * 28, 0.11, { type: 'sine', gain: 0.09 + urgency * 0.06, endFreq: 48, delay: 0.02 });
  }

  // ---- UI & Garage SFX ----

  playUiClick() {
    if (this.muted) return;
    this.playTone(640, 0.05, { type: 'triangle', gain: 0.06, endFreq: 420 });
  }

  playChassisSelect() {
    if (this.muted) return;
    // Mechanical "咔嚓" latch
    this.playNoise(0.03, { filterType: 'bandpass', freq: 1800, q: 4, gain: 0.1 });
    this.playTone(260, 0.055, { type: 'square', gain: 0.055, endFreq: 520, delay: 0.035 });
  }

  playEngineStart() {
    if (this.muted) return;
    // Rusty cough #1
    this.playNoise(0.14, { filterType: 'bandpass', freq: 210, q: 2, gain: 0.14 });
    this.playTone(68, 0.16, { type: 'sawtooth', gain: 0.08, endFreq: 48 });
    // Rusty cough #2
    this.playNoise(0.14, { filterType: 'bandpass', freq: 240, q: 2, gain: 0.14, delay: 0.22 });
    this.playTone(76, 0.16, { type: 'sawtooth', gain: 0.085, endFreq: 54, delay: 0.22 });
    // Catch & rev up
    this.playTone(62, 0.52, { type: 'sawtooth', gain: 0.09, endFreq: 138, delay: 0.44 });
    this.playNoise(0.45, { filterType: 'lowpass', freq: 340, gain: 0.11, endFreq: 680, delay: 0.44 });
    this.playTone(138, 0.36, { type: 'triangle', gain: 0.07, endFreq: 72, delay: 0.92 });
  }

  // Stage 2 / 3 ready SFX hooks
  playLemonTea() {
    if (this.muted) return;
    this.playTone(1960, 0.09, { type: 'sine', gain: 0.07, endFreq: 2180 });
    this.playTone(2349, 0.09, { type: 'sine', gain: 0.06, endFreq: 2480, delay: 0.08 });
    this.playNoise(0.28, { filterType: 'bandpass', freq: 1100, q: 2, gain: 0.05, delay: 0.15 });
  }

  playFakeBadgeStamp() {
    if (this.muted) return;
    this.playNoise(0.08, { filterType: 'lowpass', freq: 420, gain: 0.18 });
    this.playTone(160, 0.1, { type: 'triangle', gain: 0.14, endFreq: 70 });
  }

  playModInstall() {
    if (this.muted) return;
    this.playNoise(0.11, { filterType: 'bandpass', freq: 1650, q: 5, gain: 0.1 });
    this.playNoise(0.11, { filterType: 'bandpass', freq: 1920, q: 5, gain: 0.1, delay: 0.15 });
    this.playTone(523.25, 0.28, { type: 'triangle', gain: 0.09, delay: 0.28 });
    this.playTone(659.25, 0.3, { type: 'triangle', gain: 0.09, delay: 0.34 });
    this.playTone(783.99, 0.4, { type: 'triangle', gain: 0.1, delay: 0.4 });
  }
}

export const soundManager = new SoundManager();
