// Procedural Web Audio API sound engine for Oma Chi Shooter 3D
// Zero external audio assets required; safely handles locked AudioContext states.

const NOTE_FREQ = {
  E1: 41.20,
  B1: 61.74,
  A2: 110.00,
  E3: 164.81,
  Bb3: 233.08,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.00,
  A4: 440.00,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  Gs5: 830.61,
  A5: 880.00,
  B5: 987.77,
  C6: 1046.50,
  D6: 1174.66,
  E6: 1318.51,
  G6: 1567.98,
  C7: 2093.00
};

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.volume = 0.75;
    this._noiseBuffers = {};
    this._distortionCurves = {};
    this._horrorReverbBuffer = null;
    this._razorNodes = null;
    this._horrorNodes = null;
    this._footstepToggle = false;
  }

  /**
   * Creates or resumes the Web Audio API AudioContext safely.
   * Call inside any user gesture (click, keydown, pointerdown).
   */
  unlock() {
    const ctx = this._ensureContext();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended') {
        const res = ctx.resume();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
      // Play a tiny silent buffer to unlock Safari/iOS Web Audio quirks
      const silent = ctx.createBuffer(1, 1, ctx.sampleRate || 44100);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(this.masterGain);
      src.start(0);
      return true;
    } catch (_) {
      return false;
    }
  }

  /**
   * Sets master output volume in the range [0, 1].
   */
  setVolume(v) {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0.75));
    this.volume = clamped;
    if (this.masterGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(clamped, now, 0.015);
      } catch (_) {
        this.masterGain.gain.value = clamped;
      }
    }
  }

  /**
   * Lazily initializes AudioContext + master dynamics compressor.
   */
  _ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume;

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -10;
        this.compressor.knee.value = 16;
        this.compressor.ratio.value = 8;
        this.compressor.attack.value = 0.003;
        this.compressor.release.value = 0.16;

        this.masterGain.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);
      } catch (_) {
        this.ctx = null;
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      try {
        const p = this.ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_) {
        // Ignored until user gesture unlocks context
      }
    }

    return this.ctx.state === 'closed' ? null : this.ctx;
  }

  /**
   * Returns a cached procedural noise buffer ('white', 'pink', or 'brown').
   */
  _getNoiseBuffer(type = 'white') {
    const ctx = this.ctx;
    if (!ctx) return null;
    if (this._noiseBuffers[type]) return this._noiseBuffers[type];

    const sampleRate = ctx.sampleRate || 44100;
    const duration = 2.5;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
    } else if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = Math.max(-1, Math.min(1, lastOut * 3.4));
      }
    } else {
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    this._noiseBuffers[type] = buffer;
    return buffer;
  }

  /**
   * Returns a cached smooth/hard hyperbolic-tangent waveshaper distortion curve.
   */
  _getDistortionCurve(drive = 12) {
    const k = Math.max(0.5, Number.isFinite(drive) ? drive : 12);
    const key = String(Math.round(k * 10));
    if (this._distortionCurves[key]) return this._distortionCurves[key];

    const samples = 2048;
    const curve = new Float32Array(samples);
    const norm = Math.tanh(k);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / (samples - 1) - 1;
      curve[i] = Math.tanh(x * k) / norm;
    }

    this._distortionCurves[key] = curve;
    return curve;
  }

  /**
   * Creates a WaveShaperNode configured with a cached saturation/clipping curve.
   */
  _createDistortion(drive = 12, oversample = '2x') {
    const ctx = this.ctx;
    if (!ctx) return null;
    if (typeof ctx.createWaveShaper !== 'function') {
      const bypass = ctx.createGain();
      bypass.gain.value = 1.0;
      return bypass;
    }
    const shaper = ctx.createWaveShaper();
    shaper.curve = this._getDistortionCurve(drive);
    shaper.oversample = oversample;
    return shaper;
  }

  /**
   * Returns a cached procedural dark cavernous stereo impulse response for horror reverb.
   */
  _getHorrorReverbBuffer() {
    const ctx = this.ctx;
    if (!ctx) return null;
    if (this._horrorReverbBuffer) return this._horrorReverbBuffer;

    const sampleRate = ctx.sampleRate || 44100;
    const duration = 2.05;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const frac = i / length;
        const env = Math.pow(1 - frac, 2.55);
        // Darken progressively toward the tail for an eerie subterranean cavity
        const alpha = 0.42 * (1 - frac * 0.78) + 0.05;
        const white = Math.random() * 2 - 1;
        lp += alpha * (white - lp);
        let sample = lp * env;

        // Add subtle eerie early metallic reflections in the first 95ms
        if (i === Math.floor(sampleRate * (0.023 + ch * 0.007))) sample += 0.48;
        if (i === Math.floor(sampleRate * (0.051 + ch * 0.011))) sample -= 0.34;
        if (i === Math.floor(sampleRate * (0.084 + ch * 0.009))) sample += 0.24;

        data[i] = Math.max(-1, Math.min(1, sample));
      }
    }

    this._horrorReverbBuffer = buffer;
    return buffer;
  }

  /**
   * Helper to synthesize a shaped oscillator tone.
   */
  _playTone(opts) {
    const ctx = this.ctx;
    if (!ctx) return null;
    const {
      type = 'sine',
      freq = 440,
      endFreq = null,
      startTime = ctx.currentTime,
      duration = 0.2,
      attack = 0.006,
      gain = 0.3,
      detune = 0,
      filterType = null,
      filterFreq = 1200,
      filterEndFreq = null,
      filterQ = 1.0,
      expFreq = true,
      destination = this.masterGain
    } = opts;

    const t0 = Math.max(ctx.currentTime, startTime);
    const tEnd = t0 + Math.max(0.01, duration);
    const peakGain = Math.max(0.0002, gain);

    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(10, freq), t0);
    if (detune) osc.detune.setValueAtTime(detune, t0);

    if (endFreq !== null && endFreq !== freq) {
      const targetF = Math.max(10, endFreq);
      if (expFreq) {
        osc.frequency.exponentialRampToValueAtTime(targetF, tEnd);
      } else {
        osc.frequency.linearRampToValueAtTime(targetF, tEnd);
      }
    }

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, t0);
    const tAtk = Math.min(t0 + Math.max(0.002, attack), t0 + duration * 0.45);
    amp.gain.linearRampToValueAtTime(peakGain, tAtk);
    amp.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    if (filterType) {
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(Math.max(20, filterFreq), t0);
      filter.Q.setValueAtTime(filterQ, t0);
      if (filterEndFreq !== null) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(20, filterEndFreq), tEnd);
      }
      osc.connect(filter);
      filter.connect(amp);
    } else {
      osc.connect(amp);
    }

    amp.connect(destination);
    osc.start(t0);
    osc.stop(tEnd + 0.02);
    return { osc, amp };
  }

  /**
   * Helper to synthesize a filtered procedural noise burst.
   */
  _playNoise(opts) {
    const ctx = this.ctx;
    if (!ctx) return null;
    const {
      noiseType = 'white',
      startTime = ctx.currentTime,
      duration = 0.2,
      attack = 0.005,
      gain = 0.3,
      filterType = 'lowpass',
      filterFreq = 1800,
      filterEndFreq = null,
      filterQ = 1.0,
      destination = this.masterGain
    } = opts;

    const buffer = this._getNoiseBuffer(noiseType);
    if (!buffer) return null;

    const t0 = Math.max(ctx.currentTime, startTime);
    const tEnd = t0 + Math.max(0.01, duration);
    const peakGain = Math.max(0.0002, gain);

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(20, filterFreq), t0);
    filter.Q.setValueAtTime(filterQ, t0);
    if (filterEndFreq !== null) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(20, filterEndFreq), tEnd);
    }

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, t0);
    const tAtk = Math.min(t0 + Math.max(0.002, attack), t0 + duration * 0.4);
    amp.gain.linearRampToValueAtTime(peakGain, tAtk);
    amp.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    src.connect(filter);
    filter.connect(amp);
    amp.connect(destination);

    // Random offset inside noise buffer to prevent identical repeats
    const offset = Math.random() * Math.max(0.1, buffer.duration - 0.1);
    src.start(t0, offset);
    src.stop(tEnd + 0.02);
    return { src, filter, amp };
  }

  // =========================================================================
  // WEAPON SOUNDS
  // =========================================================================

  /**
   * Classic shotgun: punchy low thump + filtered noise blast + subtle pump click.
   */
  playShotgun() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Punchy low chest-thump
    this._playTone({
      type: 'sine',
      freq: 165,
      endFreq: 36,
      startTime: now,
      duration: 0.21,
      attack: 0.003,
      gain: 0.78
    });
    this._playTone({
      type: 'triangle',
      freq: 240,
      endFreq: 52,
      startTime: now,
      duration: 0.12,
      attack: 0.002,
      gain: 0.35
    });

    // Crisp muzzle crack transient
    this._playNoise({
      noiseType: 'white',
      startTime: now,
      duration: 0.045,
      attack: 0.002,
      gain: 0.55,
      filterType: 'highpass',
      filterFreq: 1900
    });

    // Full-bodied blast roar
    this._playNoise({
      noiseType: 'pink',
      startTime: now + 0.005,
      duration: 0.32,
      attack: 0.004,
      gain: 0.72,
      filterType: 'lowpass',
      filterFreq: 3200,
      filterEndFreq: 280,
      filterQ: 0.9
    });

    // Subtle pump-action "chk-chk" mechanical click
    this._playNoise({
      noiseType: 'white',
      startTime: now + 0.23,
      duration: 0.055,
      attack: 0.003,
      gain: 0.17,
      filterType: 'bandpass',
      filterFreq: 2100,
      filterEndFreq: 1400,
      filterQ: 5.5
    });
    this._playNoise({
      noiseType: 'white',
      startTime: now + 0.33,
      duration: 0.06,
      attack: 0.003,
      gain: 0.19,
      filterType: 'bandpass',
      filterFreq: 2700,
      filterEndFreq: 3300,
      filterQ: 6.0
    });
  }

  /**
   * Explosion Gun: massive sub-bass boom + crackling rumble + debris decay.
   */
  playExplosion() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Sub-bass concussion boom
    this._playTone({
      type: 'sine',
      freq: 105,
      endFreq: 24,
      startTime: now,
      duration: 0.95,
      attack: 0.005,
      gain: 0.9
    });
    this._playTone({
      type: 'triangle',
      freq: 150,
      endFreq: 30,
      startTime: now,
      duration: 0.65,
      attack: 0.004,
      gain: 0.45,
      filterType: 'lowpass',
      filterFreq: 420
    });

    // Shockwave detonation crack
    this._playNoise({
      noiseType: 'white',
      startTime: now,
      duration: 0.11,
      attack: 0.002,
      gain: 0.65,
      filterType: 'bandpass',
      filterFreq: 1400,
      filterEndFreq: 400,
      filterQ: 0.7
    });

    // Rolling rumble body
    this._playNoise({
      noiseType: 'brown',
      startTime: now + 0.015,
      duration: 1.45,
      attack: 0.02,
      gain: 0.82,
      filterType: 'lowpass',
      filterFreq: 950,
      filterEndFreq: 95,
      filterQ: 1.2
    });
    this._playNoise({
      noiseType: 'pink',
      startTime: now + 0.04,
      duration: 1.1,
      attack: 0.015,
      gain: 0.42,
      filterType: 'lowpass',
      filterFreq: 2200,
      filterEndFreq: 220
    });

    // Crackling debris scatter
    for (let i = 0; i < 9; i++) {
      const delay = 0.16 + i * 0.095 + Math.random() * 0.07;
      const crackFreq = 900 + Math.random() * 2600;
      this._playNoise({
        noiseType: 'white',
        startTime: now + delay,
        duration: 0.04 + Math.random() * 0.05,
        attack: 0.002,
        gain: 0.18 * (1 - i * 0.08),
        filterType: 'bandpass',
        filterFreq: crackFreq,
        filterQ: 3.5
      });
    }
  }

  /**
   * Confetti Gun: festive party popper pop followed immediately by an
   * unmistakable Happy Birthday melody on bright chime/synth bells!
   */
  playConfetti() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Party popper POP + sparkly confetti air fizz
    this._playTone({
      type: 'sine',
      freq: 170,
      endFreq: 620,
      startTime: now,
      duration: 0.055,
      attack: 0.002,
      gain: 0.6
    });
    this._playNoise({
      noiseType: 'white',
      startTime: now + 0.01,
      duration: 0.24,
      attack: 0.004,
      gain: 0.42,
      filterType: 'highpass',
      filterFreq: 2400,
      filterEndFreq: 5500
    });
    // Sparkle pop glissando
    const sparkles = [NOTE_FREQ.C6, NOTE_FREQ.E6, NOTE_FREQ.G6, NOTE_FREQ.C7];
    sparkles.forEach((f, idx) => {
      this._playTone({
        type: 'sine',
        freq: f,
        startTime: now + 0.02 + idx * 0.028,
        duration: 0.16,
        attack: 0.003,
        gain: 0.12
      });
    });

    // 2. Cheerful Happy Birthday melody on bright chime/synth bells!
    // Phrase 1: G4 G4 A4 G4 C5 B4
    // Phrase 2: G4 G4 A4 G4 D5 C5
    // Phrase 3: G4 G4 G5 E5 C5 B4 A4
    // Phrase 4: F5 F5 E5 C5 D5 C5
    const beat = 0.27;
    const melody = [
      // Phrase 1
      ['G4', 0.68], ['G4', 0.32], ['A4', 1.0], ['G4', 1.0], ['C5', 1.0], ['B4', 1.9],
      // Phrase 2
      ['G4', 0.68], ['G4', 0.32], ['A4', 1.0], ['G4', 1.0], ['D5', 1.0], ['C5', 1.9],
      // Phrase 3
      ['G4', 0.68], ['G4', 0.32], ['G5', 1.0], ['E5', 1.0], ['C5', 1.0], ['B4', 1.0], ['A4', 1.75],
      // Phrase 4
      ['F5', 0.68], ['F5', 0.32], ['E5', 1.0], ['C5', 1.0], ['D5', 1.0], ['C5', 2.4]
    ];

    // Gentle accompaniment bass chime on key phrase downbeats (note index -> bass note)
    const bassAccents = {
      2: 'C4',
      5: 'G4',
      8: 'G4',
      11: 'C4',
      14: 'C4',
      18: 'F4',
      21: 'C4',
      23: 'G4',
      24: 'C4'
    };

    let cursor = now + 0.16;
    for (let i = 0; i < melody.length; i++) {
      const [noteName, beats] = melody[i];
      const freq = NOTE_FREQ[noteName];
      const stepDur = beats * beat;
      const ringDur = Math.max(stepDur * 1.15, 0.24);

      // Bright chime bell fundamental (triangle)
      this._playTone({
        type: 'triangle',
        freq,
        startTime: cursor,
        duration: ringDur,
        attack: 0.005,
        gain: 0.26
      });
      // Bell octave chime shimmer (sine 2x)
      this._playTone({
        type: 'sine',
        freq: freq * 2,
        startTime: cursor,
        duration: ringDur * 0.72,
        attack: 0.003,
        gain: 0.13
      });
      // Crisp metallic glockenspiel ping (sine 3x)
      this._playTone({
        type: 'sine',
        freq: freq * 3,
        startTime: cursor,
        duration: Math.min(0.14, ringDur * 0.35),
        attack: 0.002,
        gain: 0.045
      });

      // Soft warm chord root pulse
      if (bassAccents[i]) {
        this._playTone({
          type: 'sine',
          freq: NOTE_FREQ[bassAccents[i]] * 0.5,
          startTime: cursor,
          duration: Math.max(0.45, stepDur),
          attack: 0.015,
          gain: 0.14
        });
      }

      cursor += stepDur;
    }
  }

  /**
   * Show-ur-self Gun: eerie descending sci-fi/magic warble + spider hiss + rapid scuttle clicks.
   */
  playSpiderTransform() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Eerie descending FM sci-fi/magic warble
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(920, now);
    osc1.frequency.exponentialRampToValueAtTime(135, now + 0.88);
    osc2.frequency.setValueAtTime(615, now);
    osc2.frequency.exponentialRampToValueAtTime(92, now + 0.88);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(18, now);
    lfo.frequency.linearRampToValueAtTime(9, now + 0.88);
    lfoGain.gain.setValueAtTime(75, now);
    lfoGain.gain.linearRampToValueAtTime(22, now + 0.88);

    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.88);
    filter.Q.setValueAtTime(4.2, now);

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(0.38, now + 0.04);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(amp);
    amp.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);
    osc1.stop(now + 0.95);
    osc2.stop(now + 0.95);
    lfo.stop(now + 0.95);

    // 2. Creepy spider hiss
    this._playNoise({
      noiseType: 'white',
      startTime: now + 0.18,
      duration: 0.52,
      attack: 0.04,
      gain: 0.34,
      filterType: 'bandpass',
      filterFreq: 4800,
      filterEndFreq: 2600,
      filterQ: 5.0
    });

    // 3. Rapid chitin clicking scuttle sounds
    let clickTime = now + 0.34;
    for (let i = 0; i < 12; i++) {
      const f = 1500 + (i % 3) * 650 + Math.random() * 450;
      this._playTone({
        type: 'square',
        freq: f,
        endFreq: f * 0.45,
        startTime: clickTime,
        duration: 0.024,
        attack: 0.002,
        gain: 0.17,
        filterType: 'bandpass',
        filterFreq: f,
        filterQ: 6.0
      });
      this._playNoise({
        noiseType: 'white',
        startTime: clickTime,
        duration: 0.018,
        attack: 0.001,
        gain: 0.14,
        filterType: 'highpass',
        filterFreq: 2800
      });
      clickTime += 0.052 + Math.random() * 0.028;
    }
  }

  /**
   * Cat Revenge Gun: chorus of funny angry cat meows + sharp scratch swipes +
   * comedic rising fling whistle + HUGE water splash noise burst!
   */
  playCatRevenge() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Chorus of 4 overlapping angry cartoon cat yowls/meows (0.04s - 1.05s)
    const cats = [
      { delay: 0.03, base: 540, peak: 980, end: 420, dur: 0.42 },
      { delay: 0.18, base: 680, peak: 1180, end: 510, dur: 0.38 },
      { delay: 0.42, base: 490, peak: 890, end: 370, dur: 0.44 },
      { delay: 0.64, base: 740, peak: 1290, end: 580, dur: 0.36 }
    ];
    for (const c of cats) {
      this._synthAngryCatYowl(now + c.delay, c.base, c.peak, c.end, c.dur, 0.25);
    }

    // 2. Sharp cartoon scratch swipes (0.25s - 1.02s)
    const scratches = [0.25, 0.41, 0.57, 0.75, 0.92];
    for (let i = 0; i < scratches.length; i++) {
      const st = now + scratches[i];
      this._playNoise({
        noiseType: 'white',
        startTime: st,
        duration: 0.085,
        attack: 0.004,
        gain: 0.32,
        filterType: 'bandpass',
        filterFreq: 2600 + (i % 2) * 1200,
        filterEndFreq: 6400,
        filterQ: 4.5
      });
      this._playTone({
        type: 'sawtooth',
        freq: 1400 + i * 140,
        endFreq: 480,
        startTime: st,
        duration: 0.06,
        attack: 0.002,
        gain: 0.12,
        filterType: 'highpass',
        filterFreq: 1100
      });
    }

    // 3. Comedic rising -> arching slide-whistle as cats hurl Oma Chi into the river! (1.08s - 1.92s)
    const wStart = now + 1.08;
    const wOsc = ctx.createOscillator();
    const wGain = ctx.createGain();
    wOsc.type = 'sine';
    wOsc.frequency.setValueAtTime(380, wStart);
    wOsc.frequency.exponentialRampToValueAtTime(1680, wStart + 0.42);
    wOsc.frequency.exponentialRampToValueAtTime(310, wStart + 0.85);

    wGain.gain.setValueAtTime(0.0001, wStart);
    wGain.gain.linearRampToValueAtTime(0.26, wStart + 0.04);
    wGain.gain.setValueAtTime(0.24, wStart + 0.65);
    wGain.gain.exponentialRampToValueAtTime(0.0001, wStart + 0.87);

    wOsc.connect(wGain);
    wGain.connect(this.masterGain);
    wOsc.start(wStart);
    wOsc.stop(wStart + 0.9);

    // 4. HUGE water splash noise burst synced to river landing (~1.95s)!
    this._synthSplashAt(now + 1.95, 1.35);
  }

  /**
   * Internal helper for an angry nasal FM cat yowl/meow.
   */
  _synthAngryCatYowl(startTime, baseFreq, peakFreq, endFreq, duration, gainVal = 0.28) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = Math.max(ctx.currentTime, startTime);
    const tPeak = t0 + duration * 0.36;
    const tEnd = t0 + duration;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(baseFreq, t0);
    osc.frequency.exponentialRampToValueAtTime(peakFreq, tPeak);
    osc.frequency.exponentialRampToValueAtTime(endFreq, tEnd);

    // Snarly FM pitch vibrato
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vib.type = 'sine';
    vib.frequency.setValueAtTime(27, t0);
    vibGain.gain.setValueAtTime(36, t0);
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    // Nasal formant bandpass sweep ("MRR-YAAOW!")
    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.Q.setValueAtTime(5.8, t0);
    formant.frequency.setValueAtTime(baseFreq * 1.9, t0);
    formant.frequency.exponentialRampToValueAtTime(peakFreq * 2.1, tPeak);
    formant.frequency.exponentialRampToValueAtTime(endFreq * 1.6, tEnd);

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(gainVal, t0 + 0.035);
    amp.gain.setValueAtTime(gainVal * 0.9, tPeak);
    amp.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    osc.connect(formant);
    formant.connect(amp);
    amp.connect(this.masterGain);

    osc.start(t0);
    vib.start(t0);
    osc.stop(tEnd + 0.02);
    vib.stop(tEnd + 0.02);
  }

  /**
   * Internal helper for rich layered water splash at a scheduled time.
   */
  _synthSplashAt(startTime, scale = 1.0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = Math.max(ctx.currentTime, startTime);

    // Heavy plunge thump
    this._playTone({
      type: 'sine',
      freq: 145,
      endFreq: 42,
      startTime: t0,
      duration: 0.24 * scale,
      attack: 0.005,
      gain: Math.min(0.85, 0.52 * scale)
    });

    // Main water surge body
    this._playNoise({
      noiseType: 'pink',
      startTime: t0,
      duration: 0.72 * scale,
      attack: 0.012,
      gain: Math.min(0.88, 0.62 * scale),
      filterType: 'bandpass',
      filterFreq: 1650,
      filterEndFreq: 420,
      filterQ: 0.85
    });

    // Bright airborne spray hiss
    this._playNoise({
      noiseType: 'white',
      startTime: t0 + 0.02,
      duration: 0.55 * scale,
      attack: 0.018,
      gain: Math.min(0.65, 0.42 * scale),
      filterType: 'highpass',
      filterFreq: 2500,
      filterEndFreq: 1200
    });

    // Water droplets & bubbles
    const dropCount = scale > 1.1 ? 8 : 5;
    for (let i = 0; i < dropCount; i++) {
      const dt = t0 + 0.08 + i * 0.075 + Math.random() * 0.05;
      const base = 320 + Math.random() * 480;
      this._playTone({
        type: 'sine',
        freq: base,
        endFreq: base * 2.15,
        startTime: dt,
        duration: 0.055,
        attack: 0.004,
        gain: 0.14
      });
    }
  }

  // =========================================================================
  // MOVEMENT, INTERACTION & UI SOUNDS
  // =========================================================================

  playJump() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this._playTone({
      type: 'sine',
      freq: 175,
      endFreq: 490,
      startTime: now,
      duration: 0.14,
      attack: 0.005,
      gain: 0.3
    });
    this._playTone({
      type: 'triangle',
      freq: 260,
      endFreq: 620,
      startTime: now + 0.015,
      duration: 0.1,
      attack: 0.005,
      gain: 0.12
    });
  }

  playFootstep() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._footstepToggle = !this._footstepToggle;
    const pitchJitter = (this._footstepToggle ? 1.05 : 0.94) + (Math.random() * 0.08 - 0.04);

    this._playTone({
      type: 'sine',
      freq: 112 * pitchJitter,
      endFreq: 52 * pitchJitter,
      startTime: now,
      duration: 0.055,
      attack: 0.003,
      gain: 0.17
    });
    this._playNoise({
      noiseType: 'pink',
      startTime: now,
      duration: 0.04,
      attack: 0.003,
      gain: 0.09,
      filterType: 'lowpass',
      filterFreq: 720 * pitchJitter
    });
  }

  playPush() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this._playTone({
      type: 'triangle',
      freq: 145,
      endFreq: 58,
      startTime: now,
      duration: 0.16,
      attack: 0.004,
      gain: 0.48
    });
    this._playNoise({
      noiseType: 'brown',
      startTime: now,
      duration: 0.18,
      attack: 0.008,
      gain: 0.35,
      filterType: 'lowpass',
      filterFreq: 900,
      filterEndFreq: 260
    });
  }

  /**
   * Series of descending comical cartoon thuds + spring BOING!
   */
  playStairTumble() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const thuds = [
      { t: 0.00, f: 210, g: 0.46 },
      { t: 0.13, f: 185, g: 0.48 },
      { t: 0.25, f: 162, g: 0.50 },
      { t: 0.36, f: 140, g: 0.52 },
      { t: 0.48, f: 118, g: 0.54 },
      { t: 0.61, f: 96,  g: 0.62 }
    ];

    for (const step of thuds) {
      const ts = now + step.t;
      this._playTone({
        type: 'sine',
        freq: step.f,
        endFreq: 42,
        startTime: ts,
        duration: 0.11,
        attack: 0.003,
        gain: step.g
      });
      // Wood-stair clatter bump
      this._playNoise({
        noiseType: 'pink',
        startTime: ts,
        duration: 0.075,
        attack: 0.002,
        gain: 0.24,
        filterType: 'bandpass',
        filterFreq: 480 + step.f,
        filterQ: 2.2
      });
    }

    // Final hilarious cartoon BOING!
    const bStart = now + 0.74;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const amp = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, bStart);
    osc.frequency.exponentialRampToValueAtTime(480, bStart + 0.14);
    osc.frequency.exponentialRampToValueAtTime(260, bStart + 0.48);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(19, bStart);
    lfoGain.gain.setValueAtTime(55, bStart);
    lfoGain.gain.exponentialRampToValueAtTime(5, bStart + 0.48);

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    amp.gain.setValueAtTime(0.0001, bStart);
    amp.gain.linearRampToValueAtTime(0.42, bStart + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, bStart + 0.5);

    osc.connect(amp);
    amp.connect(this.masterGain);
    osc.start(bStart);
    lfo.start(bStart);
    osc.stop(bStart + 0.52);
    lfo.stop(bStart + 0.52);
  }

  playCoin() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this._playTone({
      type: 'sine',
      freq: NOTE_FREQ.B5,
      startTime: now,
      duration: 0.11,
      attack: 0.003,
      gain: 0.28
    });
    this._playTone({
      type: 'triangle',
      freq: NOTE_FREQ.E6,
      startTime: now + 0.075,
      duration: 0.34,
      attack: 0.003,
      gain: 0.32
    });
    this._playTone({
      type: 'sine',
      freq: NOTE_FREQ.E6 * 2,
      startTime: now + 0.075,
      duration: 0.2,
      attack: 0.003,
      gain: 0.1
    });
  }

  playBuy() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [NOTE_FREQ.E5, NOTE_FREQ.Gs5, NOTE_FREQ.B5, NOTE_FREQ.E6];
    notes.forEach((f, i) => {
      this._playTone({
        type: 'triangle',
        freq: f,
        startTime: now + i * 0.055,
        duration: i === notes.length - 1 ? 0.38 : 0.14,
        attack: 0.004,
        gain: 0.26
      });
    });

    // Cash-register chime jingle
    this._playNoise({
      noiseType: 'white',
      startTime: now + 0.14,
      duration: 0.12,
      attack: 0.004,
      gain: 0.14,
      filterType: 'highpass',
      filterFreq: 4200
    });
  }

  playButton() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this._playTone({
      type: 'sine',
      freq: 620,
      endFreq: 920,
      startTime: now,
      duration: 0.055,
      attack: 0.003,
      gain: 0.2
    });
  }

  playError() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this._playTone({
      type: 'sawtooth',
      freq: 220,
      endFreq: 195,
      startTime: now,
      duration: 0.12,
      attack: 0.005,
      gain: 0.24,
      filterType: 'lowpass',
      filterFreq: 780
    });
    this._playTone({
      type: 'sawtooth',
      freq: 165,
      endFreq: 135,
      startTime: now + 0.12,
      duration: 0.18,
      attack: 0.005,
      gain: 0.26,
      filterType: 'lowpass',
      filterFreq: 640
    });
  }

  // =========================================================================
  // LEVEL 4 ELECTRIC RAZOR LOOP
  // =========================================================================

  /**
   * Starts a continuous looping electric hair-clipper hum/buzz.
   */
  playRazorStart() {
    const ctx = this._ensureContext();
    if (!ctx || this._razorNodes) return;
    const now = ctx.currentTime;

    const oscMain = ctx.createOscillator();
    oscMain.type = 'sawtooth';
    oscMain.frequency.setValueAtTime(112, now);

    const oscBlade = ctx.createOscillator();
    oscBlade.type = 'square';
    oscBlade.frequency.setValueAtTime(224, now);
    oscBlade.detune.setValueAtTime(7, now);

    // Subtle clipper blade vibration flutter
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(56, now);
    lfoGain.gain.setValueAtTime(14, now);
    lfo.connect(lfoGain);
    lfoGain.connect(oscMain.frequency);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(740, now);
    bp.Q.setValueAtTime(1.8, now);

    // High blade rattle hiss
    const noiseBuf = this._getNoiseBuffer('white');
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(2900, now);
    noiseFilter.Q.setValueAtTime(2.6, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.08, now);

    const razorGain = ctx.createGain();
    razorGain.gain.setValueAtTime(0.0001, now);
    razorGain.gain.linearRampToValueAtTime(0.24, now + 0.06);

    oscMain.connect(bp);
    oscBlade.connect(bp);
    bp.connect(razorGain);

    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(razorGain);

    razorGain.connect(this.masterGain);

    oscMain.start(now);
    oscBlade.start(now);
    lfo.start(now);
    noiseSrc.start(now);

    this._razorNodes = {
      oscMain,
      oscBlade,
      lfo,
      lfoGain,
      bp,
      noiseSrc,
      noiseFilter,
      noiseGain,
      razorGain
    };
  }

  /**
   * Stops the looping electric razor hum cleanly.
   */
  playRazorStop() {
    const nodes = this._razorNodes;
    if (!nodes) return;
    this._razorNodes = null;

    const ctx = this.ctx;
    const stopTime = ctx ? ctx.currentTime + 0.06 : 0;

    try {
      if (ctx) {
        const now = ctx.currentTime;
        nodes.razorGain.gain.cancelScheduledValues(now);
        nodes.razorGain.gain.setValueAtTime(Math.max(0.0001, nodes.razorGain.gain.value), now);
        nodes.razorGain.gain.exponentialRampToValueAtTime(0.0001, stopTime);
      }
    } catch (_) {
      // Ignore scheduling errors
    }

    const cleanup = () => {
      for (const src of [nodes.oscMain, nodes.oscBlade, nodes.lfo, nodes.noiseSrc]) {
        try { src.stop(); } catch (_) {}
        try { src.disconnect(); } catch (_) {}
      }
      for (const n of [nodes.lfoGain, nodes.bp, nodes.noiseFilter, nodes.noiseGain, nodes.razorGain]) {
        try { n.disconnect(); } catch (_) {}
      }
    };

    if (ctx) {
      setTimeout(cleanup, 90);
    } else {
      cleanup();
    }
  }

  // =========================================================================
  // COMEDY, ACTION & ANIMAL SOUNDS
  // =========================================================================

  playPencilDraw() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const jitter = 2700 + Math.random() * 1400;

    this._playNoise({
      noiseType: 'pink',
      startTime: now,
      duration: 0.048,
      attack: 0.004,
      gain: 0.16,
      filterType: 'bandpass',
      filterFreq: jitter,
      filterQ: 2.8
    });
  }

  /**
   * Gagging throat sound + comedic wet splat ("BLEGH!").
   */
  playSpitOut() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Gagging voice wobble
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.linearRampToValueAtTime(245, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(98, now + 0.22);

    filter.type = 'bandpass';
    filter.Q.setValueAtTime(4.2, now);
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(1350, now + 0.11);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.22);

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(0.32, now + 0.03);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);

    osc.connect(filter);
    filter.connect(amp);
    amp.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);

    // Wet "BLEGH!" splat
    const tSplat = now + 0.18;
    this._playNoise({
      noiseType: 'white',
      startTime: tSplat,
      duration: 0.26,
      attack: 0.005,
      gain: 0.45,
      filterType: 'bandpass',
      filterFreq: 1900,
      filterEndFreq: 280,
      filterQ: 3.5
    });
    this._playTone({
      type: 'triangle',
      freq: 310,
      endFreq: 68,
      startTime: tSplat,
      duration: 0.18,
      attack: 0.004,
      gain: 0.34
    });
    // Wet little squelch bubbles
    for (let i = 0; i < 3; i++) {
      this._playTone({
        type: 'sine',
        freq: 240 + i * 110,
        endFreq: 620 + i * 140,
        startTime: tSplat + 0.04 + i * 0.045,
        duration: 0.045,
        attack: 0.003,
        gain: 0.14
      });
    }
  }

  playWaterSplash() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    this._synthSplashAt(ctx.currentTime, 1.0);
  }

  playSlimeSplat() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this._playNoise({
      noiseType: 'white',
      startTime: now,
      duration: 0.25,
      attack: 0.004,
      gain: 0.42,
      filterType: 'bandpass',
      filterFreq: 1700,
      filterEndFreq: 220,
      filterQ: 5.2
    });
    this._playTone({
      type: 'sine',
      freq: 270,
      endFreq: 75,
      startTime: now,
      duration: 0.19,
      attack: 0.004,
      gain: 0.36
    });
    // Gooey wet suction pops
    this._playTone({
      type: 'sine',
      freq: 190,
      endFreq: 520,
      startTime: now + 0.06,
      duration: 0.06,
      attack: 0.003,
      gain: 0.2
    });
    this._playTone({
      type: 'sine',
      freq: 290,
      endFreq: 680,
      startTime: now + 0.12,
      duration: 0.055,
      attack: 0.003,
      gain: 0.15
    });
  }

  /**
   * Hilarious frantic high-pitched cartoon panic scream!
   */
  playScream() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const formant = ctx.createBiquadFilter();
    const amp = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';

    // Frantic cartoon pitch contour: shoot up high, shriek, wobble down with squeak!
    osc1.frequency.setValueAtTime(660, now);
    osc1.frequency.exponentialRampToValueAtTime(1420, now + 0.14);
    osc1.frequency.linearRampToValueAtTime(1260, now + 0.48);
    osc1.frequency.exponentialRampToValueAtTime(1580, now + 0.62);
    osc1.frequency.exponentialRampToValueAtTime(740, now + 0.80);

    osc2.frequency.setValueAtTime(665, now);
    osc2.frequency.exponentialRampToValueAtTime(1430, now + 0.14);
    osc2.frequency.linearRampToValueAtTime(1270, now + 0.48);
    osc2.frequency.exponentialRampToValueAtTime(1595, now + 0.62);
    osc2.frequency.exponentialRampToValueAtTime(745, now + 0.80);

    // Wild panic vibrato
    vib.type = 'sine';
    vib.frequency.setValueAtTime(25, now);
    vibGain.gain.setValueAtTime(85, now);
    vib.connect(vibGain);
    vibGain.connect(osc1.frequency);
    vibGain.connect(osc2.frequency);

    formant.type = 'bandpass';
    formant.Q.setValueAtTime(3.2, now);
    formant.frequency.setValueAtTime(1600, now);
    formant.frequency.exponentialRampToValueAtTime(2550, now + 0.18);
    formant.frequency.linearRampToValueAtTime(1900, now + 0.78);

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(0.38, now + 0.04);
    amp.gain.setValueAtTime(0.34, now + 0.58);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.82);

    osc1.connect(formant);
    osc2.connect(formant);
    formant.connect(amp);
    amp.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    vib.start(now);
    osc1.stop(now + 0.85);
    osc2.stop(now + 0.85);
    vib.stop(now + 0.85);
  }

  playDogBark(pitch = 1.0) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const p = Math.max(0.45, Math.min(2.4, Number.isFinite(pitch) ? pitch : 1.0));

    // Punchy "RUFF!" voice burst
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(230 * p, now);
    osc.frequency.exponentialRampToValueAtTime(410 * p, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(135 * p, now + 0.16);

    filter.type = 'bandpass';
    filter.Q.setValueAtTime(2.6, now);
    filter.frequency.setValueAtTime(620 * p, now);
    filter.frequency.exponentialRampToValueAtTime(1250 * p, now + 0.05);
    filter.frequency.exponentialRampToValueAtTime(420 * p, now + 0.16);

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(0.46, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);

    osc.connect(filter);
    filter.connect(amp);
    amp.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.19);

    // Snappy breathy bark transient
    this._playNoise({
      noiseType: 'pink',
      startTime: now,
      duration: 0.08,
      attack: 0.004,
      gain: 0.22,
      filterType: 'bandpass',
      filterFreq: 950 * p,
      filterQ: 1.5
    });
  }

  playCatMeow() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.14;
    this._synthAngryCatYowl(now, 540 * jitter, 850 * jitter, 460 * jitter, 0.38, 0.28);
  }

  playStorkSquawk() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const amLfo = ctx.createOscillator();
    const amDepth = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(490, now);
    osc.frequency.exponentialRampToValueAtTime(790, now + 0.1);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.33);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450, now);
    filter.frequency.exponentialRampToValueAtTime(980, now + 0.33);
    filter.Q.setValueAtTime(4.8, now);

    // Squawky throat rattle modulation
    amLfo.type = 'square';
    amLfo.frequency.setValueAtTime(34, now);
    amDepth.gain.setValueAtTime(0.11, now);

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(0.34, now + 0.025);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    amLfo.connect(amDepth);
    amDepth.connect(amp.gain);

    osc.connect(filter);
    filter.connect(amp);
    amp.connect(this.masterGain);

    osc.start(now);
    amLfo.start(now);
    osc.stop(now + 0.37);
    amLfo.stop(now + 0.37);
  }

  playCarEngineTick() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this._playTone({
      type: 'triangle',
      freq: 64 + Math.random() * 8,
      endFreq: 42,
      startTime: now,
      duration: 0.065,
      attack: 0.004,
      gain: 0.24,
      filterType: 'lowpass',
      filterFreq: 210
    });
    this._playNoise({
      noiseType: 'brown',
      startTime: now,
      duration: 0.055,
      attack: 0.003,
      gain: 0.16,
      filterType: 'bandpass',
      filterFreq: 320,
      filterQ: 2.0
    });
  }

  // =========================================================================
  // DRAMA, EXPLOSIVES, VENTS & HORROR SOUNDS
  // =========================================================================

  /**
   * Dramatic angry bass slam & ominous brass sting for Opa Ruud!
   */
  playOpaAngry() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Heavy bass slam
    this._playTone({
      type: 'sine',
      freq: 120,
      endFreq: 30,
      startTime: now,
      duration: 0.55,
      attack: 0.004,
      gain: 0.8
    });
    this._playNoise({
      noiseType: 'brown',
      startTime: now,
      duration: 0.26,
      attack: 0.003,
      gain: 0.45,
      filterType: 'lowpass',
      filterFreq: 480
    });

    // Dramatic angry brass chord sting (low A + E + tense tritone Bb)
    const brassNotes = [NOTE_FREQ.A2, NOTE_FREQ.E3, NOTE_FREQ.Bb3];
    for (const freq of brassNotes) {
      this._playTone({
        type: 'sawtooth',
        freq,
        endFreq: freq * 0.97,
        startTime: now + 0.02,
        duration: 0.78,
        attack: 0.025,
        gain: 0.22,
        filterType: 'lowpass',
        filterFreq: 2100,
        filterEndFreq: 420,
        filterQ: 2.4
      });
    }
  }

  playBombTick(urgent = false) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Mechanical tick click
    this._playNoise({
      noiseType: 'white',
      startTime: now,
      duration: 0.018,
      attack: 0.001,
      gain: urgent ? 0.26 : 0.16,
      filterType: 'highpass',
      filterFreq: 3000
    });

    if (urgent) {
      // High urgent double-pip alarm beep
      this._playTone({
        type: 'square',
        freq: 1680,
        startTime: now,
        duration: 0.055,
        attack: 0.002,
        gain: 0.24,
        filterType: 'lowpass',
        filterFreq: 3400
      });
      this._playTone({
        type: 'square',
        freq: 1960,
        startTime: now + 0.075,
        duration: 0.055,
        attack: 0.002,
        gain: 0.24,
        filterType: 'lowpass',
        filterFreq: 3600
      });
    } else {
      // Crisp steady countdown beep
      this._playTone({
        type: 'sine',
        freq: 1060,
        startTime: now,
        duration: 0.06,
        attack: 0.002,
        gain: 0.22
      });
    }
  }

  /**
   * Giant earth-shaking house detonation!
   */
  playHouseBoom() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Tectonic sub-bass wave
    this._playTone({
      type: 'sine',
      freq: 90,
      endFreq: 18,
      startTime: now,
      duration: 2.2,
      attack: 0.008,
      gain: 0.95
    });
    this._playTone({
      type: 'sawtooth',
      freq: 74,
      endFreq: 22,
      startTime: now,
      duration: 1.5,
      attack: 0.006,
      gain: 0.42,
      filterType: 'lowpass',
      filterFreq: 240,
      filterEndFreq: 60
    });

    // Huge detonation blast roar
    this._playNoise({
      noiseType: 'brown',
      startTime: now,
      duration: 2.5,
      attack: 0.015,
      gain: 0.9,
      filterType: 'lowpass',
      filterFreq: 1300,
      filterEndFreq: 75,
      filterQ: 1.1
    });
    this._playNoise({
      noiseType: 'white',
      startTime: now,
      duration: 0.35,
      attack: 0.003,
      gain: 0.72,
      filterType: 'lowpass',
      filterFreq: 3800,
      filterEndFreq: 420
    });

    // Collapsing roof/debris rumble cascade
    for (let i = 0; i < 14; i++) {
      const dt = 0.24 + i * 0.125 + Math.random() * 0.08;
      this._playNoise({
        noiseType: i % 2 === 0 ? 'pink' : 'white',
        startTime: now + dt,
        duration: 0.09 + Math.random() * 0.11,
        attack: 0.004,
        gain: Math.max(0.06, 0.32 * (1 - i * 0.055)),
        filterType: 'bandpass',
        filterFreq: 420 + Math.random() * 2100,
        filterQ: 2.2
      });
    }
  }

  /**
   * Metallic ratchet/screw turn clicks + vent grate clatter.
   */
  playVentUnscrew() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 4 rhythmic screwdriver/ratchet clicks
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.105;
      this._playNoise({
        noiseType: 'white',
        startTime: t,
        duration: 0.028,
        attack: 0.002,
        gain: 0.24,
        filterType: 'bandpass',
        filterFreq: 3100 + i * 240,
        filterQ: 7.5
      });
      this._playTone({
        type: 'triangle',
        freq: 2200 + i * 190,
        endFreq: 1400,
        startTime: t,
        duration: 0.026,
        attack: 0.002,
        gain: 0.14
      });
    }

    // Metallic grate pop & clatter
    const tClatter = now + 0.45;
    const metallicPartials = [380, 665, 1140, 1780];
    metallicPartials.forEach((f, idx) => {
      this._playTone({
        type: 'triangle',
        freq: f,
        endFreq: f * 0.94,
        startTime: tClatter + idx * 0.012,
        duration: 0.24 - idx * 0.03,
        attack: 0.003,
        gain: 0.16 / (idx * 0.4 + 1)
      });
    });
    this._playNoise({
      noiseType: 'white',
      startTime: tClatter,
      duration: 0.16,
      attack: 0.003,
      gain: 0.26,
      filterType: 'bandpass',
      filterFreq: 1850,
      filterEndFreq: 950,
      filterQ: 3.5
    });
  }

  /**
   * Hollow metallic air-duct crawl thump.
   */
  playVentCrawl() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;

    // Hollow sheet-metal thump
    this._playTone({
      type: 'sine',
      freq: 155 * jitter,
      endFreq: 76 * jitter,
      startTime: now,
      duration: 0.14,
      attack: 0.004,
      gain: 0.26
    });
    // Tinny duct resonance overtone
    this._playTone({
      type: 'triangle',
      freq: 335 * jitter,
      endFreq: 295 * jitter,
      startTime: now,
      duration: 0.15,
      attack: 0.004,
      gain: 0.12,
      filterType: 'bandpass',
      filterFreq: 340 * jitter,
      filterQ: 8.5
    });
    this._playNoise({
      noiseType: 'pink',
      startTime: now,
      duration: 0.07,
      attack: 0.003,
      gain: 0.12,
      filterType: 'bandpass',
      filterFreq: 880 * jitter,
      filterQ: 4.0
    });
  }

  /**
   * Genuinely terrifying layered horror jumpscare:
   * 70ms sub-audible dread vacuum drop -> 1.55s explosive banshee terror assault
   * (saturated sub-bass slam, 5-oscillator microtonal tritone banshee shriek cluster,
   * harsh metallic horror violin/claw screech, clipped sweeping static roar,
   * secondary terror spike at +0.38s, and a haunting descending horror reverb tail).
   */
  playJumpscare() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const tHit = now + 0.070;      // 70ms dread vacuum drop -> explosive impact
    const tSpike = tHit + 0.380;   // Secondary sudden terror spike so it shocks twice!
    const tAssaultEnd = tHit + 1.55;

    // Master horror bus + haunting dark convolver reverb bus
    const horrorBus = ctx.createGain();
    horrorBus.gain.setValueAtTime(1.0, now);
    horrorBus.connect(this.masterGain);

    const reverbSend = ctx.createGain();
    reverbSend.gain.setValueAtTime(0.52, now);

    const reverbFilter = ctx.createBiquadFilter();
    reverbFilter.type = 'lowpass';
    reverbFilter.frequency.setValueAtTime(3400, tHit);
    reverbFilter.frequency.exponentialRampToValueAtTime(1100, tAssaultEnd);
    reverbFilter.frequency.exponentialRampToValueAtTime(280, tAssaultEnd + 0.95);
    reverbFilter.Q.setValueAtTime(1.6, tHit);

    const reverbWet = ctx.createGain();
    reverbWet.gain.setValueAtTime(0.0001, now);
    reverbWet.gain.setValueAtTime(0.0001, tHit);
    reverbWet.gain.linearRampToValueAtTime(0.62, tHit + 0.06);
    reverbWet.gain.setValueAtTime(0.62, tSpike);
    reverbWet.gain.linearRampToValueAtTime(0.68, tSpike + 0.04);
    reverbWet.gain.exponentialRampToValueAtTime(0.0001, tAssaultEnd + 1.15);

    if (typeof ctx.createConvolver === 'function') {
      const convolver = ctx.createConvolver();
      convolver.buffer = this._getHorrorReverbBuffer();
      reverbSend.connect(convolver);
      convolver.connect(reverbFilter);
    } else {
      reverbSend.connect(reverbFilter);
    }
    reverbFilter.connect(reverbWet);
    reverbWet.connect(this.masterGain);

    // -----------------------------------------------------------------------
    // 0. IMMEDIATE 70ms SUB-AUDIBLE DREAD VACUUM DROP (air sucked out!)
    // -----------------------------------------------------------------------
    const vacOsc = ctx.createOscillator();
    const vacGain = ctx.createGain();
    vacOsc.type = 'sine';
    vacOsc.frequency.setValueAtTime(46, now);
    vacOsc.frequency.exponentialRampToValueAtTime(17, tHit - 0.004);
    vacGain.gain.setValueAtTime(0.0001, now);
    vacGain.gain.linearRampToValueAtTime(0.28, tHit - 0.010);
    vacGain.gain.exponentialRampToValueAtTime(0.0001, tHit - 0.002);
    vacOsc.connect(vacGain);
    vacGain.connect(horrorBus);
    vacOsc.start(now);
    vacOsc.stop(tHit);

    // Reverse suction vacuum inhale that slams shut 3ms before the blast
    const vacNoise = ctx.createBufferSource();
    vacNoise.buffer = this._getNoiseBuffer('brown');
    vacNoise.loop = true;
    const vacFilter = ctx.createBiquadFilter();
    vacFilter.type = 'lowpass';
    vacFilter.frequency.setValueAtTime(980, now);
    vacFilter.frequency.exponentialRampToValueAtTime(95, tHit - 0.004);
    vacFilter.Q.setValueAtTime(3.2, now);
    const vacNoiseGain = ctx.createGain();
    vacNoiseGain.gain.setValueAtTime(0.0001, now);
    vacNoiseGain.gain.exponentialRampToValueAtTime(0.30, tHit - 0.009);
    vacNoiseGain.gain.exponentialRampToValueAtTime(0.0001, tHit - 0.002);
    vacNoise.connect(vacFilter);
    vacFilter.connect(vacNoiseGain);
    vacNoiseGain.connect(horrorBus);
    vacNoise.start(now, Math.random() * 1.2);
    vacNoise.stop(tHit);

    // -----------------------------------------------------------------------
    // 1. MASSIVE SUB-BASS CHEST-PUNCH SLAM (58Hz -> 16Hz saturated sine/tri)
    // -----------------------------------------------------------------------
    const triggerSubSlam = (startAt, peakGain, dur) => {
      const subSine = ctx.createOscillator();
      const subTri = ctx.createOscillator();
      const subSat = this._createDistortion(7.5, '2x');
      const subLP = ctx.createBiquadFilter();
      const subAmp = ctx.createGain();

      subSine.type = 'sine';
      subTri.type = 'triangle';
      subSine.frequency.setValueAtTime(58, startAt);
      subSine.frequency.exponentialRampToValueAtTime(16, startAt + dur * 0.82);
      subTri.frequency.setValueAtTime(58, startAt);
      subTri.detune.setValueAtTime(6, startAt);
      subTri.frequency.exponentialRampToValueAtTime(16, startAt + dur * 0.82);

      subLP.type = 'lowpass';
      subLP.frequency.setValueAtTime(340, startAt);
      subLP.frequency.exponentialRampToValueAtTime(85, startAt + dur);
      subLP.Q.setValueAtTime(1.8, startAt);

      subAmp.gain.setValueAtTime(0.0001, startAt);
      subAmp.gain.linearRampToValueAtTime(peakGain, startAt + 0.003);
      subAmp.gain.exponentialRampToValueAtTime(peakGain * 0.45, startAt + dur * 0.35);
      subAmp.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

      subSine.connect(subSat);
      subTri.connect(subSat);
      subSat.connect(subLP);
      subLP.connect(subAmp);
      subAmp.connect(horrorBus);
      subAmp.connect(reverbSend);

      subSine.start(startAt);
      subTri.start(startAt);
      subSine.stop(startAt + dur + 0.03);
      subTri.stop(startAt + dur + 0.03);

      // Sharp chest-impact transient punch for laptop & headphone slam
      this._playTone({
        type: 'sine',
        freq: 195,
        endFreq: 32,
        startTime: startAt,
        duration: 0.095,
        attack: 0.002,
        gain: peakGain * 0.58,
        destination: horrorBus
      });
    };

    triggerSubSlam(tHit, 0.94, 0.92);

    // -----------------------------------------------------------------------
    // 2. 5-OSCILLATOR SCREAMING DISSONANT BANSHEE HORROR CLUSTER
    //    Microtonal tritone intervals: 520, 740, 1090, 1480, 2150 Hz
    // -----------------------------------------------------------------------
    const bansheeFreqs = [520, 740, 1090, 1480, 2150];
    const bansheeBus = ctx.createGain();
    bansheeBus.gain.setValueAtTime(0.0001, tHit);
    bansheeBus.gain.linearRampToValueAtTime(0.46, tHit + 0.006);
    bansheeBus.gain.linearRampToValueAtTime(0.32, tSpike - 0.025);
    // Violent secondary spike lurch at +0.38s!
    bansheeBus.gain.linearRampToValueAtTime(0.56, tSpike + 0.007);
    bansheeBus.gain.linearRampToValueAtTime(0.40, tHit + 0.92);
    bansheeBus.gain.exponentialRampToValueAtTime(0.0001, tAssaultEnd);

    const bansheeDist = this._createDistortion(15, '2x');
    const bansheePeak = ctx.createBiquadFilter();
    bansheePeak.type = 'peaking';
    bansheePeak.frequency.setValueAtTime(1650, tHit);
    bansheePeak.frequency.linearRampToValueAtTime(2450, tSpike);
    bansheePeak.frequency.exponentialRampToValueAtTime(880, tAssaultEnd);
    bansheePeak.Q.setValueAtTime(2.4, tHit);
    bansheePeak.gain.setValueAtTime(7.5, tHit);

    bansheeBus.connect(bansheeDist);
    bansheeDist.connect(bansheePeak);
    bansheePeak.connect(horrorBus);
    bansheePeak.connect(reverbSend);

    const fmRates = [73, 107, 149, 193, 257];
    const lfoRates = [13.7, 19.3, 24.1, 17.9, 29.3];

    for (let i = 0; i < bansheeFreqs.length; i++) {
      const f = bansheeFreqs[i];
      const osc = ctx.createOscillator();
      const fmOsc = ctx.createOscillator();
      const fmGain = ctx.createGain();
      const pitchLfo = ctx.createOscillator();
      const pitchLfoGain = ctx.createGain();
      const voiceGain = ctx.createGain();

      osc.type = i % 2 === 0 ? 'sawtooth' : 'square';
      // Divergent horror shrieks that wrench violently at +0.38s then collapse
      const bendDir = i % 2 === 0 ? 1.19 : 0.87;
      const spikeDir = i % 2 === 0 ? 1.31 : 0.82;
      osc.frequency.setValueAtTime(f, tHit);
      osc.frequency.exponentialRampToValueAtTime(f * bendDir, tSpike - 0.015);
      osc.frequency.exponentialRampToValueAtTime(f * spikeDir, tSpike + 0.035);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, tAssaultEnd);

      // Screaming inharmonic FM grit
      fmOsc.type = i % 2 === 0 ? 'square' : 'sawtooth';
      fmOsc.frequency.setValueAtTime(fmRates[i], tHit);
      fmOsc.frequency.linearRampToValueAtTime(fmRates[i] * 1.45, tSpike + 0.04);
      fmOsc.frequency.exponentialRampToValueAtTime(fmRates[i] * 0.65, tAssaultEnd);
      fmGain.gain.setValueAtTime(95 + i * 32, tHit);
      fmGain.gain.linearRampToValueAtTime(175 + i * 48, tSpike + 0.02);
      fmGain.gain.exponentialRampToValueAtTime(28, tAssaultEnd);
      fmOsc.connect(fmGain);
      fmGain.connect(osc.frequency);

      // Violent chaotic pitch-bend LFO
      pitchLfo.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
      pitchLfo.frequency.setValueAtTime(lfoRates[i], tHit);
      pitchLfo.frequency.linearRampToValueAtTime(lfoRates[i] * 1.5, tSpike + 0.05);
      pitchLfo.frequency.linearRampToValueAtTime(lfoRates[i] * 0.55, tAssaultEnd);
      pitchLfoGain.gain.setValueAtTime(68 + i * 26, tHit);
      pitchLfoGain.gain.linearRampToValueAtTime(140 + i * 40, tSpike + 0.02);
      pitchLfoGain.gain.exponentialRampToValueAtTime(14, tAssaultEnd);
      pitchLfo.connect(pitchLfoGain);
      pitchLfoGain.connect(osc.frequency);

      voiceGain.gain.setValueAtTime(0.24 - i * 0.016, tHit);
      osc.connect(voiceGain);
      voiceGain.connect(bansheeBus);

      osc.start(tHit);
      fmOsc.start(tHit);
      pitchLfo.start(tHit);
      osc.stop(tAssaultEnd + 0.03);
      fmOsc.stop(tAssaultEnd + 0.03);
      pitchLfo.stop(tAssaultEnd + 0.03);
    }

    // -----------------------------------------------------------------------
    // 3. HARSH HIGH-PASS METALLIC HORROR VIOLIN / CLAW SCREECH
    // -----------------------------------------------------------------------
    const screechHP = ctx.createBiquadFilter();
    screechHP.type = 'highpass';
    screechHP.frequency.setValueAtTime(2350, tHit);
    screechHP.Q.setValueAtTime(5.2, tHit);

    const screechBP = ctx.createBiquadFilter();
    screechBP.type = 'bandpass';
    screechBP.frequency.setValueAtTime(3400, tHit);
    screechBP.frequency.exponentialRampToValueAtTime(5200, tSpike + 0.05);
    screechBP.frequency.exponentialRampToValueAtTime(2200, tAssaultEnd);
    screechBP.Q.setValueAtTime(6.8, tHit);

    const screechAmp = ctx.createGain();
    screechAmp.gain.setValueAtTime(0.0001, tHit);
    screechAmp.gain.linearRampToValueAtTime(0.42, tHit + 0.012);
    screechAmp.gain.linearRampToValueAtTime(0.24, tSpike - 0.02);
    screechAmp.gain.linearRampToValueAtTime(0.50, tSpike + 0.010);
    screechAmp.gain.exponentialRampToValueAtTime(0.0001, tAssaultEnd);

    screechHP.connect(screechBP);
    screechBP.connect(screechAmp);
    screechAmp.connect(horrorBus);
    screechAmp.connect(reverbSend);

    const violinFreqs = [2637, 2794, 3729]; // Razor-sharp E7 / F7 / Bb7 metal clash
    for (let i = 0; i < violinFreqs.length; i++) {
      const vf = violinFreqs[i];
      const vOsc = ctx.createOscillator();
      const bowFm = ctx.createOscillator();
      const bowGain = ctx.createGain();

      vOsc.type = 'sawtooth';
      vOsc.frequency.setValueAtTime(vf, tHit);
      vOsc.frequency.exponentialRampToValueAtTime(vf * (i === 1 ? 1.13 : 1.07), tSpike);
      vOsc.frequency.exponentialRampToValueAtTime(vf * 1.22, tSpike + 0.06);
      vOsc.frequency.exponentialRampToValueAtTime(vf * 0.74, tAssaultEnd);

      bowFm.type = 'sawtooth';
      bowFm.frequency.setValueAtTime(118 + i * 37, tHit);
      bowGain.gain.setValueAtTime(160 + i * 45, tHit);
      bowFm.connect(bowGain);
      bowGain.connect(vOsc.frequency);

      vOsc.connect(screechHP);
      vOsc.start(tHit);
      bowFm.start(tHit);
      vOsc.stop(tAssaultEnd + 0.03);
      bowFm.stop(tAssaultEnd + 0.03);
    }

    // Claw-on-steel metallic scraping noise burst
    this._playNoise({
      noiseType: 'white',
      startTime: tHit,
      duration: 1.38,
      attack: 0.004,
      gain: 0.30,
      filterType: 'highpass',
      filterFreq: 3800,
      filterEndFreq: 2600,
      filterQ: 5.5,
      destination: horrorBus
    });

    // -----------------------------------------------------------------------
    // 4. DISTORTED CLIPPED WHITE-NOISE STATIC ROAR (resonant sweeping BP)
    // -----------------------------------------------------------------------
    const staticSrc = ctx.createBufferSource();
    staticSrc.buffer = this._getNoiseBuffer('white');
    staticSrc.loop = true;

    const staticBP = ctx.createBiquadFilter();
    staticBP.type = 'bandpass';
    staticBP.Q.setValueAtTime(3.8, tHit);
    staticBP.frequency.setValueAtTime(920, tHit);
    staticBP.frequency.exponentialRampToValueAtTime(4100, tHit + 0.16);
    staticBP.frequency.exponentialRampToValueAtTime(720, tSpike - 0.02);
    staticBP.frequency.exponentialRampToValueAtTime(5200, tSpike + 0.03);
    staticBP.frequency.exponentialRampToValueAtTime(380, tAssaultEnd);

    const staticClip = this._createDistortion(38, '2x');
    const staticPostLP = ctx.createBiquadFilter();
    staticPostLP.type = 'lowpass';
    staticPostLP.frequency.setValueAtTime(6600, tHit);
    staticPostLP.frequency.exponentialRampToValueAtTime(1600, tAssaultEnd);

    const staticAmp = ctx.createGain();
    staticAmp.gain.setValueAtTime(0.0001, tHit);
    staticAmp.gain.linearRampToValueAtTime(0.56, tHit + 0.005);
    staticAmp.gain.linearRampToValueAtTime(0.30, tSpike - 0.025);
    staticAmp.gain.linearRampToValueAtTime(0.64, tSpike + 0.006);
    staticAmp.gain.exponentialRampToValueAtTime(0.0001, tAssaultEnd);

    staticSrc.connect(staticBP);
    staticBP.connect(staticClip);
    staticClip.connect(staticPostLP);
    staticPostLP.connect(staticAmp);
    staticAmp.connect(horrorBus);
    staticAmp.connect(reverbSend);

    staticSrc.start(tHit, Math.random() * 1.1);
    staticSrc.stop(tAssaultEnd + 0.03);

    // -----------------------------------------------------------------------
    // 5. SECONDARY SUDDEN TERROR SPIKE AT +0.38s (shocks TWICE!)
    // -----------------------------------------------------------------------
    triggerSubSlam(tSpike, 0.88, 0.72);

    const spikeStabs = [1568, 2217, 3136]; // Blinding tritone horror stab
    for (let i = 0; i < spikeStabs.length; i++) {
      this._playTone({
        type: i % 2 === 0 ? 'square' : 'sawtooth',
        freq: spikeStabs[i],
        endFreq: spikeStabs[i] * 0.78,
        startTime: tSpike,
        duration: 0.44,
        attack: 0.003,
        gain: 0.22,
        filterType: 'highpass',
        filterFreq: 1200,
        destination: reverbSend
      });
      this._playTone({
        type: 'sawtooth',
        freq: spikeStabs[i] * 1.02,
        endFreq: spikeStabs[i] * 0.72,
        startTime: tSpike,
        duration: 0.36,
        attack: 0.003,
        gain: 0.16,
        destination: horrorBus
      });
    }

    // -----------------------------------------------------------------------
    // 6. HAUNTING DESCENDING HORROR REVERB TAIL (sinking into the abyss)
    // -----------------------------------------------------------------------
    const tTail = tHit + 0.56;
    const tailDur = 1.65;
    const ghostPairs = [
      { start: 466, end: 116, gain: 0.18 },
      { start: 659, end: 162, gain: 0.15 },
      { start: 932, end: 215, gain: 0.10 }
    ];
    for (const g of ghostPairs) {
      this._playTone({
        type: 'sawtooth',
        freq: g.start,
        endFreq: g.end,
        startTime: tTail,
        duration: tailDur,
        attack: 0.08,
        gain: g.gain,
        filterType: 'bandpass',
        filterFreq: g.start * 1.6,
        filterEndFreq: 210,
        filterQ: 4.5,
        destination: reverbSend
      });
    }

    // Sinking dark abyssal breath/wind groan in the reverb tail
    this._playNoise({
      noiseType: 'pink',
      startTime: tTail + 0.08,
      duration: 1.55,
      attack: 0.12,
      gain: 0.28,
      filterType: 'bandpass',
      filterFreq: 980,
      filterEndFreq: 135,
      filterQ: 2.8,
      destination: reverbSend
    });
  }

  // =========================================================================
  // PRANK, GADGET, SPIDER & SEARCH-SCAN SFX
  // =========================================================================

  /**
   * Hilarious loud cartoon raspberry / giant whoopee cushion blast + comical squeak tail!
   */
  playWhoopeeFart() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Giant rubbery whoopee-cushion raspberry blast (0.00s - 0.64s)
    const mainOsc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const flutterLfo = ctx.createOscillator();
    const flutterFreqGain = ctx.createGain();
    const flutterAmpGain = ctx.createGain();
    const rubberDist = this._createDistortion(5.5, '2x');
    const formant = ctx.createBiquadFilter();
    const amp = ctx.createGain();

    mainOsc.type = 'sawtooth';
    mainOsc.frequency.setValueAtTime(98, now);
    mainOsc.frequency.linearRampToValueAtTime(74, now + 0.16);
    mainOsc.frequency.linearRampToValueAtTime(86, now + 0.28);
    mainOsc.frequency.exponentialRampToValueAtTime(52, now + 0.56);
    mainOsc.frequency.exponentialRampToValueAtTime(68, now + 0.64);

    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(49, now);
    subOsc.frequency.exponentialRampToValueAtTime(29, now + 0.62);

    // Flapping rubber lip flutter (B-B-B-BRRRRRRT!)
    flutterLfo.type = 'sine';
    flutterLfo.frequency.setValueAtTime(27, now);
    flutterLfo.frequency.linearRampToValueAtTime(16, now + 0.62);

    flutterFreqGain.gain.setValueAtTime(34, now);
    flutterFreqGain.gain.linearRampToValueAtTime(18, now + 0.62);
    flutterLfo.connect(flutterFreqGain);
    flutterFreqGain.connect(mainOsc.frequency);

    formant.type = 'bandpass';
    formant.Q.setValueAtTime(3.6, now);
    formant.frequency.setValueAtTime(360, now);
    formant.frequency.linearRampToValueAtTime(690, now + 0.18);
    formant.frequency.exponentialRampToValueAtTime(250, now + 0.58);

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(0.68, now + 0.028);
    amp.gain.linearRampToValueAtTime(0.62, now + 0.44);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    flutterAmpGain.gain.setValueAtTime(0.24, now);
    flutterAmpGain.gain.setValueAtTime(0.22, now + 0.44);
    flutterAmpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.64);
    flutterLfo.connect(flutterAmpGain);
    flutterAmpGain.connect(amp.gain);

    mainOsc.connect(rubberDist);
    subOsc.connect(rubberDist);
    rubberDist.connect(formant);
    formant.connect(amp);
    amp.connect(this.masterGain);

    mainOsc.start(now);
    subOsc.start(now);
    flutterLfo.start(now);
    mainOsc.stop(now + 0.67);
    subOsc.stop(now + 0.67);
    flutterLfo.stop(now + 0.67);

    // Wet flapping air-release sputter noise
    const airSrc = ctx.createBufferSource();
    airSrc.buffer = this._getNoiseBuffer('pink');
    airSrc.loop = true;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.setValueAtTime(620, now);
    airFilter.frequency.exponentialRampToValueAtTime(240, now + 0.60);
    airFilter.Q.setValueAtTime(2.4, now);
    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.0001, now);
    airGain.gain.linearRampToValueAtTime(0.38, now + 0.025);
    airGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);

    const airMod = ctx.createOscillator();
    const airModGain = ctx.createGain();
    airMod.type = 'square';
    airMod.frequency.setValueAtTime(24, now);
    airMod.frequency.linearRampToValueAtTime(14, now + 0.60);
    airModGain.gain.setValueAtTime(0.16, now);
    airModGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.61);
    airMod.connect(airModGain);
    airModGain.connect(airGain.gain);

    airSrc.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(this.masterGain);
    airSrc.start(now, Math.random() * 1.1);
    airMod.start(now);
    airSrc.stop(now + 0.64);
    airMod.stop(now + 0.64);

    // Cheeky mid-blast wet raspberry bloop pops
    const pops = [
      { t: 0.14, f0: 230, f1: 92 },
      { t: 0.31, f0: 195, f1: 82 },
      { t: 0.47, f0: 250, f1: 110 }
    ];
    for (const p of pops) {
      this._playTone({
        type: 'sawtooth',
        freq: p.f0,
        endFreq: p.f1,
        startTime: now + p.t,
        duration: 0.075,
        attack: 0.005,
        gain: 0.24,
        filterType: 'bandpass',
        filterFreq: 480,
        filterQ: 4.5
      });
    }

    // 2. Comical pinched-rubber high squeak tail ("...pweeee-yip!") (0.58s - 0.94s)
    const tSq = now + 0.58;
    const sqOsc = ctx.createOscillator();
    const sqHarm = ctx.createOscillator();
    const sqVib = ctx.createOscillator();
    const sqVibGain = ctx.createGain();
    const sqFilter = ctx.createBiquadFilter();
    const sqAmp = ctx.createGain();

    sqOsc.type = 'sawtooth';
    sqHarm.type = 'triangle';
    sqOsc.frequency.setValueAtTime(420, tSq);
    sqOsc.frequency.exponentialRampToValueAtTime(1180, tSq + 0.12);
    sqOsc.frequency.linearRampToValueAtTime(920, tSq + 0.22);
    sqOsc.frequency.exponentialRampToValueAtTime(1380, tSq + 0.29);
    sqOsc.frequency.exponentialRampToValueAtTime(640, tSq + 0.35);

    sqHarm.frequency.setValueAtTime(840, tSq);
    sqHarm.frequency.exponentialRampToValueAtTime(2360, tSq + 0.12);
    sqHarm.frequency.exponentialRampToValueAtTime(1280, tSq + 0.35);

    sqVib.type = 'sine';
    sqVib.frequency.setValueAtTime(34, tSq);
    sqVibGain.gain.setValueAtTime(52, tSq);
    sqVib.connect(sqVibGain);
    sqVibGain.connect(sqOsc.frequency);

    sqFilter.type = 'bandpass';
    sqFilter.frequency.setValueAtTime(1450, tSq);
    sqFilter.Q.setValueAtTime(4.2, tSq);

    sqAmp.gain.setValueAtTime(0.0001, tSq);
    sqAmp.gain.linearRampToValueAtTime(0.32, tSq + 0.03);
    sqAmp.gain.linearRampToValueAtTime(0.28, tSq + 0.24);
    sqAmp.gain.exponentialRampToValueAtTime(0.0001, tSq + 0.36);

    sqOsc.connect(sqFilter);
    sqHarm.connect(sqFilter);
    sqFilter.connect(sqAmp);
    sqAmp.connect(this.masterGain);

    sqOsc.start(tSq);
    sqHarm.start(tSq);
    sqVib.start(tSq);
    sqOsc.stop(tSq + 0.38);
    sqHarm.stop(tSq + 0.38);
    sqVib.stop(tSq + 0.38);
  }

  /**
   * Super juicy cartoon spring BOING!! pitch sweep (140Hz -> 560Hz -> 420Hz with springy vibrato)!
   */
  playTrampolineBounce() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Taut trampoline canvas thump + spring mat slap
    this._playTone({
      type: 'sine',
      freq: 122,
      endFreq: 54,
      startTime: now,
      duration: 0.085,
      attack: 0.003,
      gain: 0.56
    });
    this._playNoise({
      noiseType: 'pink',
      startTime: now,
      duration: 0.06,
      attack: 0.002,
      gain: 0.28,
      filterType: 'bandpass',
      filterFreq: 380,
      filterEndFreq: 860,
      filterQ: 2.2
    });

    // 2. Juicy cartoon spring BOING!! (140Hz -> 560Hz -> 420Hz with springy vibrato)
    const tBoing = now + 0.015;
    const boingDur = 0.76;

    const mainOsc = ctx.createOscillator();
    const harmOsc = ctx.createOscillator();
    const coilOsc = ctx.createOscillator();
    const coilFilter = ctx.createBiquadFilter();
    const vibLfo = ctx.createOscillator();
    const vibDepth = ctx.createGain();
    const harmVibDepth = ctx.createGain();
    const tremDepth = ctx.createGain();
    const amp = ctx.createGain();

    mainOsc.type = 'sine';
    harmOsc.type = 'triangle';
    coilOsc.type = 'sawtooth';

    // Exact pitch sweep: 140Hz -> 560Hz -> 420Hz
    mainOsc.frequency.setValueAtTime(140, tBoing);
    mainOsc.frequency.exponentialRampToValueAtTime(560, tBoing + 0.14);
    mainOsc.frequency.exponentialRampToValueAtTime(420, tBoing + 0.34);
    mainOsc.frequency.setValueAtTime(420, tBoing + boingDur);

    harmOsc.frequency.setValueAtTime(280, tBoing);
    harmOsc.frequency.exponentialRampToValueAtTime(1120, tBoing + 0.14);
    harmOsc.frequency.exponentialRampToValueAtTime(840, tBoing + 0.34);
    harmOsc.frequency.setValueAtTime(840, tBoing + boingDur);

    coilOsc.frequency.setValueAtTime(140, tBoing);
    coilOsc.frequency.exponentialRampToValueAtTime(560, tBoing + 0.14);
    coilOsc.frequency.exponentialRampToValueAtTime(420, tBoing + 0.34);

    // Springy elastic vibrato that twangs wildly then rings smoothly out
    vibLfo.type = 'sine';
    vibLfo.frequency.setValueAtTime(15.5, tBoing);
    vibLfo.frequency.linearRampToValueAtTime(21.5, tBoing + boingDur);

    vibDepth.gain.setValueAtTime(76, tBoing);
    vibDepth.gain.exponentialRampToValueAtTime(9, tBoing + boingDur);
    harmVibDepth.gain.setValueAtTime(140, tBoing);
    harmVibDepth.gain.exponentialRampToValueAtTime(16, tBoing + boingDur);

    vibLfo.connect(vibDepth);
    vibDepth.connect(mainOsc.frequency);
    vibDepth.connect(coilOsc.frequency);
    vibLfo.connect(harmVibDepth);
    harmVibDepth.connect(harmOsc.frequency);

    coilFilter.type = 'bandpass';
    coilFilter.frequency.setValueAtTime(920, tBoing);
    coilFilter.frequency.exponentialRampToValueAtTime(1850, tBoing + 0.22);
    coilFilter.frequency.exponentialRampToValueAtTime(1250, tBoing + boingDur);
    coilFilter.Q.setValueAtTime(3.8, tBoing);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.32, tBoing);
    const coilGain = ctx.createGain();
    coilGain.gain.setValueAtTime(0.22, tBoing);

    amp.gain.setValueAtTime(0.0001, tBoing);
    amp.gain.linearRampToValueAtTime(0.50, tBoing + 0.018);
    amp.gain.linearRampToValueAtTime(0.42, tBoing + 0.18);
    amp.gain.exponentialRampToValueAtTime(0.0001, tBoing + boingDur);

    tremDepth.gain.setValueAtTime(0.08, tBoing);
    tremDepth.gain.exponentialRampToValueAtTime(0.0001, tBoing + boingDur);
    vibLfo.connect(tremDepth);
    tremDepth.connect(amp.gain);

    mainOsc.connect(amp);
    harmOsc.connect(harmGain);
    harmGain.connect(amp);
    coilOsc.connect(coilFilter);
    coilFilter.connect(coilGain);
    coilGain.connect(amp);
    amp.connect(this.masterGain);

    mainOsc.start(tBoing);
    harmOsc.start(tBoing);
    coilOsc.start(tBoing);
    vibLfo.start(tBoing);
    mainOsc.stop(tBoing + boingDur + 0.02);
    harmOsc.stop(tBoing + boingDur + 0.02);
    coilOsc.stop(tBoing + boingDur + 0.02);
    vibLfo.stop(tBoing + boingDur + 0.02);

    // 3. Upward launch air whoosh
    this._playNoise({
      noiseType: 'white',
      startTime: now + 0.05,
      duration: 0.28,
      attack: 0.02,
      gain: 0.16,
      filterType: 'bandpass',
      filterFreq: 520,
      filterEndFreq: 2600,
      filterQ: 2.0
    });
  }

  /**
   * Catchy goofy 1.2s retro upbeat electronic doorbell/radio jingle to lure Oma chi!
   */
  playRadioLure() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Vintage radio power click + tiny AM static crackle
    this._playNoise({
      noiseType: 'white',
      startTime: now,
      duration: 0.055,
      attack: 0.002,
      gain: 0.22,
      filterType: 'bandpass',
      filterFreq: 2100,
      filterQ: 4.0
    });

    // Subtle retro speaker coloration bus (warm punchy little kitchen radio!)
    const radioHP = ctx.createBiquadFilter();
    radioHP.type = 'highpass';
    radioHP.frequency.setValueAtTime(240, now);
    const radioPeak = ctx.createBiquadFilter();
    radioPeak.type = 'peaking';
    radioPeak.frequency.setValueAtTime(1650, now);
    radioPeak.Q.setValueAtTime(1.4, now);
    radioPeak.gain.setValueAtTime(4.0, now);
    radioHP.connect(radioPeak);
    radioPeak.connect(this.masterGain);

    // 2. Catchy goofy 1.2s retro electronic jingle melody
    //    Bouncy major-6th doorbell hook: C5 E5 G5 A5! G5 E5 G5 C6!!
    const notes = [
      { t: 0.04, f: NOTE_FREQ.C5, dur: 0.11, bass: NOTE_FREQ.C4 },
      { t: 0.15, f: NOTE_FREQ.E5, dur: 0.11 },
      { t: 0.26, f: NOTE_FREQ.G5, dur: 0.11 },
      { t: 0.37, f: NOTE_FREQ.A5, dur: 0.14, bass: NOTE_FREQ.F4 },
      { t: 0.52, f: NOTE_FREQ.G5, dur: 0.11 },
      { t: 0.64, f: NOTE_FREQ.E5, dur: 0.11, bass: NOTE_FREQ.G4 * 0.5 },
      { t: 0.76, f: NOTE_FREQ.G5, dur: 0.12 },
      { t: 0.89, f: NOTE_FREQ.C6, dur: 0.31, bass: NOTE_FREQ.C4, finale: true }
    ];

    for (const n of notes) {
      const ts = now + n.t;
      // Cheesy upbeat retro Casio/doorbell square voice
      this._playTone({
        type: 'square',
        freq: n.f,
        endFreq: n.finale ? n.f * 1.006 : n.f,
        startTime: ts,
        duration: n.dur,
        attack: 0.004,
        gain: 0.19,
        filterType: 'lowpass',
        filterFreq: 2500,
        filterQ: 1.8,
        destination: radioHP
      });
      // Bright electronic doorbell chime shimmer (octave triangle)
      this._playTone({
        type: 'triangle',
        freq: n.f * 2,
        startTime: ts,
        duration: n.dur * 0.9,
        attack: 0.003,
        gain: 0.13,
        destination: radioHP
      });

      // Bouncy oom-pah bass note
      if (n.bass) {
        this._playTone({
          type: 'triangle',
          freq: n.bass,
          startTime: ts,
          duration: Math.max(0.18, n.dur),
          attack: 0.006,
          gain: 0.24,
          destination: radioHP
        });
      }

      // Cheerful ringing doorbell major chord on finale!
      if (n.finale) {
        for (const hf of [NOTE_FREQ.E5, NOTE_FREQ.G5]) {
          this._playTone({
            type: 'triangle',
            freq: hf,
            startTime: ts,
            duration: 0.31,
            attack: 0.005,
            gain: 0.15,
            destination: radioHP
          });
        }
      }
    }
  }

  /**
   * Punchy firework whistle-pop + resonant explosive barrel boom + sparkling crackling fizz!
   */
  playBarrelBoom() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const tBoom = now + 0.18;

    // 1. Punchy rising firework whistle + crisp pop ignition (0.00s - 0.19s)
    const wOsc = ctx.createOscillator();
    const wVib = ctx.createOscillator();
    const wVibGain = ctx.createGain();
    const wAmp = ctx.createGain();

    wOsc.type = 'sine';
    wOsc.frequency.setValueAtTime(680, now);
    wOsc.frequency.exponentialRampToValueAtTime(2480, tBoom);

    wVib.type = 'sine';
    wVib.frequency.setValueAtTime(26, now);
    wVibGain.gain.setValueAtTime(55, now);
    wVib.connect(wVibGain);
    wVibGain.connect(wOsc.frequency);

    wAmp.gain.setValueAtTime(0.0001, now);
    wAmp.gain.linearRampToValueAtTime(0.28, now + 0.02);
    wAmp.gain.linearRampToValueAtTime(0.32, tBoom - 0.015);
    wAmp.gain.exponentialRampToValueAtTime(0.0001, tBoom + 0.015);

    wOsc.connect(wAmp);
    wAmp.connect(this.masterGain);
    wOsc.start(now);
    wVib.start(now);
    wOsc.stop(tBoom + 0.025);
    wVib.stop(tBoom + 0.025);

    // Fuse fizz before ignition
    this._playNoise({
      noiseType: 'white',
      startTime: now,
      duration: 0.18,
      attack: 0.006,
      gain: 0.16,
      filterType: 'highpass',
      filterFreq: 3400
    });

    // Crisp firework POP crack right at detonation!
    this._playTone({
      type: 'sine',
      freq: 520,
      endFreq: 86,
      startTime: tBoom - 0.008,
      duration: 0.055,
      attack: 0.002,
      gain: 0.62
    });
    this._playNoise({
      noiseType: 'white',
      startTime: tBoom,
      duration: 0.075,
      attack: 0.002,
      gain: 0.66,
      filterType: 'highpass',
      filterFreq: 1450
    });

    // 2. Resonant explosive barrel boom (saturated chest slam + metallic drum ring)
    const boomOsc = ctx.createOscillator();
    const boomSat = this._createDistortion(4.5, '2x');
    const boomAmp = ctx.createGain();
    boomOsc.type = 'sine';
    boomOsc.frequency.setValueAtTime(132, tBoom);
    boomOsc.frequency.exponentialRampToValueAtTime(27, tBoom + 0.66);
    boomAmp.gain.setValueAtTime(0.0001, tBoom);
    boomAmp.gain.linearRampToValueAtTime(0.88, tBoom + 0.005);
    boomAmp.gain.exponentialRampToValueAtTime(0.0001, tBoom + 0.72);
    boomOsc.connect(boomSat);
    boomSat.connect(boomAmp);
    boomAmp.connect(this.masterGain);
    boomOsc.start(tBoom);
    boomOsc.stop(tBoom + 0.75);

    // Hollow resonant steel-barrel ring partials
    const barrelModes = [
      { f0: 218, f1: 168, g: 0.22, dur: 0.42 },
      { f0: 382, f1: 310, g: 0.16, dur: 0.34 },
      { f0: 615, f1: 520, g: 0.11, dur: 0.26 }
    ];
    for (const m of barrelModes) {
      this._playTone({
        type: 'triangle',
        freq: m.f0,
        endFreq: m.f1,
        startTime: tBoom,
        duration: m.dur,
        attack: 0.004,
        gain: m.g,
        filterType: 'bandpass',
        filterFreq: m.f0 * 1.1,
        filterQ: 5.0
      });
    }

    // Full explosion roar body
    this._playNoise({
      noiseType: 'brown',
      startTime: tBoom + 0.008,
      duration: 0.96,
      attack: 0.012,
      gain: 0.78,
      filterType: 'lowpass',
      filterFreq: 1180,
      filterEndFreq: 115,
      filterQ: 1.3
    });
    this._playNoise({
      noiseType: 'pink',
      startTime: tBoom + 0.015,
      duration: 0.68,
      attack: 0.01,
      gain: 0.44,
      filterType: 'bandpass',
      filterFreq: 920,
      filterEndFreq: 240,
      filterQ: 1.1
    });

    // 3. Sparkling firework crackling fizz tail (0.26s - 1.20s)
    this._playNoise({
      noiseType: 'white',
      startTime: tBoom + 0.07,
      duration: 0.90,
      attack: 0.02,
      gain: 0.24,
      filterType: 'highpass',
      filterFreq: 3800,
      filterEndFreq: 2100
    });

    for (let i = 0; i < 14; i++) {
      const dt = tBoom + 0.08 + i * 0.062 + Math.random() * 0.045;
      const decay = Math.max(0.05, 1 - i * 0.06);
      const cf = 2400 + Math.random() * 4200;
      this._playNoise({
        noiseType: 'white',
        startTime: dt,
        duration: 0.016 + Math.random() * 0.018,
        attack: 0.001,
        gain: 0.22 * decay,
        filterType: 'bandpass',
        filterFreq: cf,
        filterQ: 4.6
      });
      if (i % 2 === 0) {
        this._playTone({
          type: 'triangle',
          freq: 1900 + Math.random() * 2400,
          endFreq: 900,
          startTime: dt,
          duration: 0.022,
          attack: 0.001,
          gain: 0.09 * decay
        });
      }
    }
  }

  /**
   * Terrifying skittering hiss + piercing arachnid screech when Oma chi spots you and mutates into Spider mode!
   */
  playSpiderScreech() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Sudden bone-snap / mutation body thud
    this._playTone({
      type: 'sine',
      freq: 148,
      endFreq: 34,
      startTime: now,
      duration: 0.28,
      attack: 0.003,
      gain: 0.62
    });
    this._playNoise({
      noiseType: 'pink',
      startTime: now,
      duration: 0.14,
      attack: 0.003,
      gain: 0.36,
      filterType: 'bandpass',
      filterFreq: 1350,
      filterEndFreq: 420,
      filterQ: 2.5
    });

    // 2. Terrifying venomous rasping spider hiss (0.00s - 0.90s)
    const hissSrc = ctx.createBufferSource();
    hissSrc.buffer = this._getNoiseBuffer('white');
    hissSrc.loop = true;

    const hissBP = ctx.createBiquadFilter();
    hissBP.type = 'bandpass';
    hissBP.Q.setValueAtTime(6.2, now);
    hissBP.frequency.setValueAtTime(3100, now);
    hissBP.frequency.exponentialRampToValueAtTime(5900, now + 0.22);
    hissBP.frequency.exponentialRampToValueAtTime(2600, now + 0.90);

    const hissAmp = ctx.createGain();
    hissAmp.gain.setValueAtTime(0.0001, now);
    hissAmp.gain.linearRampToValueAtTime(0.46, now + 0.035);
    hissAmp.gain.linearRampToValueAtTime(0.38, now + 0.45);
    hissAmp.gain.exponentialRampToValueAtTime(0.0001, now + 0.90);

    // Sinister rapid fang/throat rasp modulation on the hiss
    const raspLfo = ctx.createOscillator();
    const raspGain = ctx.createGain();
    raspLfo.type = 'sawtooth';
    raspLfo.frequency.setValueAtTime(52, now);
    raspGain.gain.setValueAtTime(0.14, now);
    raspGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.89);
    raspLfo.connect(raspGain);
    raspGain.connect(hissAmp.gain);

    hissSrc.connect(hissBP);
    hissBP.connect(hissAmp);
    hissAmp.connect(this.masterGain);
    hissSrc.start(now, Math.random() * 1.1);
    raspLfo.start(now);
    hissSrc.stop(now + 0.92);
    raspLfo.stop(now + 0.92);

    // 3. Piercing FM arachnid shriek ("SHKKKREEEEEEEE!!") (0.05s - 0.96s)
    const tScr = now + 0.05;
    const scrDur = 0.90;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const fmOsc = ctx.createOscillator();
    const fmGain = ctx.createGain();
    const scrDist = this._createDistortion(11, '2x');
    const scrFilter = ctx.createBiquadFilter();
    const scrAmp = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';

    // Shrieking upward spider predator contour
    osc1.frequency.setValueAtTime(980, tScr);
    osc1.frequency.exponentialRampToValueAtTime(2880, tScr + 0.14);
    osc1.frequency.linearRampToValueAtTime(2460, tScr + 0.36);
    osc1.frequency.exponentialRampToValueAtTime(3160, tScr + 0.54);
    osc1.frequency.exponentialRampToValueAtTime(1320, tScr + scrDur);

    osc2.frequency.setValueAtTime(1390, tScr);
    osc2.frequency.exponentialRampToValueAtTime(3980, tScr + 0.14);
    osc2.frequency.linearRampToValueAtTime(3420, tScr + 0.36);
    osc2.frequency.exponentialRampToValueAtTime(4260, tScr + 0.54);
    osc2.frequency.exponentialRampToValueAtTime(1780, tScr + scrDur);

    // Chittering high-rate insectoid FM shriek
    fmOsc.type = 'sawtooth';
    fmOsc.frequency.setValueAtTime(145, tScr);
    fmOsc.frequency.linearRampToValueAtTime(225, tScr + 0.25);
    fmOsc.frequency.exponentialRampToValueAtTime(92, tScr + scrDur);
    fmGain.gain.setValueAtTime(260, tScr);
    fmGain.gain.linearRampToValueAtTime(440, tScr + 0.22);
    fmGain.gain.exponentialRampToValueAtTime(110, tScr + scrDur);
    fmOsc.connect(fmGain);
    fmGain.connect(osc1.frequency);
    fmGain.connect(osc2.frequency);

    scrFilter.type = 'bandpass';
    scrFilter.frequency.setValueAtTime(2600, tScr);
    scrFilter.frequency.exponentialRampToValueAtTime(4400, tScr + 0.22);
    scrFilter.frequency.exponentialRampToValueAtTime(1850, tScr + scrDur);
    scrFilter.Q.setValueAtTime(3.6, tScr);

    scrAmp.gain.setValueAtTime(0.0001, tScr);
    scrAmp.gain.linearRampToValueAtTime(0.42, tScr + 0.025);
    scrAmp.gain.linearRampToValueAtTime(0.36, tScr + 0.58);
    scrAmp.gain.exponentialRampToValueAtTime(0.0001, tScr + scrDur);

    osc1.connect(scrDist);
    osc2.connect(scrDist);
    scrDist.connect(scrFilter);
    scrFilter.connect(scrAmp);
    scrAmp.connect(this.masterGain);

    osc1.start(tScr);
    osc2.start(tScr);
    fmOsc.start(tScr);
    osc1.stop(tScr + scrDur + 0.03);
    osc2.stop(tScr + scrDur + 0.03);
    fmOsc.stop(tScr + scrDur + 0.03);

    // 4. Rapid frantic chitin leg-skittering clicks (0.03s - 0.80s)
    let clickT = now + 0.03;
    for (let i = 0; i < 14; i++) {
      const cf = 1750 + (i % 4) * 680 + Math.random() * 420;
      this._playTone({
        type: 'square',
        freq: cf,
        endFreq: cf * 0.42,
        startTime: clickT,
        duration: 0.019,
        attack: 0.001,
        gain: 0.17,
        filterType: 'bandpass',
        filterFreq: cf,
        filterQ: 6.5
      });
      this._playNoise({
        noiseType: 'white',
        startTime: clickT,
        duration: 0.015,
        attack: 0.001,
        gain: 0.16,
        filterType: 'highpass',
        filterFreq: 3200
      });
      // Accelerating predator skitter cadence
      clickT += 0.034 + (i % 3) * 0.014 + Math.random() * 0.012;
    }
  }

  /**
   * Tense sharp metallic "!!" horror sting (2 quick rising pings)
   * right before Oma chi whips around every 3 seconds to look for you!
   */
  playLookWarning() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Helper for a razor-sharp metallic horror alert ping
    const playPing = (startAt, baseFreq, dur, gainScale) => {
      // Sharp fundamental pitch-kick ping
      this._playTone({
        type: 'triangle',
        freq: baseFreq * 0.94,
        endFreq: baseFreq * 1.03,
        startTime: startAt,
        duration: dur,
        attack: 0.002,
        gain: 0.28 * gainScale
      });
      // Pure metallic sine core
      this._playTone({
        type: 'sine',
        freq: baseFreq,
        startTime: startAt,
        duration: dur * 1.15,
        attack: 0.002,
        gain: 0.24 * gainScale
      });
      // Clashing inharmonic tritone/bell metallic overtones (blade-ring tension!)
      this._playTone({
        type: 'sawtooth',
        freq: baseFreq * 1.414,
        endFreq: baseFreq * 1.43,
        startTime: startAt,
        duration: dur * 0.85,
        attack: 0.002,
        gain: 0.15 * gainScale,
        filterType: 'highpass',
        filterFreq: 1800
      });
      this._playTone({
        type: 'sine',
        freq: baseFreq * 2.756,
        startTime: startAt,
        duration: dur * 0.7,
        attack: 0.002,
        gain: 0.12 * gainScale
      });
      // Crisp knife-glint metallic noise tick
      this._playNoise({
        noiseType: 'white',
        startTime: startAt,
        duration: 0.036,
        attack: 0.001,
        gain: 0.20 * gainScale,
        filterType: 'bandpass',
        filterFreq: baseFreq * 3.8,
        filterQ: 7.0
      });
    };

    // Ping 1 ("!"): sharp lower metallic alert ping
    playPing(now, 1046.5, 0.12, 0.90);

    // Ping 2 ("!!"): urgent higher rising horror ping (+95ms)
    const t2 = now + 0.095;
    playPing(t2, 1568.0, 0.25, 1.15);

    // Subtle adrenaline heartbeat thump beneath Ping 2
    this._playTone({
      type: 'sine',
      freq: 96,
      endFreq: 48,
      startTime: t2,
      duration: 0.11,
      attack: 0.003,
      gain: 0.24
    });
  }

  /**
   * Spooky echoing descending "ha-ha-ha-ha-ha" synthesized eerie laugh for Level 100!
   */
  playCreepyLaugh() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const syllables = [
      { t: 0.00, f: 455, dur: 0.19 },
      { t: 0.23, f: 405, dur: 0.18 },
      { t: 0.45, f: 358, dur: 0.18 },
      { t: 0.67, f: 312, dur: 0.19 },
      { t: 0.90, f: 266, dur: 0.22 },
      { t: 1.15, f: 218, dur: 0.34 }
    ];

    // Main voice + 2 ghostly graveyard echo taps
    const echoes = [
      { delay: 0.00, scale: 1.0,  lpf: 2400 },
      { delay: 0.30, scale: 0.42, lpf: 1400 },
      { delay: 0.62, scale: 0.18, lpf: 900 }
    ];

    for (const echo of echoes) {
      for (const syl of syllables) {
        const ts = now + syl.t + echo.delay;
        const osc = ctx.createOscillator();
        const vib = ctx.createOscillator();
        const vibGain = ctx.createGain();
        const formant = ctx.createBiquadFilter();
        const amp = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(syl.f * 1.06, ts);
        osc.frequency.exponentialRampToValueAtTime(syl.f * 0.88, ts + syl.dur);

        vib.type = 'sine';
        vib.frequency.setValueAtTime(10.5, ts);
        vibGain.gain.setValueAtTime(18, ts);
        vib.connect(vibGain);
        vibGain.connect(osc.frequency);

        formant.type = 'bandpass';
        formant.Q.setValueAtTime(4.8, ts);
        formant.frequency.setValueAtTime(Math.min(echo.lpf, 1020), ts);
        formant.frequency.linearRampToValueAtTime(Math.min(echo.lpf, 720), ts + syl.dur);

        const peak = 0.26 * echo.scale;
        amp.gain.setValueAtTime(0.0001, ts);
        amp.gain.linearRampToValueAtTime(peak, ts + 0.025);
        amp.gain.exponentialRampToValueAtTime(0.0001, ts + syl.dur);

        osc.connect(formant);
        formant.connect(amp);
        amp.connect(this.masterGain);

        osc.start(ts);
        vib.start(ts);
        osc.stop(ts + syl.dur + 0.02);
        vib.stop(ts + syl.dur + 0.02);

        // Breathy whisper "h-" aspiration on primary layer
        if (echo.delay === 0) {
          this._playNoise({
            noiseType: 'pink',
            startTime: ts,
            duration: syl.dur * 0.75,
            attack: 0.015,
            gain: 0.11,
            filterType: 'bandpass',
            filterFreq: 1350,
            filterQ: 2.5
          });
        }
      }
    }
  }

  /**
   * Starts a continuous low eerie dark drone + spooky wind noise loop.
   */
  startHorrorAmbience() {
    const ctx = this._ensureContext();
    if (!ctx || this._horrorNodes) return;
    const now = ctx.currentTime;

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(0.32, now + 0.85);
    bus.connect(this.masterGain);

    // Beating sinister low drone oscillators
    const drone1 = ctx.createOscillator();
    drone1.type = 'sine';
    drone1.frequency.setValueAtTime(NOTE_FREQ.E1, now);

    const drone2 = ctx.createOscillator();
    drone2.type = 'triangle';
    drone2.frequency.setValueAtTime(NOTE_FREQ.E1 + 1.85, now);

    const drone3 = ctx.createOscillator();
    drone3.type = 'sawtooth';
    drone3.frequency.setValueAtTime(NOTE_FREQ.B1, now);

    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(165, now);
    droneFilter.Q.setValueAtTime(3.2, now);

    const droneLfo = ctx.createOscillator();
    const droneLfoGain = ctx.createGain();
    droneLfo.type = 'sine';
    droneLfo.frequency.setValueAtTime(0.14, now);
    droneLfoGain.gain.setValueAtTime(75, now);
    droneLfo.connect(droneLfoGain);
    droneLfoGain.connect(droneFilter.frequency);

    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.55, now);

    drone1.connect(droneFilter);
    drone2.connect(droneFilter);
    drone3.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(bus);

    // Spooky howling wind noise loop
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this._getNoiseBuffer('pink');
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(420, now);
    windFilter.Q.setValueAtTime(4.8, now);

    const windLfo = ctx.createOscillator();
    const windLfoGain = ctx.createGain();
    windLfo.type = 'sine';
    windLfo.frequency.setValueAtTime(0.09, now);
    windLfoGain.gain.setValueAtTime(210, now);
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.38, now);

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(bus);

    drone1.start(now);
    drone2.start(now);
    drone3.start(now);
    droneLfo.start(now);
    windSrc.start(now);
    windLfo.start(now);

    this._horrorNodes = {
      bus,
      drone1,
      drone2,
      drone3,
      droneFilter,
      droneLfo,
      droneLfoGain,
      droneGain,
      windSrc,
      windFilter,
      windLfo,
      windLfoGain,
      windGain
    };
  }

  /**
   * Cleanly fades out and stops the horror ambience loop.
   */
  stopHorrorAmbience() {
    const nodes = this._horrorNodes;
    if (!nodes) return;
    this._horrorNodes = null;

    const ctx = this.ctx;
    const fadeSec = 0.3;

    try {
      if (ctx) {
        const now = ctx.currentTime;
        nodes.bus.gain.cancelScheduledValues(now);
        nodes.bus.gain.setValueAtTime(Math.max(0.0001, nodes.bus.gain.value), now);
        nodes.bus.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      }
    } catch (_) {
      // Ignore scheduling errors
    }

    const cleanup = () => {
      const sources = [
        nodes.drone1,
        nodes.drone2,
        nodes.drone3,
        nodes.droneLfo,
        nodes.windSrc,
        nodes.windLfo
      ];
      for (const s of sources) {
        try { s.stop(); } catch (_) {}
        try { s.disconnect(); } catch (_) {}
      }
      const rest = [
        nodes.droneFilter,
        nodes.droneLfoGain,
        nodes.droneGain,
        nodes.windFilter,
        nodes.windLfoGain,
        nodes.windGain,
        nodes.bus
      ];
      for (const r of rest) {
        try { r.disconnect(); } catch (_) {}
      }
    };

    if (ctx) {
      setTimeout(cleanup, (fadeSec + 0.08) * 1000);
    } else {
      cleanup();
    }
  }

  // =========================================================================
  // VICTORY, ESCAPE & SPEECH
  // =========================================================================

  /**
   * Upbeat major-key fanfare!
   */
  playVictory() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const fanfare = [
      { t: 0.00, f: NOTE_FREQ.C5, dur: 0.14 },
      { t: 0.12, f: NOTE_FREQ.E5, dur: 0.14 },
      { t: 0.24, f: NOTE_FREQ.G5, dur: 0.16 },
      { t: 0.38, f: NOTE_FREQ.C6, dur: 0.85 }
    ];

    for (const n of fanfare) {
      this._playTone({
        type: 'triangle',
        freq: n.f,
        startTime: now + n.t,
        duration: n.dur,
        attack: 0.008,
        gain: 0.3
      });
      this._playTone({
        type: 'sawtooth',
        freq: n.f,
        startTime: now + n.t,
        duration: n.dur * 0.9,
        attack: 0.012,
        gain: 0.12,
        filterType: 'lowpass',
        filterFreq: 2600
      });
    }

    // Triumphant major chord bloom on final note
    const chord = [NOTE_FREQ.C4, NOTE_FREQ.G4, NOTE_FREQ.E5, NOTE_FREQ.G5, NOTE_FREQ.C6];
    for (const f of chord) {
      this._playTone({
        type: 'sine',
        freq: f,
        startTime: now + 0.38,
        duration: 1.05,
        attack: 0.025,
        gain: 0.14
      });
    }
  }

  /**
   * Radiant ascending ethereal chord shimmer for Level 100 White Light escape!
   */
  playWhiteLightEscape() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Celestial ascending arpeggio (C major 9 / Lydian radiance)
    const shimmerNotes = [
      NOTE_FREQ.C4,
      NOTE_FREQ.G4,
      NOTE_FREQ.B4,
      NOTE_FREQ.D5,
      NOTE_FREQ.E5,
      NOTE_FREQ.Fs5,
      NOTE_FREQ.A5,
      NOTE_FREQ.B5,
      NOTE_FREQ.C6,
      NOTE_FREQ.E6,
      NOTE_FREQ.G6
    ];

    shimmerNotes.forEach((f, idx) => {
      const t = now + idx * 0.14;
      this._playTone({
        type: 'sine',
        freq: f,
        startTime: t,
        duration: 2.2 - idx * 0.08,
        attack: 0.16,
        gain: 0.13
      });
      this._playTone({
        type: 'triangle',
        freq: f * 2,
        detune: 5,
        startTime: t + 0.04,
        duration: 1.4,
        attack: 0.12,
        gain: 0.055
      });
    });

    // Warm radiant pad swell
    const padChord = [NOTE_FREQ.C4, NOTE_FREQ.E4, NOTE_FREQ.G4, NOTE_FREQ.B4, NOTE_FREQ.D5];
    for (const f of padChord) {
      this._playTone({
        type: 'sine',
        freq: f,
        detune: (Math.random() - 0.5) * 10,
        startTime: now + 0.1,
        duration: 3.1,
        attack: 0.65,
        gain: 0.11
      });
    }

    // Ethereal airy glow breeze
    this._playNoise({
      noiseType: 'pink',
      startTime: now + 0.1,
      duration: 2.8,
      attack: 0.6,
      gain: 0.14,
      filterType: 'highpass',
      filterFreq: 1800,
      filterEndFreq: 4800
    });
  }

  /**
   * Comical ragdoll impact thud/bonk when a body bounces off the floor, stairs, or walls.
   */
  playRagdollThud(intensity = 1.0) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const power = Math.max(0.2, Math.min(1.4, intensity));
    this._playTone({
      type: 'triangle',
      freq: 125 + Math.random() * 45,
      endFreq: 38,
      startTime: now,
      duration: 0.14,
      attack: 0.003,
      gain: 0.42 * power
    });
    this._playNoise({
      noiseType: 'brown',
      startTime: now,
      duration: 0.09,
      attack: 0.002,
      gain: 0.24 * power,
      filterType: 'lowpass',
      filterFreq: 420
    });
  }

  /**
   * Crisp punchy AK-47 assault rifle bark + metallic bolt clack.
   */
  playAK47() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Sharp punchy rifle crack
    this._playTone({
      type: 'sawtooth',
      freq: 210 + Math.random() * 25,
      endFreq: 52,
      startTime: now,
      duration: 0.085,
      attack: 0.002,
      gain: 0.42
    });
    this._playNoise({
      noiseType: 'white',
      startTime: now,
      duration: 0.11,
      attack: 0.002,
      gain: 0.48,
      filterType: 'bandpass',
      filterFreq: 1350,
      filterEndFreq: 480,
      filterQ: 1.4
    });
    // Crisp metallic bolt clack
    this._playTone({
      type: 'square',
      freq: 1900,
      endFreq: 1200,
      startTime: now + 0.035,
      duration: 0.028,
      attack: 0.001,
      gain: 0.11
    });
  }

  /**
   * Squishy splat + DUTCH "gele mannetje!" voice call for the Gele Mannetje Gun!
   */
  playControllerClick() {
    // Crisp DualSense-style tactile UI tick!
    this._playTone({ type: 'sine', freq: 920, endFreq: 680, duration: 0.035, volume: 0.16 });
  }

  playControllerConfirm() {
    // Clean DualSense-style confirm chime!
    this._playTone({ type: 'triangle', freq: 660, duration: 0.055, volume: 0.20 });
    this._playTone({ type: 'sine', freq: 1046, duration: 0.08, volume: 0.22, delay: 0.045 });
  }

  playOvenSlam() {
    this._playNoise({ duration: 0.24, volume: 0.55, filterType: 'lowpass', freq: 420 });
    this._playTone({ type: 'triangle', freq: 140, endFreq: 42, duration: 0.26, volume: 0.48 });
    this.speakLine("NOOOO! IT'S TOO HOT IN HERE! LET ME OUT!", { pitch: 1.4, rate: 1.15 });
  }

  playOvenDing() {
    // Classic bright kitchen oven timer DING!!
    this._playTone({ type: 'sine', freq: 1568, duration: 0.95, volume: 0.42 });
    this._playTone({ type: 'sine', freq: 3136, duration: 0.65, volume: 0.22, delay: 0.01 });
    this._playNoise({ duration: 0.35, volume: 0.14, filterType: 'highpass', freq: 3200, delay: 0.06 });
  }

  playOmaChiGun() {
    const ctx = this._ensureContext();
    if (ctx) {
      const now = ctx.currentTime;
      this._playTone({ type: 'sawtooth', freq: 180, endFreq: 720, startTime: now, duration: 0.16, gain: 0.28 });
      this._playNoise({ startTime: now + 0.02, duration: 0.18, gain: 0.26, filterType: 'bandpass', filterFreq: 1600 });
    }
    this.speakLine(
      'Oma chi, Oma chi, Oma chi, Oma chi, Oma pi, Oma chi, Oma li, Oma ki, Oma ruud, Oma stuut, Oma mees, Oma kees, No Oma CHIII!',
      { pitch: 1.24, rate: 1.22, interrupt: true }
    );
  }

  playHeadshot() {
    this._playNoise({ duration: 0.08, gain: 0.32, filterType: 'bandpass', filterFreq: 1900 });
    this._playTone({ type: 'triangle', freq: 1480, endFreq: 2220, duration: 0.12, gain: 0.36 });
    this._playTone({ type: 'sine', freq: 2637, duration: 0.22, gain: 0.26, delay: 0.04 });
  }

  playShieldBlock() {
    this._playTone({ type: 'sine', freq: 880, endFreq: 260, duration: 0.18, gain: 0.34 });
    this._playTone({ type: 'sawtooth', freq: 520, endFreq: 1240, duration: 0.14, gain: 0.22, delay: 0.02 });
  }

  playGeleMannetje() {
    const ctx = this._ensureContext();
    if (ctx) {
      const now = ctx.currentTime;
      this._playTone({
        type: 'sine',
        freq: 290,
        endFreq: 760,
        startTime: now,
        duration: 0.16,
        attack: 0.01,
        gain: 0.34
      });
      this._playNoise({
        noiseType: 'pink',
        startTime: now + 0.06,
        duration: 0.24,
        attack: 0.006,
        gain: 0.38,
        filterType: 'bandpass',
        filterFreq: 850,
        filterEndFreq: 320,
        filterQ: 2.6
      });
    }
    const isRare = Math.random() < 0.20;
    const spoken = isRare ? 'geile mannetje!' : 'gele mannetje!';
    this.lastGeleMannetjeLine = spoken;
    this.speakLine(spoken, {
      lang: 'nl-NL',
      pitch: isRare ? 1.18 : 1.28,
      rate: 1.05,
      interrupt: true
    });
    return spoken;
  }

  /**
   * REAL UPBEAT DUTCH EURODANCE SYNTH SONG for Level 47!
   * Full 4-on-the-floor kick, snare claps, off-beat hi-hats, bouncy bassline, catchy synth lead,
   * and Dutch vocals: "Gele mannetje, Geile mannetje, Gele mannetje, Oma chi is een gele geile mannetje!"
   */
  startGeleMannetjeSong(onLyricPulse = null) {
    this.stopGeleMannetjeSong();
    this.stopCloneAnthemSong();
    const beat = 0.44; // ~136 BPM catchy upbeat Dutch dance tempo!
    // Catchy eurodance lead melody across 16 beats (~7.04s loop so EVERY word of the Dutch lyrics finishes clearly!)
    const leadNotes = [
      { f: 523.25, b: 0.0, d: 0.32 }, { f: 659.25, b: 0.5, d: 0.32 }, { f: 783.99, b: 1.0, d: 0.40 }, { f: 659.25, b: 1.5, d: 0.30 },
      { f: 587.33, b: 2.0, d: 0.32 }, { f: 698.46, b: 2.5, d: 0.32 }, { f: 880.00, b: 3.0, d: 0.42 }, { f: 783.99, b: 3.5, d: 0.30 },
      { f: 523.25, b: 4.0, d: 0.32 }, { f: 659.25, b: 4.5, d: 0.32 }, { f: 783.99, b: 5.0, d: 0.42 }, { f: 1046.5, b: 5.5, d: 0.35 },
      { f: 880.00, b: 6.0, d: 0.30 }, { f: 783.99, b: 6.5, d: 0.30 }, { f: 659.25, b: 7.0, d: 0.30 }, { f: 587.33, b: 7.5, d: 0.30 },
      { f: 659.25, b: 8.0, d: 0.32 }, { f: 783.99, b: 8.5, d: 0.32 }, { f: 880.00, b: 9.0, d: 0.36 }, { f: 987.77, b: 9.5, d: 0.36 },
      { f: 1046.5, b: 10.0, d: 0.55 }, { f: 880.00, b: 11.5, d: 0.35 }, { f: 783.99, b: 12.5, d: 0.38 }, { f: 659.25, b: 13.5, d: 0.42 },
      { f: 523.25, b: 14.5, d: 0.55 }
    ];
    const bassRoots = [130.81, 130.81, 196.0, 196.0, 220.0, 220.0, 174.61, 174.61, 196.0, 196.0, 130.81, 130.81, 174.61, 196.0, 130.81, 196.0];

    const playBar = () => {
      const ctx = this._ensureContext();
      if (ctx) {
        const now = ctx.currentTime + 0.02;
        for (let i = 0; i < 16; i++) {
          const t = now + i * beat;
          this._playTone({ type: 'sine', freq: 145, endFreq: 42, startTime: t, duration: 0.14, attack: 0.004, gain: 0.34 });
          this._playNoise({ startTime: t + beat * 0.5, duration: 0.055, gain: 0.11, filterType: 'highpass', filterFreq: 6800 });
          if (i % 2 === 1) {
            this._playNoise({ startTime: t, duration: 0.11, gain: 0.16, filterType: 'bandpass', filterFreq: 1850 });
          }
          const root = bassRoots[i % bassRoots.length];
          this._playTone({ type: 'sawtooth', freq: root, startTime: t, duration: beat * 0.45, attack: 0.008, gain: 0.14 });
          this._playTone({ type: 'sawtooth', freq: root * 2, startTime: t + beat * 0.5, duration: beat * 0.42, attack: 0.008, gain: 0.11 });
        }
        for (const n of leadNotes) {
          const t = now + n.b * beat;
          this._playTone({ type: 'square', freq: n.f, startTime: t, duration: n.d, attack: 0.01, gain: 0.12 });
          this._playTone({ type: 'triangle', freq: n.f * 0.5, startTime: t, duration: n.d, attack: 0.015, gain: 0.13 });
        }
      }

      // Split into 2 cleanly timed Dutch phrases so "Oma chi is een gele geile mannetje!" ALWAYS plays completely!
      this.speakLine('Gele mannetje! Geile mannetje! Gele mannetje!', {
        lang: 'nl-NL',
        pitch: 1.24,
        rate: 1.12,
        interrupt: true
      });
      if (this._geleLyricTimeout) clearTimeout(this._geleLyricTimeout);
      this._geleLyricTimeout = setTimeout(() => {
        if (!this._geleSongTimer) return;
        this.speakLine('Oma chi is een gele geile mannetje!', {
          lang: 'nl-NL',
          pitch: 1.28,
          rate: 1.08,
          interrupt: true
        });
      }, 2900);
      onLyricPulse?.();
    };
    playBar();
    this._geleSongTimer = setInterval(playBar, Math.round(16 * beat * 1000));
  }

  stopGeleMannetjeSong() {
    if (this._geleLyricTimeout) {
      clearTimeout(this._geleLyricTimeout);
      this._geleLyricTimeout = null;
    }
    if (this._geleSongTimer) {
      clearInterval(this._geleSongTimer);
      this._geleSongTimer = null;
    }
    try {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    } catch {}
  }

  /**
   * REAL HYPE EDM / HIP-HOP ANTHEM for Level 40: THE MYSTERY CLONE LEVEL!
   */
  startCloneAnthemSong(onLyricPulse = null) {
    this.stopCloneAnthemSong();
    const beat = 0.454; // ~132 BPM club anthem
    // Soaring brass/lead riff across 14 beats (~6.35s loop)
    const brassRiff = [
      { f: 440.0, b: 0.0, d: 0.34 }, { f: 523.25, b: 0.5, d: 0.28 }, { f: 659.25, b: 1.0, d: 0.42 },
      { f: 587.33, b: 2.0, d: 0.30 }, { f: 523.25, b: 2.5, d: 0.30 }, { f: 440.0, b: 3.0, d: 0.42 },
      { f: 659.25, b: 4.0, d: 0.36 }, { f: 783.99, b: 4.5, d: 0.36 }, { f: 880.0, b: 5.0, d: 0.55 },
      { f: 783.99, b: 6.5, d: 0.32 }, { f: 659.25, b: 7.0, d: 0.35 }, { f: 587.33, b: 7.5, d: 0.35 },
      { f: 523.25, b: 8.0, d: 0.38 }, { f: 659.25, b: 8.5, d: 0.34 }, { f: 783.99, b: 9.0, d: 0.44 },
      { f: 880.0, b: 10.0, d: 0.38 }, { f: 987.77, b: 10.5, d: 0.34 }, { f: 1046.5, b: 11.0, d: 0.65 },
      { f: 880.0, b: 12.5, d: 0.45 }
    ];
    const subRoots = [55.0, 55.0, 65.41, 65.41, 73.42, 73.42, 82.41, 73.42, 55.0, 55.0, 65.41, 73.42, 82.41, 55.0];

    const playBar = () => {
      const ctx = this._ensureContext();
      if (ctx) {
        const now = ctx.currentTime + 0.02;
        for (let i = 0; i < 14; i++) {
          const t = now + i * beat;
          this._playTone({ type: 'sine', freq: 155, endFreq: 38, startTime: t, duration: 0.20, attack: 0.004, gain: 0.38 });
          const sub = subRoots[i % subRoots.length];
          this._playTone({ type: 'triangle', freq: sub, startTime: t + 0.02, duration: beat * 0.85, attack: 0.01, gain: 0.24 });
          for (let h = 0; h < 2; h++) {
            this._playNoise({ startTime: t + h * beat * 0.5, duration: 0.04, gain: 0.09, filterType: 'highpass', filterFreq: 7600 });
          }
          if (i % 4 === 3) {
            for (let r = 0; r < 4; r++) {
              this._playNoise({ startTime: t + r * beat * 0.25, duration: 0.03, gain: 0.11, filterType: 'highpass', filterFreq: 8200 });
            }
          }
          if (i % 2 === 1) {
            this._playNoise({ startTime: t, duration: 0.13, gain: 0.20, filterType: 'bandpass', filterFreq: 1650 });
          }
        }
        for (const n of brassRiff) {
          const t = now + n.b * beat;
          this._playTone({ type: 'sawtooth', freq: n.f, startTime: t, duration: n.d, attack: 0.012, gain: 0.11 });
          this._playTone({ type: 'square', freq: n.f * 0.5, startTime: t, duration: n.d, attack: 0.015, gain: 0.10 });
        }
      }

      this.speakLine('Who is real? Who is fake?', {
        pitch: 1.12,
        rate: 1.14,
        interrupt: true
      });
      if (this._cloneLyricTimeout) clearTimeout(this._cloneLyricTimeout);
      this._cloneLyricTimeout = setTimeout(() => {
        if (!this._cloneSongTimer) return;
        this.speakLine('Find Oma chi and Opa Ruud!', {
          pitch: 1.16,
          rate: 1.08,
          interrupt: true
        });
      }, 2150);
      onLyricPulse?.();
    };
    playBar();
    this._cloneSongTimer = setInterval(playBar, Math.round(14 * beat * 1000));
  }

  stopCloneAnthemSong() {
    if (this._cloneLyricTimeout) {
      clearTimeout(this._cloneLyricTimeout);
      this._cloneLyricTimeout = null;
    }
    if (this._cloneSongTimer) {
      clearInterval(this._cloneSongTimer);
      this._cloneSongTimer = null;
    }
  }

  /**
   * Wooden garden shed door creak open SFX.
   */
  playShedDoorOpen() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._playTone({
      type: 'sawtooth',
      freq: 240,
      endFreq: 410,
      startTime: now,
      duration: 0.32,
      attack: 0.02,
      gain: 0.14,
      filterType: 'bandpass',
      filterFreq: 680,
      filterQ: 5.5
    });
  }

  /**
   * Uplifting chime when reviving a downed co-op teammate!
   */
  playReviveComplete() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this._playTone({
        type: 'triangle',
        freq: f,
        endFreq: f,
        startTime: now + idx * 0.075,
        duration: 0.28,
        attack: 0.01,
        gain: 0.26
      });
    });
  }

  /**
   * Stops any active continuous looping sounds (razor + horror ambience).
   */
  stopAllLoops() {
    this.playRazorStop();
    this.stopHorrorAmbience();
    this.stopGeleMannetjeSong();
    this.stopCloneAnthemSong();
  }

  /**
   * Optional Web Speech API helper safely wrapped in try/catch.
   * Never throws if speechSynthesis is unsupported or blocked.
   */
  speakLine(text, opts = {}) {
    try {
      if (!text || typeof window === 'undefined') return false;
      const synth = window.speechSynthesis;
      if (!synth || typeof window.SpeechSynthesisUtterance === 'undefined') {
        return false;
      }
      const {
        interrupt = false,
        pitch = 1.0,
        rate = 1.0,
        volume = this.volume,
        lang = 'en-US'
      } = opts || {};

      if (interrupt) {
        synth.cancel();
      }

      const utter = new window.SpeechSynthesisUtterance(String(text));
      utter.pitch = Math.max(0.1, Math.min(2.0, Number.isFinite(pitch) ? pitch : 1.0));
      utter.rate = Math.max(0.1, Math.min(4.0, Number.isFinite(rate) ? rate : 1.0));
      utter.volume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : this.volume));
      if (lang) {
        utter.lang = lang;
        try {
          const voices = synth.getVoices?.() || [];
          const prefix = lang.toLowerCase().split('-')[0];
          const match = voices.find(v => (v.lang || '').toLowerCase().startsWith(lang.toLowerCase()))
            || voices.find(v => (v.lang || '').toLowerCase().startsWith(prefix));
          if (match) utter.voice = match;
        } catch {}
      }

      synth.speak(utter);
      return true;
    } catch (_) {
      return false;
    }
  }
}

export const audio = new SoundEngine();
