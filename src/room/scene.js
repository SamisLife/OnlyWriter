// What a room is: where things sit, and what's outside the window.
// Rooms themselves are in src/rooms, one file each. CONTRIBUTING.md explains how to add one.
(() => {
  const OW = (window.OnlyWriter = window.OnlyWriter || {});

  OW.rng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

  // Every room file calls this once. The first one is the default.
  OW.rooms = new Map();
  OW.room = (def) => { OW.rooms.set(def.id, def); };
  OW.NO_ROOM = 'none'; // what's saved when someone wants a plain black page instead
  OW.findRoom = (id) => OW.rooms.get(id) || OW.rooms.values().next().value;

  // Positions in pixels for a window of this size. A room can override any of them.
  OW.layout = function layout(W, H, def = {}) {
    const u = Math.min(1.7, Math.max(0.62, Math.min(W / 1440, H / 900)));
    const L = {
      W, H, u,
      winLeft: W * 0.02, winRight: W * 0.98, winTop: H * 0.035, winBottom: H * 0.655,
      sill: H * 0.68, deskBack: H * 0.708, deskFront: H * 0.782,
      shelfTop: H * 0.806, shelfBottom: H * 0.972,
      ...(def.layout ? def.layout(W, H, u) : null),
    };
    // A place on the desk: across is 0 to 1 over the window, depth is 0 (back) to 1 (front).
    L.on = (across, depth = 0.6) => ({ x: W * across, y: L.deskBack + (L.deskFront - L.deskBack) * depth });
    L.lamp = { ...L.on(0.895, 0.42), angle: 0.56, ...L.lamp };
    const { x, y } = L.lamp;
    L.lamp.elbow = { x: x + 58 * u, y: y - 176 * u };
    L.lamp.head = { x: x - 84 * u, y: y - 318 * u };
    return L;
  };

  const COLORS = { amber: 0, cream: 1, pink: 3, blue: 4, green: 5, red: 6 };

  const FLOW = ['along', 'lane', 'pace', 'heat'];

  // One sheet of scenery, on the character grid. Sheets are stacked in the order they're
  // made. One with a speed slides past and repeats, so it should join up at its edges.
  class Layer {
    constructor(view, { speed = 0, wide = speed ? view.cols * 2 : view.cols, curve = null } = {}) {
      Object.assign(this, { view, speed, cols: Math.round(wide), rows: view.rows, curve: null, beacons: [] });
      if (curve) this.curve = Int16Array.from({ length: view.cols }, (_, c) => Math.round(curve(c)));
      const n = this.cols * this.rows;
      this.on = new Uint8Array(n);
      this.depth = new Uint8Array(n);
      this.face = new Float32Array(n);
      this.lit = new Float32Array(n).fill(2);
      this.hue = new Uint8Array(n);
      this.glow = new Float32Array(n);
      this.mark = new Uint8Array(n);
    }
    at(c, r) {
      if (this.speed) c = ((c % this.cols) + this.cols) % this.cols;
      return c < 0 || c >= this.cols || r < 0 || r >= this.rows ? -1 : r * this.cols + c;
    }

    // Fills one character.
    //   depth  1 far, 2 middle, 3 near, or 0 to leave the sky behind it
    //   edge   1 for a side that catches the daylight
    //   light  0 to 0.5 for a light that writing switches on. Lower ones wake first.
    //   color  amber, cream, pink, blue, green or red. Only shows once it's lit.
    //   glow   brightness that's always there, for stars and the like. 0.05 is faint.
    //   char   draw this exact character
    //   flow   { along, lane, speed, heat } makes the glow move, for gas or water. Bright patches
    //          travel along it, and neighbors with the same lane move together. Something that
    //          goes round and comes back should be 64 long. heat is how much writing warms it.
    put(c, r, { depth = 3, edge = 0, light = 2, color = 'amber', glow = 0, char = '', flow = null } = {}) {
      const i = this.at(Math.round(c), Math.round(r));
      if (i < 0) return;
      this.on[i] = 1;
      this.depth[i] = depth;
      this.face[i] = edge;
      this.lit[i] = light;
      this.hue[i] = COLORS[color] || 0;
      this.glow[i] = glow;
      this.mark[i] = char ? char.charCodeAt(0) : 0;
      if (flow && !this.flows) { this.flows = true; for (const k of FLOW) this[k] = new Float32Array(this.on.length); }
      if (this.flows) { this.along[i] = flow ? flow.along : 0; this.lane[i] = flow ? flow.lane : 0; this.pace[i] = flow ? flow.speed : 0; this.heat[i] = flow ? flow.heat || 0 : 0; }
    }
    block(c, r, w, h, what) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) this.put(c + x, r + y, what); }
    // A red light that blinks slowly.
    beacon(c, r) { this.beacons.push({ c: Math.round(c), r: Math.round(r), phase: this.view.rand() * 3 }); }

    // A row of buildings. min and max are heights, as a share of the window.
    buildings({ depth: d = 3, min = 0.06, max = 0.25, width: w = [13, 25], gap = 0.2 } = {}) {
      const { rand, base, tall } = this.view;
      let x = this.speed ? 0 : -Math.floor(rand() * 8);
      while (x < this.cols) {
        const bw = Math.round(w[0] + rand() * (w[1] - w[0]));
        const bh = Math.round(tall * (min + Math.pow(rand(), 1.6) * (max - min)));
        const topRow = base - bh;
        const setback = d < 3 && bw > 7 && rand() > 0.4 ? Math.round(bw * 0.22) : 0;
        const setRows = Math.round(bh * (0.18 + rand() * 0.2));
        const style = rand();
        for (let r = topRow; r <= base; r++) {
          const inset = r - topRow < setRows ? setback : 0;
          for (let c = x + inset; c < x + bw - inset; c++) {
            const lc = c - x - inset;
            const lr = r - topRow;
            const what = { depth: d, edge: lc < Math.max(1, bw * 0.22) ? 1 : 0 };
            const isWin = lr > 0 && lc > 0 && c < x + bw - inset - 1 && (style > 0.45 ? lc % 2 === 1 && lr % 2 === 1 : lc % 3 !== 0 && lr % 2 === 1);
            if (isWin && this.at(c, r) >= 0) {
              what.light = rand();
              what.color = rand() < 0.68 ? 'amber' : rand() < 0.6 ? 'cream' : 'amber';
            }
            this.put(c, r, what);
          }
        }
        if (d < 3 && rand() > 0.5) { // antenna
          const ax = x + Math.floor(bw / 2);
          const ah = 2 + Math.floor(rand() * 5);
          for (let r = topRow - ah; r < topRow; r++) this.put(ax, r, { depth: d });
          if (bh > tall * 0.36) this.beacon(ax, topRow - ah - 1);
        }
        if (d === 3 && rand() > 0.5) { // rooftop water tank
          const tx = x + 2 + Math.floor(rand() * Math.max(1, bw - 8));
          for (let c = 0; c < 5; c++) for (let r = 2; r < 5; r++) this.put(tx + c, topRow - r, { edge: c < 2 ? 1 : 0 });
          this.put(tx + 2, topRow - 5);
          this.put(tx, topRow - 1);
          this.put(tx + 4, topRow - 1);
        }
        x += bw + (rand() < gap ? 1 + Math.floor(rand() * 3) : 0);
      }
    }

    // Rolling hills that join up at the edges. low and high are heights, as a share of the
    // window. Returns the height in rows at any column, for standing things on.
    hills({ depth = 1, low = 0.1, high = 0.3, waves = 3 } = {}) {
      const { rand, base, tall } = this.view;
      const parts = [1, 2.3, 5.1].map((k, i) => ({ k: Math.max(1, Math.round(waves * k)), a: [0.6, 0.28, 0.12][i], p: rand() * 6.28 }));
      const height = (c) => tall * (low + (high - low) * (0.5 + 0.5 * parts.reduce((s, { k, a, p }) => s + a * Math.sin((c / this.cols) * 6.2832 * k + p), 0)));
      for (let c = 0; c < this.cols; c++) {
        const edge = height(c + 1) > height(c) ? 1 : 0;
        for (let r = Math.round(base - height(c)); r <= base; r++) this.put(c, r, { depth, edge });
      }
      return height;
    }

    // A sign with its letters going down, or across. It lights up as you write.
    sign(c, r, text, { color = 'pink', light = 0.12, depth = 3, across = false } = {}) {
      const long = text.length;
      this.block(c - 1, r - 1, across ? long + 2 : 3, across ? 3 : long + 2, { depth });
      [...text].forEach((char, i) => this.put(across ? c + i : c, across ? r : r + i, char === ' ' ? { depth } : { depth, light, color, char }));
    }

    stars(share = 0.01) {
      const { rand, base } = this.view;
      for (let r = 0; r < base; r++) for (let c = 0; c < this.cols; c++) {
        if (rand() > share) continue;
        const b = rand();
        this.put(c, r, { depth: 0, glow: 0.04 + b * b * 0.3, char: b > 0.9 ? '*' : b > 0.6 ? '+' : '.' });
      }
    }
  }

  // Everything outside, flattened into one picture for the renderer each time it moves.
  OW.View = class View {
    constructor(def, cols, rows, L, cellW, cellH) {
      Object.assign(this, { cols, rows, L });
      this.rand = OW.rng(def.seed || 1931);
      this.base = Math.ceil(L.sill / cellH);                 // the last row you can see out of
      this.tall = (L.winBottom - L.winTop) / cellH;          // height of the window in rows
      this.col = (x) => Math.round(x / cellW);               // pixels to columns
      this.row = (y) => Math.round(y / cellH);               // pixels to rows
      this.layers = [];
      const n = cols * rows;
      this.depth = new Uint8Array(n);
      this.lit = new Float32Array(n).fill(2);
      this.hue = new Uint8Array(n);
      this.face = new Float32Array(n);
      this.glow = new Float32Array(n);
      this.mark = new Uint8Array(n);
      this.tone = Float32Array.from({ length: n }, (_, i) => hash(i));
      this.beacons = [];
      if (def.view) def.view(this, L);
      this.moves = this.layers.some((l) => l.speed);
      this.flows = this.layers.some((l) => l.flows);
      if (this.flows) for (const k of FLOW) this[k] = new Float32Array(n);
      this.flatten(0);
    }
    layer(options) { const l = new Layer(this, options); this.layers.push(l); return l; }

    flatten(time) {
      const { cols, rows } = this;
      const shifts = this.layers.map((l) => Math.floor(time * l.speed));
      if (this.shifts && shifts.every((s, i) => s === this.shifts[i])) return;
      this.shifts = shifts;
      this.depth.fill(0); this.lit.fill(2); this.face.fill(0); this.glow.fill(0); this.mark.fill(0);
      if (this.flows) this.pace.fill(0);
      this.beacons.length = 0;
      this.layers.forEach((l, n) => {
        const from = (((shifts[n]) % l.cols) + l.cols) % l.cols;
        for (let c = 0; c < cols; c++) {
          const lc = l.speed ? (c + from) % l.cols : c;
          if (lc >= l.cols) break;
          const dip = l.curve ? l.curve[c] : 0;
          for (let r = Math.max(0, dip); r < rows && r - dip < rows; r++) {
            const j = (r - dip) * l.cols + lc;
            if (!l.on[j]) continue;
            const i = r * cols + c;
            this.depth[i] = l.depth[j]; this.face[i] = l.face[j]; this.lit[i] = l.lit[j];
            this.hue[i] = l.hue[j]; this.glow[i] = l.glow[j]; this.mark[i] = l.mark[j];
            if (this.flows) for (const k of FLOW) this[k][i] = l.flows ? l[k][j] : 0;
            if (l.speed) this.tone[i] = hash(j); // so lights don't flicker as they pass
          }
        }
        for (const b of l.beacons) this.beacons.push({ ...b, c: l.speed ? (((b.c - from) % l.cols) + l.cols) % l.cols : b.c });
      });
    }
  };
})();
