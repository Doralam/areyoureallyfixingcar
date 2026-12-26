// Pure Web Audio API SFX & HK Retro Lo-fi/Funk BGM engine
// Includes synchronous iOS Safari unlock (audioSession = 'playback' + silent PCM WAV <audio>)

function makeSilentWavDataUrl() {
  // Valid 100ms 8kHz mono 8-bit silent PCM WAV (unsigned 0x80 midpoint)
  const sampleRate = 8000;
  const numSamples = 800;
  const dataSize = numSamples;
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);
  const writeStr = (off, s) => {
    for (let i = 0; i < s.length; i += 1) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  for (let i = 0; i < dataSize; i += 1) view.setUint8(44 + i, 128);
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return `data:audio/wav;base64,${btoa(bin)}`;
}

const SILENT_WAV_URL = makeSilentWavDataUrl();

// C9 -> Am7 -> Dm9 -> G13 HK Lo-fi / Funk progression
const BGM_CHORDS = [
  [261.63, 329.63, 392.0, 466.16, 587.33],
  [220.0, 261.63, 329.63, 392.0],
  [293.66, 349.23, 440.0, 523.25],
  [246.94, 329.63, 349.23, 440.0],
];
const BGM_BASS = [
  [65.41, 0, 65.41, 98.0],
  [55.0, 0, 82.41, 55.0],
  [73.42, 0, 73.42, 110.0],
  [98.0, 0, 73.42, 82.41],
];

class SoundManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.sfxGain = null;
    this.bgmGain = null;
    this.muted = false;
    this.hidden = false;
    this.noiseBuffer = null;
    this.iosAudioEl = null;
    this.unlockedOnce = false;

    // Dismantle loop state
    this.dismantleActive = false;
    this.dismantleLevel = 0;
    this.dismantleHeavy = false;
    this.dismantleProgress = 0;
    this.ratchetTimer = null;
    this.drillNodes = null;
    this.strainNodes = null;

    // Procedural BGM scheduler state
    this.bgmMode = 'off'; // 'off' | 'chill' | 'work' | 'urgent'
    this.bgmTimer = null;
    this.bgmNextTime = 0;
    this.bgmStep = 0;
    this.lastBeatTime = 0;
    this.beatDurSec = 0.6;
  }

  ensureIosSilentEl() {
    if (this.iosAudioEl || typeof document === 'undefined') return this.iosAudioEl;
    const el = document.createElement('audio');
    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');
    el.preload = 'auto';
    el.src = SILENT_WAV_URL;
    el.volume = 1.0;
    el.loop = false;
    el.style.display = 'none';
    if (document.body) document.body.appendChild(el);
    this.iosAudioEl = el;
    return el;
  }

  buildBus(ctx) {
    if (this.sfxGain && this.bgmGain) return;
    const master = ctx.createGain();
    master.gain.setValueAtTime(this.muted ? 0.0001 : 0.95, ctx.currentTime);

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-16, ctx.currentTime);
    comp.knee.setValueAtTime(12, ctx.currentTime);
    comp.ratio.setValueAtTime(4, ctx.currentTime);
    comp.attack.setValueAtTime(0.005, ctx.currentTime);
    comp.release.setValueAtTime(0.12, ctx.currentTime);

    const sfx = ctx.createGain();
    sfx.gain.setValueAtTime(1.5, ctx.currentTime);

    const bgm = ctx.createGain();
    bgm.gain.setValueAtTime(this.bgmMode === 'chill' ? 0.24 : 0.17, ctx.currentTime);

    sfx.connect(master);
    bgm.connect(master);
    master.connect(comp);
    comp.connect(ctx.destination);

    this.masterGain = master;
    this.compressor = comp;
    this.sfxGain = sfx;
    this.bgmGain = bgm;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    this.buildBus(this.ctx);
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

  /**
   * MUST run synchronously inside touchstart / touchend / pointerdown / click gesture handlers!
   * Bypasses iOS Safari hardware Silent switch via audioSession='playback' + silent WAV <audio>.
   */
  unlock() {
    if (this.muted) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession) {
        navigator.audioSession.type = 'playback';
      }
    } catch {
      // Older Safari / non-iOS browsers
    }

    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      try {
        ctx.resume();
      } catch {
        // Ignore resume rejection if invoked outside user gesture
      }
    }

    if (ctx && !this.unlockedOnce) {
      this.unlockedOnce = true;
      try {
        const silentBuf = ctx.createBuffer(1, 1, ctx.sampleRate || 22050);
        const src = ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(ctx.destination);
        src.start(0);
      } catch {
        // Ignore
      }
    }

    try {
      const el = this.ensureIosSilentEl();
      if (el && el.paused) {
        const p = el.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    } catch {
      // Ignore
    }

    if (this.bgmMode !== 'off' && !this.hidden) {
      this.startBgmScheduler();
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0.0001 : 0.95, now, 0.02);
    }
    if (this.muted) {
      this.stopDismantle();
      this.stopBgmScheduler();
    } else if (!this.hidden && this.bgmMode !== 'off') {
      this.unlock();
      this.startBgmScheduler();
    }
  }

  isMuted() {
    return this.muted;
  }

  handleVisibilityChange(isHidden) {
    this.hidden = Boolean(isHidden);
    if (this.hidden) {
      this.stopDismantle();
      this.stopBgmScheduler();
    } else if (!this.muted && this.bgmMode !== 'off' && this.ctx) {
      this.unlock();
      this.startBgmScheduler();
    }
  }

  getSfxDest(ctx) {
    return this.sfxGain || ctx.destination;
  }

  getBgmDest(ctx) {
    return this.bgmGain || ctx.destination;
  }

  // ---- Procedural HK Retro Lo-fi / Funk BGM ----

  setBgmMode(mode) {
    const next = ['off', 'chill', 'work', 'urgent'].includes(mode) ? mode : 'off';
    if (next === this.bgmMode) return;
    this.bgmMode = next;
    const bpm = next === 'urgent' ? 128 : next === 'work' ? 108 : 96;
    this.beatDurSec = 60 / bpm;

    if (this.bgmGain && this.ctx) {
      const target = next === 'chill' ? 0.24 : next === 'urgent' ? 0.2 : 0.17;
      this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.15);
    }

    if (next === 'off' || this.muted || this.hidden) {
      this.stopBgmScheduler();
    } else if (this.ctx && this.ctx.state === 'running') {
      this.startBgmScheduler();
    }
  }

  startBgmScheduler() {
    if (this.bgmTimer !== null || this.muted || this.hidden || this.bgmMode === 'off') return;
    const ctx = this.ensureContext();
    if (!ctx || typeof window === 'undefined') return;
    if (this.bgmNextTime < ctx.currentTime) {
      this.bgmNextTime = ctx.currentTime + 0.06;
    }
    this.bgmTimer = window.setInterval(() => this.tickBgmScheduler(), 75);
  }

  stopBgmScheduler() {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  tickBgmScheduler() {
    if (this.muted || this.hidden || this.bgmMode === 'off' || !this.ctx || this.ctx.state !== 'running') {
      return;
    }
    const ctx = this.ctx;
    const lookahead = 0.16;
    while (this.bgmNextTime < ctx.currentTime + lookahead) {
      const eighth = this.beatDurSec * 0.5;
      this.scheduleBgmStep(ctx, this.bgmStep, this.bgmNextTime, eighth);
      this.bgmNextTime += eighth;
      this.bgmStep = (this.bgmStep + 1) % 32;
    }
  }

  scheduleBgmStep(ctx, step, when, eighthSec) {
    const dest = this.getBgmDest(ctx);
    const barIdx = Math.floor(step / 8); // 0..3
    const sub = step % 8; // 0..7 (8th notes)

    // Track quarter-note beat time for subwoofer bounce!
    if (sub % 2 === 0) {
      this.lastBeatTime = when;
    }

    // Soft warm Rhodes chord pad at start of each bar (and funky off-hit during work/urgent)
    const chord = BGM_CHORDS[barIdx];
    const playChord =
      sub === 0 ||
      (this.bgmMode !== 'chill' && (sub === 3 || sub === 6));
    if (playChord) {
      const dur = sub === 0 ? eighthSec * (this.bgmMode === 'chill' ? 7.2 : 2.8) : eighthSec * 1.4;
      const gScale = sub === 0 ? 0.055 : 0.036;
      for (const f of chord) {
        const osc = ctx.createOscillator();
        const amp = ctx.createGain();
        osc.type = this.bgmMode === 'chill' ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, when);
        amp.gain.setValueAtTime(0.0001, when);
        amp.gain.linearRampToValueAtTime(gScale, when + 0.02);
        amp.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        osc.connect(amp);
        amp.connect(dest);
        osc.start(when);
        osc.stop(when + dur + 0.03);
      }
    }

    // Groovy electric bassline on quarter-ish syncopation
    if (sub % 2 === 0) {
      const bf = BGM_BASS[barIdx][Math.floor(sub / 2)];
      if (bf > 0) {
        const osc = ctx.createOscillator();
        const filt = ctx.createBiquadFilter();
        const amp = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(bf, when);
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(this.bgmMode === 'urgent' ? 420 : 280, when);
        const dur = eighthSec * 1.5;
        amp.gain.setValueAtTime(0.0001, when);
        amp.gain.linearRampToValueAtTime(0.22, when + 0.015);
        amp.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        osc.connect(filt);
        filt.connect(amp);
        amp.connect(dest);
        osc.start(when);
        osc.stop(when + dur + 0.03);
      }
    }

    // Soft kick on 0 and 4 (+ pickup on urgent)
    if (sub === 0 || sub === 4 || (this.bgmMode === 'urgent' && sub === 6)) {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, when);
      osc.frequency.exponentialRampToValueAtTime(42, when + 0.11);
      amp.gain.setValueAtTime(0.0001, when);
      amp.gain.linearRampToValueAtTime(this.bgmMode === 'chill' ? 0.2 : 0.28, when + 0.006);
      amp.gain.exponentialRampToValueAtTime(0.0001, when + 0.14);
      osc.connect(amp);
      amp.connect(dest);
      osc.start(when);
      osc.stop(when + 0.16);
    }

    // Brushed hi-hat / snare noise on off-beats
    if (this.noiseBuffer && (sub === 2 || sub === 6 || (this.bgmMode !== 'chill' && sub % 2 === 1))) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = ctx.createBiquadFilter();
      const isBackbeat = sub === 2 || sub === 6;
      filt.type = isBackbeat ? 'bandpass' : 'highpass';
      filt.frequency.setValueAtTime(isBackbeat ? 1900 : 5200, when);
      filt.Q.setValueAtTime(isBackbeat ? 1.4 : 0.8, when);
      const amp = ctx.createGain();
      const dur = isBackbeat ? 0.07 : 0.035;
      const peak = isBackbeat ? (this.bgmMode === 'chill' ? 0.09 : 0.13) : 0.04;
      amp.gain.setValueAtTime(0.0001, when);
      amp.gain.linearRampToValueAtTime(peak, when + 0.004);
      amp.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      src.connect(filt);
      filt.connect(amp);
      amp.connect(dest);
      src.start(when);
      src.stop(when + dur + 0.02);
    }
  }

  getBeatPulse() {
    if (this.muted || this.hidden || this.bgmMode === 'off' || !this.ctx || this.ctx.state !== 'running') {
      return 0;
    }
    const elapsed = this.ctx.currentTime - this.lastBeatTime;
    if (elapsed < 0 || elapsed > this.beatDurSec) return 0;
    const t = 1 - elapsed / this.beatDurSec;
    return Math.pow(Math.max(0, t), 2.2);
  }

  // ---- Primitive SFX Helpers ----

  playTone(freq, duration, { type = 'sine', gain = 0.14, endFreq = null, delay = 0 } = {}) {
    if (this.muted) return;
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
    amp.connect(this.getSfxDest(ctx));
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  playNoise(duration, { filterType = 'bandpass', freq = 1400, q = 2, gain = 0.12, delay = 0, endFreq = null } = {}) {
    if (this.muted) return;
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
    amp.connect(this.getSfxDest(ctx));
    src.start(now);
    src.stop(now + duration + 0.025);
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
      strainAmp.gain.linearRampToValueAtTime(0.07, now + 0.14);
      strainOsc.connect(strainFilter);
      strainFilter.connect(strainAmp);
      strainAmp.connect(this.getSfxDest(ctx));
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
      amp.gain.linearRampToValueAtTime(0.072, now + 0.06);

      osc.connect(filter);
      filter.connect(amp);
      amp.connect(this.getSfxDest(ctx));
      osc.start(now);
      lfo.start(now);
      this.drillNodes = { osc, lfo, amp, filter };
    } else {
      const tick = () => {
        if (!this.dismantleActive || this.muted) return;
        const p = Math.min(1, Math.max(0, this.dismantleProgress));
        if (this.dismantleHeavy) {
          this.playNoise(0.065, { filterType: 'bandpass', freq: 420 + p * 220, q: 4.5, gain: 0.16 });
          this.playTone(155 + p * 95, 0.085, { type: 'sawtooth', gain: 0.08, endFreq: 96 + p * 35 });
          this.playTone(310 + p * 140, 0.06, { type: 'triangle', gain: 0.055, endFreq: 190, delay: 0.05 });
          const nextMs = Math.round(270 - p * 65);
          this.ratchetTimer = window.setTimeout(tick, nextMs);
        } else {
          const freq = 980 + p * 860;
          this.playNoise(0.036, { filterType: 'bandpass', freq, q: 5.5, gain: 0.13 });
          this.playTone(480 + p * 420, 0.025, { type: 'square', gain: 0.06, endFreq: 260 + p * 180 });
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

  playConfirmChime() {
    if (this.muted) return;
    this.playTone(784, 0.1, { type: 'triangle', gain: 0.14 });
    this.playTone(1046.5, 0.18, { type: 'triangle', gain: 0.16, delay: 0.06 });
  }

  playPartSuccess(isRare = false) {
    if (this.muted) return;
    this.playTone(320, 0.09, { type: 'sine', gain: 0.17, endFreq: 760 });
    this.playNoise(0.06, { filterType: 'highpass', freq: 2600, q: 1.5, gain: 0.08, delay: 0.05 });
    this.playTone(1046.5, 0.24, { type: 'triangle', gain: 0.14, delay: 0.08 });
    this.playTone(1318.5, 0.32, { type: 'triangle', gain: 0.14, delay: 0.14 });
    if (isRare) {
      this.playTone(1568, 0.34, { type: 'triangle', gain: 0.13, delay: 0.2 });
      this.playTone(2093, 0.42, { type: 'sine', gain: 0.11, delay: 0.26 });
    }
  }

  playLimitCreak() {
    if (this.muted) return;
    this.playTone(185, 0.18, { type: 'sawtooth', gain: 0.08, endFreq: 112 });
    this.playTone(272, 0.24, { type: 'triangle', gain: 0.075, endFreq: 148, delay: 0.07 });
    this.playNoise(0.22, { filterType: 'bandpass', freq: 620, q: 7, gain: 0.08, endFreq: 340, delay: 0.02 });
  }

  playCustomerWarning() {
    if (this.muted) return;
    this.playTone(146, 0.24, { type: 'sawtooth', gain: 0.12, endFreq: 88 });
    this.playTone(587, 0.14, { type: 'square', gain: 0.09, endFreq: 440 });
    this.playNoise(0.045, { filterType: 'lowpass', freq: 380, gain: 0.12, delay: 0.16 });
    this.playNoise(0.045, { filterType: 'lowpass', freq: 420, gain: 0.12, delay: 0.27 });
  }

  playCctvFakeout() {
    if (this.muted) return;
    this.playTone(320, 0.16, { type: 'sine', gain: 0.14, endFreq: 980 });
    this.playTone(860, 0.12, { type: 'triangle', gain: 0.09, endFreq: 420, delay: 0.14 });
    this.playNoise(0.065, { filterType: 'bandpass', freq: 520, q: 3, gain: 0.13, delay: 0.26 });
    this.playNoise(0.075, { filterType: 'bandpass', freq: 460, q: 3, gain: 0.12, delay: 0.37 });
  }

  playCaughtBuzzer() {
    if (this.muted) return;
    this.playTone(190, 0.17, { type: 'sawtooth', gain: 0.14, endFreq: 175 });
    this.playTone(142, 0.17, { type: 'square', gain: 0.1, endFreq: 132 });
    this.playTone(165, 0.44, { type: 'sawtooth', gain: 0.15, endFreq: 110, delay: 0.2 });
    this.playTone(124, 0.44, { type: 'square', gain: 0.11, endFreq: 86, delay: 0.2 });
  }

  playCrashGameOver() {
    if (this.muted) return;
    this.playNoise(0.55, { filterType: 'bandpass', freq: 2450, q: 9, gain: 0.14, endFreq: 1650 });
    this.playTone(1780, 0.5, { type: 'sawtooth', gain: 0.06, endFreq: 1180 });
    this.playNoise(0.7, { filterType: 'lowpass', freq: 480, q: 1.1, gain: 0.32, endFreq: 110, delay: 0.52 });
    this.playTone(110, 0.45, { type: 'triangle', gain: 0.24, endFreq: 32, delay: 0.52 });
    this.playTone(698, 0.36, { type: 'sine', gain: 0.08, delay: 1.25 });
    this.playTone(523, 0.36, { type: 'sine', gain: 0.08, delay: 1.62 });
    this.playTone(698, 0.36, { type: 'sine', gain: 0.06, delay: 1.99 });
    this.playTone(523, 0.38, { type: 'sine', gain: 0.05, delay: 2.36 });
  }

  playCountdownTick(secondsLeft = 10) {
    if (this.muted) return;
    const urgency = Math.min(1, Math.max(0, (10 - secondsLeft) / 9));
    this.playTone(760 + urgency * 360, 0.045, { type: 'square', gain: 0.05 + urgency * 0.04, endFreq: 520 + urgency * 240 });
    this.playTone(88 + urgency * 28, 0.11, { type: 'sine', gain: 0.12 + urgency * 0.08, endFreq: 48, delay: 0.02 });
  }

  // ---- UI, Shop & Stage 3 Logo / Garage SFX ----

  playUiClick() {
    if (this.muted) return;
    this.playTone(640, 0.05, { type: 'triangle', gain: 0.085, endFreq: 420 });
  }

  playChassisSelect() {
    if (this.muted) return;
    this.playNoise(0.03, { filterType: 'bandpass', freq: 1800, q: 4, gain: 0.12 });
    this.playTone(260, 0.055, { type: 'square', gain: 0.075, endFreq: 520, delay: 0.035 });
  }

  playEngineStart() {
    if (this.muted) return;
    this.playNoise(0.14, { filterType: 'bandpass', freq: 210, q: 2, gain: 0.17 });
    this.playTone(68, 0.16, { type: 'sawtooth', gain: 0.11, endFreq: 48 });
    this.playNoise(0.14, { filterType: 'bandpass', freq: 240, q: 2, gain: 0.17, delay: 0.22 });
    this.playTone(76, 0.16, { type: 'sawtooth', gain: 0.11, endFreq: 54, delay: 0.22 });
    this.playTone(62, 0.52, { type: 'sawtooth', gain: 0.12, endFreq: 138, delay: 0.44 });
    this.playNoise(0.45, { filterType: 'lowpass', freq: 340, gain: 0.13, endFreq: 680, delay: 0.44 });
    this.playTone(138, 0.36, { type: 'triangle', gain: 0.09, endFreq: 72, delay: 0.92 });
  }

  playLemonTea() {
    if (this.muted) return;
    this.playTone(1960, 0.09, { type: 'sine', gain: 0.1, endFreq: 2180 });
    this.playTone(2349, 0.09, { type: 'sine', gain: 0.09, endFreq: 2480, delay: 0.08 });
    this.playNoise(0.28, { filterType: 'bandpass', freq: 1100, q: 2, gain: 0.07, delay: 0.15 });
  }

  playFakeBadgeStamp() {
    if (this.muted) return;
    this.playNoise(0.08, { filterType: 'lowpass', freq: 420, gain: 0.22 });
    this.playTone(160, 0.1, { type: 'triangle', gain: 0.18, endFreq: 70 });
  }

  playBrushStroke() {
    if (this.muted) return;
    this.playNoise(0.032, { filterType: 'bandpass', freq: 2100, q: 1.5, gain: 0.05 });
  }

  playLogoInstall() {
    if (this.muted) return;
    this.playNoise(0.09, { filterType: 'bandpass', freq: 1450, q: 4, gain: 0.15 });
    this.playTone(392, 0.12, { type: 'square', gain: 0.08, delay: 0.08 });
    this.playTone(784, 0.28, { type: 'triangle', gain: 0.14, delay: 0.14 });
    this.playTone(1174.66, 0.35, { type: 'sine', gain: 0.12, delay: 0.2 });
  }

  playModInstall() {
    if (this.muted) return;
    this.playNoise(0.11, { filterType: 'bandpass', freq: 1650, q: 5, gain: 0.12 });
    this.playNoise(0.11, { filterType: 'bandpass', freq: 1920, q: 5, gain: 0.12, delay: 0.15 });
    this.playTone(523.25, 0.28, { type: 'triangle', gain: 0.12, delay: 0.28 });
    this.playTone(659.25, 0.3, { type: 'triangle', gain: 0.12, delay: 0.34 });
    this.playTone(783.99, 0.4, { type: 'triangle', gain: 0.13, delay: 0.4 });
  }
}

export const soundManager = new SoundManager();
