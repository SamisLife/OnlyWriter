// Runs the room: relights every character each frame and draws it on the GPU.
(() => {
  const OW = (window.OnlyWriter = window.OnlyWriter || {});
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const TAILS = 5;
  const FPS = 20;
  // What each color of light looks like once writing switches it on.
  const LIGHTS = [[1, 0.56, 0.18], [1, 0.7, 0.36], [1, 0.56, 0.18], [1, 0.2, 0.5], [0.22, 0.72, 1], [0.25, 1, 0.5], [1, 0.16, 0.1]];
  const WARM = [1, 0.58, 0.18];
  const SPINES = [[150, 62, 58], [206, 160, 74], [58, 110, 118], [214, 200, 168], [92, 70, 120], [178, 98, 62], [74, 116, 84], [186, 118, 128], [62, 78, 128], [120, 126, 122]];

  // Unless a room says otherwise, what moves is a cat's tail: two flicks, then a rest.
  const flick = (time) => { const t = time % 11; return t < 2.4 ? Math.sin((t / 2.4) * Math.PI * 4 - Math.PI / 2) * 0.5 + 0.5 : 0; };

  // Smooth drifting noise for clouds and steam.
  const NS = 64;
  const noiseGrid = (() => { const r = OW.rng(99); return Float32Array.from({ length: NS * NS }, r); })();
  function noise(x, y) {
    const xi = Math.floor(x); const yi = Math.floor(y);
    let fx = x - xi; let fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const at = (a, b) => noiseGrid[(b & (NS - 1)) * NS + (a & (NS - 1))];
    const a = at(xi, yi); const b = at(xi + 1, yi); const c = at(xi, yi + 1); const d = at(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }

  const VERT = `#version 300 es
  void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.-1.,0.,1.); }`;
  const FRAG = `#version 300 es
  precision highp float; precision highp int;
  uniform sampler2D ink, paper, atlas; uniform ivec2 cell, grid; uniform int height; out vec4 o;
  void main(){
    ivec2 p = ivec2(gl_FragCoord.xy); p.y = height - 1 - p.y;
    ivec2 c = min(p / cell, grid - 1); ivec2 l = p - (p / cell) * cell;
    vec4 f = texelFetch(ink, c, 0); vec3 b = texelFetch(paper, c, 0).rgb;
    int g = int(f.a * 255. + .5);
    float a = texelFetch(atlas, ivec2(g % 16, g / 16) * cell + l, 0).a;
    o = vec4(mix(b, f.rgb, a), 1.);
  }`;

  class Screen {
    constructor(canvas) {
      this.canvas = canvas;
      this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
      if (this.gl) {
        canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
        canvas.addEventListener('webglcontextrestored', () => { this.program(); if (this.onRestore) this.onRestore(); if (this.glyphs) this.resize(this.cols, this.rows, this.glyphs); });
        this.program();
      } else this.ctx = canvas.getContext('2d');
    }
    program() {
      const gl = this.gl;
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`OnlyWriter room: ${gl.getProgramInfoLog(p)}`);
      gl.useProgram(p);
      this.u = (n) => gl.getUniformLocation(p, n);
      this.tex = ['ink', 'paper', 'atlas'].map((name, i) => {
        const t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
        for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
        for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
        gl.uniform1i(this.u(name), i);
        return t;
      });
      gl.bindVertexArray(gl.createVertexArray());
    }
    resize(cols, rows, glyphs) {
      Object.assign(this, { cols, rows, glyphs });
      const gl = this.gl;
      if (!gl) return;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, glyphs.atlas);
      gl.uniform2i(this.u('cell'), glyphs.cellW, glyphs.cellH);
      gl.uniform2i(this.u('grid'), cols, rows);
      gl.uniform1i(this.u('height'), this.canvas.height);
    }
    draw(ink, paper) {
      const { gl, cols, rows, glyphs } = this;
      if (gl) {
        [ink, paper].forEach((data, i) => {
          gl.activeTexture(gl.TEXTURE0 + i);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        });
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return;
      }
      const { ctx } = this;
      const { cellW: w, cellH: h } = glyphs;
      ctx.font = `600 ${w / 0.6}px "SF Mono", Menlo, Consolas, monospace`;
      ctx.textBaseline = 'middle';
      for (let i = 0; i < cols * rows; i++) {
        const x = (i % cols) * w; const y = Math.floor(i / cols) * h; const j = i * 4;
        ctx.fillStyle = `rgb(${paper[j]},${paper[j + 1]},${paper[j + 2]})`;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = `rgb(${ink[j]},${ink[j + 1]},${ink[j + 2]})`;
        ctx.fillText(String.fromCharCode(32 + ink[j + 3]), x, y + h / 2);
      }
    }
  }

  OW.Room = class Room {
    constructor(canvas, { cell = null, size = null, onFrame, room = '', frozen = false, dark = false } = {}) {
      this.canvas = canvas;
      this.cell = cell;
      this.size = size;      // a fixed [width, height] for a single picture, which doesn't run by itself
      this.scene = OW.findRoom(room);
      this.onFrame = onFrame;
      this.screen = new Screen(canvas);
      this.screen.onRestore = () => { this.stale = true; };
      this.hour = null;      // null follows the real clock
      this.warmth = 0;       // what you see
      this.energy = 0;       // what typing adds up to
      this.lastKey = -1e9;
      this.posts = [];
      this.hover = -1;
      this.clock = 0;
      this.still = matchMedia('(prefers-reduced-motion: reduce)');
      this.frozen = frozen;  // a still picture with the lamp off, for anyone who wants less going on
      this.dark = dark;      // the lamp stays off, but everything still moves
      this.stale = true;     // a frozen room is only drawn again when something in it changed
      this.build();
      this.last = 0;
      if (size) return;
      this.observer = new ResizeObserver(() => { clearTimeout(this.rz); this.rz = setTimeout(() => this.build(), 90); });
      this.observer.observe(canvas);
      const loop = (now) => {
        this.raf = requestAnimationFrame(loop);
        if (now - this.last < 1000 / FPS - 4) return;
        if (this.frozen && !this.stale && now - this.last < 60e3) return; // once a minute, for the time of day
        const real = Math.min(2, (now - this.last) / 1000);
        this.last = now;
        this.step(Math.min(0.1, real), now, real);
      };
      this.loop = loop;
      this.raf = requestAnimationFrame(loop);
    }

    pause() { cancelAnimationFrame(this.raf); this.raf = 0; }
    resume() { if (!this.raf) { this.last = performance.now(); this.stale = true; this.raf = requestAnimationFrame(this.loop); } }

    destroy() {
      this.pause();
      clearTimeout(this.rz);
      if (this.observer) this.observer.disconnect();
      const lose = this.screen.gl && this.screen.gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext(); // browsers only allow a few of these at a time
    }

    // Call on every keystroke.
    typed() { if (this.frozen || this.dark) return; this.energy = Math.min(1, this.energy + 0.055 * (1.15 - this.energy)); this.lastKey = performance.now(); }

    setHour(h) { this.hour = h; this.stale = true; }
    freeze(yes) {
      if (yes === this.frozen) return;
      this.frozen = yes;
      this.stale = true;
      if (!yes) return;
      this.energy = this.warmth = 0;
      for (const s of this.spines || []) s.born = -10; // nothing stops halfway onto the shelf
      if (this.L) this.pose(0);
    }
    setDark(yes) {
      if (yes === this.dark) return;
      this.dark = yes;
      this.stale = true;
      if (yes) this.energy = this.warmth = 0;
    }
    setRoom(id) {
      const scene = OW.findRoom(id);
      if (scene === this.scene) return;
      this.scene = scene;
      this.build();
    }
    currentHour() {
      if (this.scene.hour !== undefined) return this.scene.hour; // some rooms are always the same time
      if (this.hour !== null) return this.hour;
      const d = new Date();
      return d.getHours() + d.getMinutes() / 60;
    }

    // How loud each sound should be right now. Rain is only heard while it's raining.
    soundscape() {
      const sky = OW.daylight(this.currentHour());
      if (this.scene.sky) this.scene.sky(sky);
      const mix = { ...(this.scene.sound || { rain: 1, air: 0.5 }) };
      if (mix.rain) mix.rain *= Math.min(1, sky.rain);
      return mix;
    }

    // Oldest first: [{ id, text, date }]
    setPosts(posts) { this.posts = posts.slice(); this.shelve(); }
    addPost(post) {
      this.posts.push(post);
      this.shelve();
      const s = this.spines[this.spines.length - 1];
      if (s && !this.frozen && !this.still.matches) s.born = this.clock;
    }

    recordAt(clientX, clientY) {
      const b = this.canvas.getBoundingClientRect();
      const c = Math.floor((clientX - b.left) / this.cw);
      const r = Math.floor((clientY - b.top) / this.ch);
      const s = this.spines.find((k) => c >= k.c && c < k.c + k.w && r >= k.top - 1 && r <= this.shelfR1);
      if (!s) return null;
      return { post: s.post, left: b.left + s.c * this.cw, width: s.w * this.cw, top: b.top + (s.top - 1) * this.ch };
    }
    setHover(post) { const id = post ? post.id : -1; if (id !== this.hover) this.stale = true; this.hover = id; }

    build() {
      const [W, H] = this.size || [this.canvas.clientWidth, this.canvas.clientHeight];
      if (!W || !H) return;
      const dpr = this.size ? 1 : Math.min(2, window.devicePixelRatio || 1);
      // Smaller windows get smaller characters, so objects keep their shape.
      const [cellW, cellH] = this.cell || (Math.min(W / 1440, H / 900) < 0.86 ? [5, 9] : [6, 11]);
      const cwD = Math.round(cellW * dpr);
      const chD = Math.round(cellH * dpr);
      this.canvas.width = Math.round(W * dpr);
      this.canvas.height = Math.round(H * dpr);
      this.cw = cwD / dpr;
      this.ch = chD / dpr;
      this.cols = Math.ceil(this.canvas.width / cwD);
      this.rows = Math.ceil(this.canvas.height / chD);
      if (!this.glyphs || this.glyphs.cellW !== cwD || this.glyphs.cellH !== chD) this.glyphs = OW.buildGlyphs(cwD, chD);
      this.screen.resize(this.cols, this.rows, this.glyphs);

      const n = this.cols * this.rows;
      this.L = OW.layout(W, H, this.scene);
      this.alpha = new Float32Array(n * 6);
      this.lum = new Float32Array(n * 6);
      this.rgb = new Float32Array(n * 3);
      this.cover = new Float32Array(n);
      this.ao = new Float32Array(n);
      this.lw = new Float32Array(n);
      this.ll = new Float32Array(n);
      this.dist = new Float32Array(n);
      this.beam = new Float32Array(n);
      this.bulb = new Float32Array(n);
      this.desk = new Uint8Array(n);
      this.ink = new Uint8Array(n * 4);
      this.paper = new Uint8Array(n * 4);
      this.wet = new Float32Array(n);
      this.wetGlyph = new Uint8Array(n);

      const make = () => {
        const c = document.createElement('canvas');
        c.width = this.cols * 4;
        c.height = this.rows * 6;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.scale(4 / this.cw, 6 / this.ch);
        return x;
      };
      const color = make();
      const normal = make();
      // Paint every pose of the part that moves, ending on the one at rest.
      this.tails = [];
      let box = null;
      for (let t = TAILS - 1; t >= 0; t--) {
        for (const c of [color, normal]) { c.save(); c.resetTransform(); c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); }
        this.scene.paint(new OW.Art(color, normal, this.L, t / (TAILS - 1)), this.L);
        if (!box) {
          const [x0, y0, x1, y1] = this.L.moving || [0, 0, 1, 1];
          const c0 = clamp(Math.floor(x0 / this.cw), 0, this.cols - 1);
          const r0 = clamp(Math.floor(y0 / this.ch), 0, this.rows - 1);
          box = [c0, r0, clamp(Math.ceil(x1 / this.cw), c0 + 1, this.cols), clamp(Math.ceil(y1 / this.ch), r0 + 1, this.rows)];
        }
        this.sample(color, normal, t === 0 ? [0, 0, this.cols, this.rows] : box);
        this.tails[t] = this.snapshot(box);
      }
      this.box = box;
      this.tail = 0;

      this.view = new OW.View(this.scene, this.cols, this.rows, this.L, this.cw, this.ch);
      const drops = Math.round(this.cols * 0.5);
      this.drops = Array.from({ length: drops }, () => this.drop({}, true));
      this.shelve();
      if (this.frozen || this.still.matches || document.hidden) this.render(0);
    }

    // Reads the painted room into per-character data, with lighting worked out once.
    sample(color, normal, [c0, r0, c1, r1]) {
      const { cols, L, cw, ch } = this;
      const w = (c1 - c0) * 4;
      const a = color.getImageData(c0 * 4, r0 * 6, w, (r1 - r0) * 6).data;
      const b = normal.getImageData(c0 * 4, r0 * 6, w, (r1 - r0) * 6).data;
      const dirX = -Math.sin(L.lamp.angle);
      const dirY = Math.cos(L.lamp.angle);
      for (let r = r0; r < r1; r++) {
        for (let c = c0; c < c1; c++) {
          const i = r * cols + c;
          let R = 0, G = 0, B = 0, nx = 0, ny = 0, ao = 0, sum = 0;
          for (let k = 0; k < 6; k++) {
            let al = 0, lu = 0;
            for (let sy = 0; sy < 2; sy++) for (let sx = 0; sx < 2; sx++) {
              const j = (((r - r0) * 6 + (k >> 1) * 2 + sy) * w + (c - c0) * 4 + (k & 1) * 2 + sx) * 4;
              const f = a[j + 3] / 255;
              al += f;
              lu += f * (a[j] * 0.3 + a[j + 1] * 0.59 + a[j + 2] * 0.11);
              R += a[j] * f; G += a[j + 1] * f; B += a[j + 2] * f;
              nx += (b[j] / 127.5 - 1) * f; ny += (b[j + 1] / 127.5 - 1) * f; ao += (b[j + 2] / 255) * f;
              sum += f;
            }
            this.alpha[i * 6 + k] = al / 4;
            this.lum[i * 6 + k] = al ? lu / al / 255 : 0;
          }
          const s = sum || 1;
          this.cover[i] = sum / 24;
          this.rgb[i * 3] = R / s / 255; this.rgb[i * 3 + 1] = G / s / 255; this.rgb[i * 3 + 2] = B / s / 255;
          nx /= s; ny /= s; ao /= s;
          this.ao[i] = ao;

          const x = (c + 0.5) * cw;
          const y = (r + 0.5) * ch;
          const below = Math.max(0, y - L.winBottom);
          this.lw[i] = (Math.max(0, -ny) * 0.95 + Math.abs(nx) * 0.42 + 0.16) * ao / (1 + (below / (L.H * 0.2)) ** 2);
          this.desk[i] = ny < -0.6 && y > L.deskBack && y < L.deskFront ? 1 : 0;

          const dx = x - L.bulb.x;
          const dy = y - L.bulb.y;
          const d = Math.hypot(dx, dy) || 1;
          const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          const face = Math.max(0, (nx * -dx + ny * -dy) / d) * 1.05 + nz * 0.5;
          const cos = (dx * dirX + dy * dirY) / d;
          const cone = smooth(0.3, 0.86, cos);
          const fall = 1 / (1 + (d / (330 * L.u)) ** 2);
          this.dist[i] = d;
          this.ll[i] = face * ao * fall * (0.13 + 1.75 * cone);
          this.beam[i] = cone * Math.exp(-d / (230 * L.u)) * 0.34 + Math.exp(-d / (70 * L.u)) * 0.3;
          const ax = dx * dirY - dy * dirX;
          const al = dx * dirX + dy * dirY;
          this.bulb[i] = smooth(1, 0.55, Math.hypot(ax / (66 * L.u), al / (15 * L.u)));
        }
      }
    }

    fields() { return [[this.alpha, 6], [this.lum, 6], [this.rgb, 3], [this.cover, 1], [this.ao, 1], [this.lw, 1], [this.ll, 1], [this.desk, 1]]; }
    snapshot([c0, r0, c1, r1]) {
      return this.fields().map(([f, k]) => {
        const rows = [];
        for (let r = r0; r < r1; r++) rows.push(f.slice((r * this.cols + c0) * k, (r * this.cols + c1) * k));
        return rows;
      });
    }
    pose(t) {
      if (t === this.tail) return;
      this.tail = t;
      const [c0, r0] = this.box;
      this.fields().forEach(([f, k], n) => this.tails[t][n].forEach((row, r) => f.set(row, ((r0 + r) * this.cols + c0) * k)));
    }

    // Newest record sits furthest right. Each spine is lettered with its post.
    shelve() {
      if (!this.L) return;
      this.stale = true;
      const { L, cols } = this;
      this.shelfR0 = Math.ceil((L.shelfTop + 9 * L.u) / this.ch);
      this.shelfR1 = Math.min(this.rows - 1, Math.floor(L.shelfBottom / this.ch) - 1);
      const height = this.shelfR1 - this.shelfR0 + 1;
      const old = new Map((this.spines || []).map((s) => [s.post.id, s.born]));
      const width = (p) => (p.text.length > 90 ? 5 : p.text.length > 30 ? 4 : 3);
      let first = this.posts.length;
      let used = 4;
      while (first > 0 && used + width(this.posts[first - 1]) < cols - 4) used += width(this.posts[--first]);
      let c = 3;
      this.spines = this.posts.slice(first).map((post) => {
        const h = hash(post.text.length * 7.3 + post.text.charCodeAt(0) * 1.7 + String(post.id).length);
        const s = {
          post, c, w: width(post), top: this.shelfR0 + 1 + Math.floor(h * Math.min(3, height * 0.25)),
          color: SPINES[Math.floor(hash(h * 91 + post.text.length) * SPINES.length)].map((v) => v / 255),
          letters: (post.text.replace(/https?:\S+/g, '').normalize('NFD').replace(/[^\x21-\x7e ]/g, '').replace(/\s+/g, ' ').trim() || '*').toUpperCase(),
          born: old.has(post.id) ? old.get(post.id) : -10, lift: 0,
        };
        c += s.w;
        return s;
      });
    }

    drop(d, anywhere) {
      d.c = Math.floor(Math.random() * this.cols);
      d.y = anywhere ? Math.random() * this.rows * 0.7 : -Math.random() * 12;
      d.v = 1.5 + Math.random() * 7;
      d.len = 3 + Math.random() * 9;
      d.wait = Math.random() * 2;
      d.gate = Math.random();
      return d;
    }

    step(dt, now, real = dt) {
      this.stale = false;
      const still = this.frozen || this.still.matches;
      if (!still) this.clock += dt;
      // Holds while you write, then cools over several seconds.
      if (now - this.lastKey > 2600) this.energy *= Math.exp(-real / 4.5);
      this.warmth += (this.energy - this.warmth) * (1 - Math.exp(-real / (this.energy > this.warmth ? 0.45 : 1.2)));
      if (!still) {
        this.pose(Math.round(clamp((this.scene.sway || flick)(this.clock)) * (TAILS - 1)));
        this.view.flatten(this.clock);
      }
      this.render(still ? 0 : dt);
      if (this.onFrame) this.onFrame(this);
    }

    weather(dt, rain) {
      const { cols, rows, wet, wetGlyph, glyphs } = this;
      wet.fill(0);
      if (rain < 0.02) return;
      const G = ["|", ":", "'", '.'].map(glyphs.code);
      const head = glyphs.code('o');
      const end = Math.ceil(this.L.sill / this.ch);
      // Rain falling outside.
      for (let c = 0; c < cols; c++) {
        const h = hash(c * 3.7);
        if (h > rain * 0.8) continue;
        const span = 14 + Math.floor(hash(c) * 24);
        const p = Math.floor(this.clock * (30 + h * 26) + hash(c * 9.1) * 100);
        for (let r = 0; r < end; r++) {
          const k = (((p - r) % span) + span) % span;
          if (k < 3) { const i = r * cols + c; wet[i] = 0.2 - k * 0.05; wetGlyph[i] = G[0]; }
        }
      }
      // Drops that catch on the glass, then run.
      for (const d of this.drops) {
        if (d.gate > rain) continue;
        d.wait -= dt;
        if (d.wait < 0) {
          d.y += d.v * dt;
          if (Math.random() < dt * 0.5) d.wait = Math.random() * 2.4;
          if (Math.random() < dt * 0.35) d.c += Math.random() < 0.5 ? -1 : 1;
        }
        if (d.y - d.len > end) this.drop(d);
        const r0 = Math.floor(d.y);
        for (let k = 0; k < d.len; k++) {
          const r = r0 - k;
          if (r < 0 || r >= end || d.c < 0 || d.c >= cols) continue;
          const i = r * cols + d.c;
          const v = k === 0 ? 0.85 : 0.5 * (1 - k / d.len);
          if (v > wet[i]) { wet[i] = v; wetGlyph[i] = k === 0 ? head : k < d.len * 0.4 ? G[0] : k < d.len * 0.7 ? G[1] : G[3]; }
        }
      }
    }

    render(dt) {
      if (!this.L) return;
      const { cols, rows, L, cw, ch, view, glyphs, ink, paper, alpha, lum, rgb, cover, ao, lw, ll, dist, beam, bulb, desk, wet, wetGlyph } = this;
      const D = OW.daylight(this.currentHour());
      D.clouds = 1;
      if (this.scene.sky) this.scene.sky(D);
      const T = this.clock;
      const w = this.warmth;
      const night = clamp(1 - (D.top[0] + D.top[1] + D.top[2]) / 0.7);
      this.weather(dt, this.frozen ? 0 : D.rain * 0.7); // rain stopped in midair looks like scratches

      // The world is black and white. Only the lamp carries color.
      const grey = (c, k) => { const g = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) * k; return [g, g, g]; };
      const sky = 0.3 + 0.42 * night;
      for (const key of ['top', 'mid', 'hor']) D[key] = grey(D[key], sky);
      D.sun = grey(D.sun, 0.4);
      D.amb = grey(D.amb, 0.3 + 0.35 * night);
      D.win = grey(D.win, 0.26 + 0.3 * night);

      // Ember to full lamp: brighter, wider, and less red.
      const on = this.frozen || this.dark ? 0 : 1;
      const bright = on * (0.2 + 1.25 * w) * (1 + 0.012 * Math.sin(T * 7.3) * Math.sin(T * 3.1));
      const lampC = [1.0 * bright * 1.75, (0.4 + 0.3 * w) * bright * 1.75, (0.13 + 0.25 * w) * bright * 1.75];
      const reach = (150 + 1250 * w) * L.u;
      const ar = D.amb[0];
      const wr = D.win[0];
      const winRow = L.winTop / ch;
      const horizon = L.winBottom / ch;
      const sunC = (L.winLeft + (L.winRight - L.winLeft) * clamp(D.sunX, -0.1, 1.1)) / cw;
      const sunR = horizon - 3 - D.sunY * (horizon - winRow) * 0.86;
      const sunOn = D.sun[0] + D.sun[1] > 0.02;
      const slant = (D.sunX - 0.5) * 2.4;
      const sub = new Float32Array(6);

      for (let r = 0; r < rows; r++) {
        const v = clamp((r - winRow) / (horizon - winRow));
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const cov = cover[i];
          let or = 0, og = 0, ob = 0, oL = 0, texture = 0;
          let pr = 0, pg = 0, pb = 0;

          if (cov < 0.995) {
            // Horizon color arrives just above the rooftops.
            const m = v < 0.36 ? v / 0.36 : Math.min(1, (v - 0.36) / 0.34);
            const A = v < 0.36 ? D.top : D.mid;
            const Z = v < 0.36 ? D.mid : D.hor;
            const hr = A[0] + (Z[0] - A[0]) * m, hg = A[1] + (Z[1] - A[1]) * m, hb = A[2] + (Z[2] - A[2]) * m;
            const dep = view.depth[i];
            const n1 = noise(c * 0.055 + T * 0.02, r * 0.17) * 0.65 + noise(c * 0.14 - T * 0.03, r * 0.4 + 9) * 0.35;
            if (dep === 0) {
              const cloud = smooth(0.46, 0.78, n1) * (0.3 + 0.12 * (1 - night)) * D.clouds;
              or = hr + (D.hor[0] * 1.1 - hr) * cloud; og = hg + (D.hor[1] * 1.1 - hg) * cloud; ob = hb + (D.hor[2] * 1.1 - hb) * cloud;
              if (sunOn) {
                const dx = (c - sunC) * cw, dy = (r - sunR) * ch;
                const d2 = (dx * dx + dy * dy) / (L.u * L.u);
                const g = Math.exp(-d2 / 26000) * 0.55 + (d2 < 900 ? 0.9 : 0);
                or += D.sun[0] * g; og += D.sun[1] * g; ob += D.sun[2] * g;
              }
              texture = (n1 - 0.5) * 0.26 * D.clouds;
            } else {
              // Further buildings sink into the haze.
              const hz = clamp(D.haze * (dep === 1 ? 0.78 : dep === 2 ? 0.42 : 0.14));
              const k = 0.1 + (1 - night) * 0.16 + (view.face[i] ? 0.2 * (1 - night) + 0.05 : 0);
              const br = 0.022 + (D.mid[0] * 0.55 + 0.06) * k, bg = br, bb = br;
              or = br + (D.hor[0] - br) * hz; og = bg + (D.hor[1] - bg) * hz; ob = bb + (D.hor[2] - bb) * hz;
              const lt = view.lit[i];
              if (lt < 1.5) {
                // A few pale windows at rest. Writing wakes the city, nearest the lamp first.
                const flick = lt + Math.sin(T * 0.05 + lt * 80) * 0.02;
                const rest = D.city * 0.16;
                const woken = rest + 0.42 * w * smooth(reach * 1.5, reach * 0.2, dist[i]);
                const near = dep === 1 ? 0.45 : dep === 2 ? 0.7 : 0.9;
                const p = near * (0.6 + 0.4 * view.tone[i]);
                const light = LIGHTS[view.hue[i]];
                if (flick < rest) { const g = 0.2 * p * (1 - w * 0.6); const own = view.hue[i] > 2 ? light : WARM; pr = g + 0.5 * p * w * own[0]; pg = g + 0.5 * p * w * own[1]; pb = g + 0.5 * p * w * own[2]; }
                else if (flick < woken) { const f = smooth(0, 0.06, woken - flick) * p * (0.28 + 0.62 * w); pr = f * light[0]; pg = f * light[1]; pb = f * light[2]; }
                else { const q = 0.7 + 0.18 * night; or *= q; og *= q; ob *= q; }
              }
              texture = view.face[i] ? 0.05 : -0.04;
            }
            const ex = dep === 0 ? 1.1 - 0.16 * (1 - night) : 0.95 - 0.25 * (1 - night);
            let gl = view.glow[i];
            if (view.flows && view.pace[i]) {
              // Glowing gas or water: brighter patches run along it, and writing heats it up.
              gl *= 0.35 + 1.3 * smooth(0.2, 0.8, noise(view.along[i] - T * view.pace[i], view.lane[i]));
              const heat = view.heat[i] * w * smooth(reach * 1.7, reach * 0.3, dist[i]);
              if (heat > 0) { const light = LIGHTS[view.hue[i]]; pr += gl * heat * light[0]; pg += gl * heat * light[1]; pb += gl * heat * light[2]; gl *= 1 - 0.5 * Math.min(1, heat); }
            }
            or = or * ex + pr + gl; og = og * ex + pg + gl; ob = ob * ex + pb + gl;
            const wt = wet[i];
            if (wt > 0) { const g = (0.16 + D.hor[0]) * wt * 0.5; or += g; og += g; ob += g; }
            oL = or * 0.3 + og * 0.59 + ob * 0.11;
          }

          let lr = 0, lg = 0, lb = 0, inL = 0;
          const edge = dist[i] + hash(i * 1.31) * 90 * L.u;
          const front = smooth(reach, reach * 0.35, edge);
          if (cov > 0.005) {
            let win = lw[i];
            if (desk[i]) {
              const s = (c * cw + (r * ch - L.deskBack) * slant * 1.6) / (120 * L.u);
              win *= 1 + (Math.abs((s % 1 + 1) % 1 - 0.5) > 0.42 ? -0.45 : 0.18) * (1 - night);
            }
            const lamp = ll[i] * front;
            // Without the lamp every object is grey. Its light brings the real color back.
            const plain = (rgb[i * 3] * 0.3 + rgb[i * 3 + 1] * 0.59 + rgb[i * 3 + 2] * 0.11) * (ar * ao[i] + wr * win);
            lr = plain + rgb[i * 3] * lampC[0] * lamp;
            lg = plain + rgb[i * 3 + 1] * lampC[1] * lamp;
            lb = plain + rgb[i * 3 + 2] * lampC[2] * lamp;
            inL = lr * 0.3 + lg * 0.59 + lb * 0.11;
          }

          const air = beam[i] * front * (0.8 + 0.4 * noise(c * 0.2 + T * 0.1, r * 0.3 - T * 0.15));
          const glow = on * bulb[i] * (0.6 + 1.6 * w);
          const er = lampC[0] * air * 0.62 + glow * 1.3, eg = lampC[1] * air * 0.62 + glow * (0.55 + 0.42 * w), eb = lampC[2] * air * 0.62 + glow * (0.16 + 0.5 * w);
          let R = lr * cov + or * (1 - cov) + er;
          let G = lg * cov + og * (1 - cov) + eg;
          let B = lb * cov + ob * (1 - cov) + eb;
          const eL = er * 0.3 + eg * 0.59 + eb * 0.11;

          const base = (lum[i * 6] * alpha[i * 6] + lum[i * 6 + 1] * alpha[i * 6 + 1] + lum[i * 6 + 2] * alpha[i * 6 + 2] + lum[i * 6 + 3] * alpha[i * 6 + 3] + lum[i * 6 + 4] * alpha[i * 6 + 4] + lum[i * 6 + 5] * alpha[i * 6 + 5]) / Math.max(0.01, cov * 6);
          let top = 0;
          for (let k = 0; k < 6; k++) {
            const a = alpha[i * 6 + k];
            const s = a * inL * (base > 0.004 ? lum[i * 6 + k] / base : 1) + (1 - a) * oL + eL;
            sub[k] = 1 - Math.exp(-Math.max(0, s) * 1.75);
            if (sub[k] > top) top = sub[k];
          }
          // Exaggerate differences inside the cell so outlines read clearly.
          let key = 0;
          let low = 1;
          let mean = 0;
          for (let k = 0; k < 6; k++) {
            let s = top > 0.001 ? Math.pow(sub[k] / top, 1.9) * top : 0;
            s = clamp(Math.pow(s, 0.92) + texture * (1 - cov) + (hash(i * 6.1 + k) - 0.5) * 0.05);
            mean += s / 6;
            if (s < low) low = s;
            key |= Math.round(s * 7) << (k * 3);
          }
          let g = top - low < 0.2 ? glyphs.flat(mean) : glyphs.pick(key);
          if (cov < 0.4) { if (wet[i] > 0.12) g = wetGlyph[i]; else if (view.mark[i]) g = view.mark[i] - 32; }
          // Uncolored characters stay quiet, so anything lit stands out.
          const hi = Math.max(R, G, B);
          const tint = hi > 0.001 ? clamp(((hi - Math.min(R, G, B)) / hi) * 1.7) : 0;
          this.put(i, R, G, B, g, 0.44, 0.62 + 0.38 * tint);
        }
      }

      this.beacons(T, D);
      this.steam(T, D, lampC);
      this.records(T, lampC, D, reach);
      this.screen.draw(ink, paper);
    }

    put(i, R, G, B, glyph, solid = 0.44, quiet = 1) {
      R = 1 - Math.exp(-R * 1.75); G = 1 - Math.exp(-G * 1.75); B = 1 - Math.exp(-B * 1.75);
      const l = R * 0.3 + G * 0.59 + B * 0.11;
      const lift = Math.min(3.2, Math.pow(l + 0.015, -0.42)) * quiet;
      const j = i * 4;
      const { ink, paper } = this;
      ink[j] = Math.min(255, R * lift * 255); ink[j + 1] = Math.min(255, G * lift * 255); ink[j + 2] = Math.min(255, B * lift * 255); ink[j + 3] = glyph;
      paper[j] = R * solid * 255; paper[j + 1] = G * solid * 255; paper[j + 2] = B * solid * 255;
    }

    beacons(T, D) {
      if (D.city < 0.2) return;
      for (const b of this.view.beacons) {
        const i = b.r * this.cols + b.c;
        if (b.r < 0 || b.c >= this.cols || this.cover[i] > 0.3) continue;
        const p = Math.max(0, Math.sin(T * 1.6 + b.phase));
        const g = 0.05 + p * 0.1;
        this.put(i, g + p * this.warmth * 0.7, g, g, this.glyphs.code('*'));
      }
    }

    steam(T, D, lampC) {
      const s = this.L.steam;
      if (!s || this.frozen) return;
      const u = this.L.u;
      const c0 = Math.round(s.x / this.cw);
      const r0 = Math.floor(s.y / this.ch);
      const tall = Math.round((92 * u) / this.ch);
      const G = ['(', ')', '~', "'"].map(this.glyphs.code);
      for (let k = 0; k < tall; k++) {
        for (const side of [-1, 1]) {
          const sway = Math.sin(k * 0.75 - T * 1.3 + side * 1.2) * (0.6 + k * 0.24);
          const c = Math.round(c0 + side * 1.4 + sway);
          const r = r0 - k;
          const i = r * this.cols + c;
          const a = (1 - k / tall) * noise(k * 0.5 - T * 1.1, side * 7) * 0.62;
          if (r < 0 || a < 0.12) continue;
          const j = i * 4;
          const L = a * (0.3 + 0.5 * this.warmth);
          this.put(i, this.paper[j] / 255 + L * (0.5 + lampC[0] * 0.25), this.paper[j + 1] / 255 + L * (0.5 + lampC[1] * 0.25), this.paper[j + 2] / 255 + L * (0.5 + lampC[2] * 0.25), G[a < 0.2 ? 3 : Math.cos(k * 0.75 - T * 1.3 + side * 1.2) > 0 ? 0 : 1]);
        }
      }
    }

    records(T, lampC, D, reach) {
      const { glyphs, cols, L } = this;
      const edgeG = glyphs.code('|');
      const capG = glyphs.code('=');
      for (const s of this.spines) {
        const on = s.post.id === this.hover;
        s.lift += ((on ? 1 : 0) - s.lift) * (this.frozen ? 1 : 0.4);
        const t = this.still.matches ? 1 : clamp((T - s.born) / 0.9);
        const drop = Math.round((1 - (1 - Math.pow(1 - t, 3))) * (this.shelfR1 - this.shelfR0 + 2));
        const fresh = Math.exp(-Math.max(0, T - s.born) / 2.4);
        const top = s.top - Math.round(s.lift) - drop;
        for (let r = Math.max(this.shelfR0, top); r <= this.shelfR1 - Math.round(s.lift) - drop; r++) {
          for (let k = 0; k < s.w; k++) {
            const c = s.c + k;
            if (c >= cols) break;
            const i = r * cols + c;
            const row = r - top;
            const mid = k === Math.floor(s.w / 2);
            const front = smooth(reach, reach * 0.35, this.dist[i]);
            const near = 0.55 / (1 + (this.dist[i] / (520 * L.u)) ** 2);
            const shade = (k === 0 ? 0.7 : k === s.w - 1 ? 0.48 : 1) * (0.62 + 0.38 * clamp((r - this.shelfR0) / 4));
            const tone = s.color[0] * 0.3 + s.color[1] * 0.59 + s.color[2] * 0.11;
            const boost = 1 + s.lift * 1.2 + fresh * 1.6;
            const lit = [0, 1, 2].map((q) => (tone * (D.amb[q] * 0.9 + D.win[q] * 0.2 + 0.035) + s.color[q] * (lampC[q] * near * front + (s.lift * 0.3 + fresh * 0.5) * [1, 0.72, 0.42][q])) * shade * boost);
            const letter = mid && row > 0 ? s.letters[row - 1] : null;
            if (letter && letter !== ' ') {
              const j = i * 4;
              this.put(i, lit[0], lit[1], lit[2], glyphs.code(letter), 0.62);
              const dark = this.paper[j] * 0.3 + this.paper[j + 1] * 0.59 + this.paper[j + 2] * 0.11 > 82;
              const p = 0.32 + 0.4 * clamp((lit[0] + lit[1] + lit[2]) * 1.2) + s.lift * 0.25 + fresh * 0.2;
              for (let q = 0; q < 3; q++) this.ink[j + q] = dark ? this.paper[j + q] * 0.22 : Math.min(255, 255 * p * (1 - (1 - [1, 0.93, 0.8][q]) * clamp(this.warmth + s.lift + fresh)));
            } else this.put(i, lit[0], lit[1], lit[2], row === 0 ? capG : k === 0 ? edgeG : 0, k === s.w - 1 ? 0.4 : 0.62);
          }
        }
      }
    }
  };
})();
