/* Chirpy Dash — Retro 16-bit Web Audio API Synthesizer (Zero External Assets) */
(() => {
  const CG = (window.ChirpyGame = window.ChirpyGame || {});

  class ArcadeAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.bgmGain = null;
      this.muted = CG.Storage ? CG.Storage.isMuted() : false;
      this.bgmTimer = null;
      this.bgmStep = 0;
      this.bgmActive = false;
      this.bgmMode = 'normal'; // 'normal' | 'bonus'
      this.noiseBuffer = null;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.7;
        this.masterGain.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.85;
        this.sfxGain.connect(this.masterGain);

        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = 0.16;
        this.bgmGain.connect(this.masterGain);

        this.noiseBuffer = this._createNoiseBuffer();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    _createNoiseBuffer() {
      const length = this.ctx.sampleRate * 0.5;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (CG.Storage) CG.Storage.setMuted(this.muted);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.7, this.ctx.currentTime, 0.015);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      if (!this.muted) this.playUiClick();
      return this.muted;
    }

    suspend() {
      this.stopBgm();
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    }

    resume() {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    _tone(freqStart, freqEnd, duration, type = 'square', volume = 0.25, delay = 0, dest = null) {
      if (this.muted || !this.unlock()) return;
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freqStart), t0);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(volume, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(dest || this.sfxGain);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    }

    _noise(duration, filterFreq = 1200, volume = 0.22, delay = 0) {
      if (this.muted || !this.unlock() || !this.noiseBuffer) return;
      const t0 = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, t0);
      filter.Q.value = 1.4;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(t0);
      src.stop(t0 + duration + 0.02);
    }

    playUiClick() {
      this._tone(660, 880, 0.06, 'square', 0.16);
    }

    playJump() {
      this._tone(280, 690, 0.13, 'square', 0.19);
      this._tone(420, 920, 0.11, 'triangle', 0.14, 0.015);
    }

    playSpring() {
      this._tone(210, 820, 0.16, 'triangle', 0.25);
      this._tone(340, 1180, 0.18, 'square', 0.16, 0.04);
    }

    playChickPickup(chainLength) {
      // Ascending major pentatonic scale per chick in chain!
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
      const idx = Math.min(scale.length - 1, Math.max(0, (chainLength || 1) - 1));
      const base = scale[idx];
      this._tone(base, base * 1.15, 0.075, 'square', 0.2);
      this._tone(base * 1.5, base * 1.5, 0.095, 'triangle', 0.18, 0.055);
    }

    playPropPickup() {
      this._tone(440, 620, 0.07, 'triangle', 0.18);
    }

    playThrow() {
      this._tone(540, 220, 0.12, 'triangle', 0.2);
      this._noise(0.09, 2000, 0.18);
    }

    playEnemyBonk(comboCount = 1) {
      const pitchBoost = Math.min(1.5, 1 + (comboCount - 1) * 0.18);
      this._noise(0.08, 700, 0.28);
      this._tone(180 * pitchBoost, 95, 0.11, 'sawtooth', 0.26);
      this._tone(680 * pitchBoost, 320 * pitchBoost, 0.19, 'square', 0.2, 0.04);
    }

    playChainBreak() {
      this._tone(740, 410, 0.11, 'sawtooth', 0.24, 0);
      this._tone(620, 310, 0.11, 'sawtooth', 0.24, 0.09);
      this._tone(520, 220, 0.14, 'square', 0.22, 0.18);
    }

    playDoorDeposit(count, isPerfect) {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      const steps = Math.min(notes.length, Math.max(2, count + 1));
      for (let i = 0; i < steps; i++) {
        this._tone(notes[i], notes[i], 0.11, 'square', 0.2, i * 0.055);
        this._tone(notes[i] * 0.5, notes[i] * 0.5, 0.11, 'triangle', 0.15, i * 0.055);
      }
      if (isPerfect) {
        const offset = steps * 0.055 + 0.04;
        [1046.5, 1318.51, 1567.98, 2093.0].forEach((n, idx) => {
          this._tone(n, n, 0.22, 'square', 0.2, offset + idx * 0.05);
        });
      }
    }

    playLevelClear() {
      const melody = [
        [523.25, 0.1, 0],
        [659.25, 0.1, 0.1],
        [783.99, 0.1, 0.2],
        [1046.5, 0.18, 0.3],
        [880.0, 0.1, 0.5],
        [987.77, 0.1, 0.6],
        [1046.5, 0.34, 0.7]
      ];
      for (const [f, d, t] of melody) {
        this._tone(f, f, d, 'square', 0.22, t);
        this._tone(f * 0.5, f * 0.5, d, 'triangle', 0.16, t);
      }
    }

    playBonusCatch(streak = 1) {
      const f = 587.33 * Math.pow(1.06, Math.min(12, streak));
      this._tone(f, f * 1.25, 0.09, 'square', 0.2);
      this._tone(f * 1.5, f * 1.5, 0.12, 'triangle', 0.15, 0.04);
    }

    playPlayerHit() {
      this._noise(0.16, 450, 0.3);
      this._tone(360, 95, 0.28, 'sawtooth', 0.25);
      this._tone(260, 70, 0.32, 'square', 0.18, 0.06);
    }

    playExtraLife() {
      const notes = [659.25, 783.99, 1318.51, 1046.5, 1174.66, 1567.98];
      notes.forEach((n, i) => {
        this._tone(n, n, 0.1, 'square', 0.2, i * 0.07);
      });
    }

    startBgm(mode = 'normal') {
      this.bgmMode = mode;
      if (this.bgmActive) return;
      this.bgmActive = true;
      this.bgmStep = 0;

      // Upbeat Sega-arcade style bouncy bass & lead arpeggio loop
      const normalLead = [
        523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 659.25,
        523.25, 0, 440.0, 523.25, 587.33, 659.25, 783.99, 0,
        880.0, 0, 783.99, 659.25, 783.99, 0, 659.25, 587.33,
        523.25, 587.33, 659.25, 783.99, 659.25, 0, 523.25, 0
      ];
      const normalBass = [
        130.81, 196.0, 130.81, 196.0, 146.83, 220.0, 146.83, 220.0,
        164.81, 246.94, 164.81, 246.94, 146.83, 220.0, 196.0, 146.83
      ];
      const bonusLead = [
        659.25, 783.99, 987.77, 1046.5, 987.77, 783.99, 880.0, 987.77,
        1046.5, 0, 1174.66, 1046.5, 987.77, 880.0, 783.99, 659.25
      ];

      const tick = () => {
        if (!this.bgmActive) return;
        const interval = this.bgmMode === 'bonus' ? 125 : 155;
        if (!this.muted && this.ctx && this.ctx.state === 'running') {
          const leadArr = this.bgmMode === 'bonus' ? bonusLead : normalLead;
          const lead = leadArr[this.bgmStep % leadArr.length];
          const bass = normalBass[this.bgmStep % normalBass.length];
          if (lead > 0) {
            this._tone(lead, lead, 0.09, 'square', 0.16, 0, this.bgmGain);
          }
          if (bass > 0 && this.bgmStep % 2 === 0) {
            this._tone(bass, bass, 0.11, 'triangle', 0.24, 0, this.bgmGain);
          }
        }
        this.bgmStep = (this.bgmStep + 1) % 64;
        this.bgmTimer = window.setTimeout(tick, interval);
      };
      tick();
    }

    stopBgm() {
      this.bgmActive = false;
      if (this.bgmTimer) {
        window.clearTimeout(this.bgmTimer);
        this.bgmTimer = null;
      }
    }
  }

  CG.Audio = new ArcadeAudio();
})();
