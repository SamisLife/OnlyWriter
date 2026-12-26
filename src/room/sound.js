// What a room sounds like. Everything is worked out from noise and a few low notes, so there
// are no recordings to load. It's off unless you turn it on.
((root) => {
  const OW = (root.OnlyWriter = root.OnlyWriter || {});
  const SECONDS = 9;
  const FADE = 0.6; // the end of each loop blends into its start

  // Noise with only the part between two pitches left in, as a function that gives the next value.
  const hush = (rand, rate, low, high) => {
    const a = 1 - Math.exp((-6.2832 * high) / rate);
    const b = 1 - Math.exp((-6.2832 * low) / rate);
    let x = 0; let y = 0; let z = 0;
    return () => { x += a * (rand() * 2 - 1 - x); y += a * (x - y); z += b * (y - z); return y - z; };
  };

  // Each one fills `out` with sound at `rate` values a second.
  const LAYERS = {
    // Rain on a window: a soft wash, and drops landing on the glass.
    rain(out, rate, rand) {
      const wash = hush(rand, rate, 500, 5200);
      for (let i = 0; i < out.length; i++) out[i] = wash();
      const drops = Math.round((out.length / rate) * 55);
      for (let d = 0; d < drops; d++) {
        const at = Math.floor(rand() * out.length);
        const pitch = (1400 + rand() * 3800) * 6.2832 / rate;
        const loud = 0.03 + 0.24 * rand() ** 5;
        const long = Math.floor(rate * (0.004 + rand() * 0.012));
        for (let i = 0; i < long * 5 && at + i < out.length; i++) out[at + i] += loud * Math.sin(pitch * i) * Math.exp(-i / long);
      }
    },
    // Far-off air, for anywhere quiet. High enough for a laptop's speakers.
    air(out, rate, rand) {
      const wind = hush(rand, rate, 140, 900);
      for (let i = 0; i < out.length; i++) out[i] = wind() * (0.8 + 0.2 * Math.sin((i / rate / SECONDS) * 6.2832));
    },
    // Wheels over rail joints, two knocks at a time.
    train(out, rate, rand) {
      const rumble = hush(rand, rate, 35, 170);
      const knock = hush(rand, rate, 90, 700);
      const beat = SECONDS / 6;
      for (let i = 0; i < out.length; i++) {
        const t = (i / rate) % beat;
        let hit = 0;
        for (const [at, loud] of [[0.05, 1], [0.21, 0.75]]) if (t > at) hit += loud * Math.exp(-(t - at) / 0.05) * Math.min(1, (t - at) / 0.004);
        out[i] = rumble() + knock() * hit * 1.5;
      }
    },
    // Machinery that keeps a station alive. Every note fits the loop a whole number of times.
    hum(out, rate, rand) {
      const fans = hush(rand, rate, 130, 700);
      for (let i = 0; i < out.length; i++) {
        const t = i / rate;
        const swell = 0.75 + 0.25 * Math.sin((t / SECONDS) * 6.2832);
        out[i] = fans() * 0.9 + swell * (0.05 * Math.sin(6.2832 * 55 * t) + 0.03 * Math.sin(6.2832 * 110 * t) + 0.02 * Math.sin(6.2832 * 220 * t));
      }
    },
  };
  OW.SOUNDS = Object.keys(LAYERS);

  // One loop of a sound, at an even loudness.
  OW.soundLoop = function soundLoop(name, rate) {
    let seed = 7;
    const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const n = Math.round(SECONDS * rate);
    const fade = Math.round(FADE * rate);
    const long = new Float32Array(n + fade);
    LAYERS[name](long, rate, rand);
    const out = long.slice(0, n);
    for (let i = 0; i < fade; i++) { const k = i / fade; out[i] = long[i] * Math.sqrt(k) + long[n + i] * Math.sqrt(1 - k); }
    let sum = 0;
    for (const v of out) sum += v * v;
    const level = 0.1 / (Math.sqrt(sum / n) || 1);
    for (let i = 0; i < n; i++) out[i] = Math.max(-0.95, Math.min(0.95, out[i] * level));
    return out;
  };

  OW.Sound = class Sound {
    constructor() {
      this.mix = {};
      this.layers = {};
      const wake = () => this.update();
      // Browsers only allow sound once you've clicked or typed something.
      for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, wake, true);
      document.addEventListener('visibilitychange', wake);
    }
    // mix: how loud each sound should be, from 0 to 1, such as { rain: 1 }. {} is silence.
    play(mix) { this.mix = mix; this.update(); }

    update() {
      const mix = document.hidden ? {} : this.mix;
      const wanted = Object.values(mix).some((v) => v > 0);
      if (!this.audio) {
        if (!wanted || !(navigator.userActivation && navigator.userActivation.hasBeenActive)) return;
        this.audio = new AudioContext();
        this.master = this.audio.createGain();
        this.master.gain.value = 0.55;
        this.master.connect(this.audio.destination);
      }
      clearTimeout(this.rest);
      if (wanted) { if (this.audio.state !== 'running') this.audio.resume(); } else this.rest = setTimeout(() => this.audio.suspend(), 1500);
      const now = this.audio.currentTime;
      for (const name of OW.SOUNDS) {
        const loud = mix[name] || 0;
        if (!loud && !this.layers[name]) continue;
        const layer = (this.layers[name] = this.layers[name] || this.start(name));
        if (layer.loud !== loud) { layer.gain.setTargetAtTime(loud, now, 0.4); layer.loud = loud; }
      }
    }

    // The same loop on each side, out of step with itself, so it sounds wide.
    start(name) {
      const { audio } = this;
      const loop = OW.soundLoop(name, audio.sampleRate);
      const buffer = audio.createBuffer(1, loop.length, audio.sampleRate);
      buffer.copyToChannel(loop, 0);
      const out = audio.createGain();
      out.gain.value = 0;
      out.connect(this.master);
      // Knocks and notes have to land together, so those stay in the middle.
      for (const side of name === 'rain' || name === 'air' ? [-0.8, 0.8] : [0]) {
        const source = audio.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const pan = audio.createStereoPanner();
        pan.pan.value = side;
        source.connect(pan);
        pan.connect(out);
        source.start(0, side > 0 ? SECONDS * 0.43 : 0);
      }
      return { gain: out.gain, loud: 0 };
    }
  };

  if (typeof module !== 'undefined') module.exports = OW;
})(typeof window === 'undefined' ? globalThis : window);
