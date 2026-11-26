// Storm Slalom — procedural sound, no audio files. Wind is filtered noise,
// the engine is a low oscillator whose pitch follows the throttle, thunder
// is a burst of low-passed noise on each lightning strike, and a gate
// clearance is a two-note chime. All of it starts on the first key press.
export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    wind: null,
    engine: null,
    engineGain: null,
    muted: false,
    started: false,

    ensure() {
      if (this.started) return;
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new Ctx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);

        // Wind: looping noise through a band-pass that opens with speed.
        const windBuf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
        const data = windBuf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const windSrc = this.ctx.createBufferSource();
        windSrc.buffer = windBuf;
        windSrc.loop = true;
        const windFilter = this.ctx.createBiquadFilter();
        windFilter.type = 'bandpass';
        windFilter.frequency.value = 420;
        windFilter.Q.value = 0.6;
        this.wind = this.ctx.createGain();
        this.wind.gain.value = 0.0;
        windSrc.connect(windFilter).connect(this.wind).connect(this.master);
        windSrc.start();
        this.windFilter = windFilter;

        // Engine: a sawtooth plus a sub sine, pitch follows throttle.
        this.engine = this.ctx.createOscillator();
        this.engine.type = 'sawtooth';
        this.engine.frequency.value = 55;
        const sub = this.ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.value = 28;
        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.value = 0.0;
        const engineFilter = this.ctx.createBiquadFilter();
        engineFilter.type = 'lowpass';
        engineFilter.frequency.value = 320;
        this.engine.connect(engineFilter);
        sub.connect(engineFilter);
        engineFilter.connect(this.engineGain).connect(this.master);
        this.engine.start();
        sub.start();
        this.sub = sub;

        this.started = true;
      } catch (err) {
        // No audio device: the game plays silent.
        this.started = false;
      }
    },

    update(throttle, speed, dt) {
      if (!this.started) return;
      const t = this.ctx.currentTime;
      this.wind.gain.setTargetAtTime(0.02 + (speed / 120) * 0.22, t, 0.1);
      this.windFilter.frequency.setTargetAtTime(300 + speed * 6, t, 0.1);
      this.engine.frequency.setTargetAtTime(48 + throttle * 70 + speed * 0.35, t, 0.08);
      this.sub.frequency.setTargetAtTime(24 + throttle * 34, t, 0.08);
      this.engineGain.gain.setTargetAtTime(0.03 + throttle * 0.09, t, 0.1);
    },

    thunder() {
      if (!this.started) return;
      const dur = 1.6;
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 140;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.5;
      src.connect(filter).connect(gain).connect(this.master);
      src.start();
    },

    chime() {
      if (!this.started) return;
      for (const [freq, delay] of [[880, 0], [1318, 0.09]]) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.0001, this.ctx.currentTime + delay);
        gain.exponentialRampToValueAtTime(0.22, this.ctx.currentTime + delay + 0.02);
        gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + delay + 0.5);
        osc.connect(gain).connect(this.master);
        osc.start(this.ctx.currentTime + delay);
        osc.stop(this.ctx.currentTime + delay + 0.55);
      }
    },

    buzz() {
      if (!this.started) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = 140;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.14, this.ctx.currentTime);
      gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.35);
      osc.connect(gain).connect(this.master);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.4);
    },

    toggleMute() {
      this.muted = !this.muted;
      if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
      return this.muted;
    },
  };
  return audio;
}
