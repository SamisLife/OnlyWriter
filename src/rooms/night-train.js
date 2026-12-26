// A sleeper car crossing the country. The hills, villages and telephone poles slide past.
OnlyWriter.room({
  id: 'night-train',
  name: 'Night train',
  by: 'SamisLife',

  layout: (W, H) => ({ winTop: H * 0.115 }),

  sound: { train: 1, rain: 0.35 },
  // The cat is asleep, so it only breathes.
  sway: (time) => 0.5 + 0.5 * Math.sin(time * 1.3),

  paint(art, L) {
    const { W, H, u, facing } = art;

    // Wood panelling.
    art.wall('#4a3029');
    for (let x = 0; x < W; x += 74 * u) {
      art.shape(art.rect(x + 3 * u, 0, 68 * u, L.sill), '#6b4536', facing(0, -0.1, 0.85));
      art.line((c) => { c.moveTo(x, 0); c.lineTo(x, L.sill); }, 3 * u, '#2a1814', facing(0.5, 0, 0.5));
    }

    // Two wide windows with rounded corners. The top pane slides open.
    for (const [from, to] of [[0.035, 0.487], [0.513, 0.965]]) {
      const x = W * from;
      const w = W * (to - from);
      const h = L.winBottom - L.winTop;
      const pane = art.box(x, L.winTop, w, h, 26 * u);
      art.cut(pane, () => {
        const y = L.winTop + h * 0.24;
        art.line((c) => { c.moveTo(x, y); c.lineTo(x + w, y); }, 9 * u, '#8f8676', facing(0, -0.7));
        for (const k of [0.3, 0.7]) art.shape(art.box(x + w * k - 20 * u, y + 6 * u, 40 * u, 9 * u, 4 * u), '#c6a566', facing(0, -0.6));
      });
      art.line(pane, 13 * u, '#a88c62', facing(0, -0.4));

      // Curtains, tied back at the sides.
      for (const side of [0, 1]) {
        const edge = x + w * side;
        const inward = side ? -1 : 1;
        for (let fold = 0; fold < 4; fold++) {
          const at = edge + inward * (fold * 17 - 4) * u;
          const pinched = edge + inward * (fold * 7 - 2) * u;
          const tie = L.winTop + h * 0.72;
          const strip = (c) => {
            c.moveTo(at - 9 * u, L.winTop - 14 * u);
            c.lineTo(at + 9 * u, L.winTop - 14 * u);
            c.quadraticCurveTo(at + 9 * u, tie - 60 * u, pinched + 5 * u, tie);
            c.lineTo(at + 7 * u, L.winBottom + 6 * u);
            c.lineTo(at - 8 * u, L.winBottom + 6 * u);
            c.lineTo(pinched - 5 * u, tie);
            c.quadraticCurveTo(at - 9 * u, tie - 60 * u, at - 9 * u, L.winTop - 14 * u);
          };
          art.shape(strip, fold % 2 ? '#7c2f35' : '#9a3d40', art.round(at - 10 * u, at + 10 * u));
        }
        art.line((c) => { c.moveTo(edge - inward * 4 * u, L.winTop + h * 0.72); c.lineTo(edge + inward * 26 * u, L.winTop + h * 0.72); }, 6 * u, '#d0a850', facing(0, -0.4));
      }
    }

    // Luggage rack.
    const rack = H * 0.078;
    const bags = [[0.09, 150, 46, '#d39a68'], [0.21, 104, 36, '#8fb8ae'], [0.36, 170, 52, '#dcc08c'], [0.53, 120, 42, '#c98080'], [0.64, 150, 34, '#a3b1d6'], [0.85, 128, 48, '#d9a873']];
    for (const [across, w, h, color] of bags) {
      const x = W * across;
      art.shape(art.box(x, rack - h * u, w * u, h * u, 6 * u), color, facing(0, -0.3, 0.8));
      for (const k of [0.22, 0.78]) art.shape(art.rect(x + (w * k - 4) * u, rack - h * u, 8 * u, h * u), 'rgba(24,14,12,.6)', facing(0, -0.2, 0.7));
      art.line((c) => { c.moveTo(x + 4 * u, rack - h * u); c.lineTo(x + (w - 4) * u, rack - h * u); }, 3 * u, 'rgba(255,230,200,.35)', facing(0, -0.9));
    }
    for (const y of [rack + 3 * u, rack + 12 * u]) art.line((c) => { c.moveTo(0, y); c.lineTo(W, y); }, 4 * u, '#c09a58', facing(0, -0.5));

    art.desk({ sill: '#9c7a54', back: '#3a231d', top: '#7d4a34', front: '#94603f' });
    art.shelf({ back: '#5c3a2c', gap: '#24140f', edge: '#5f3c2c' });

    art.cat(L.on(0.27, 0.7), { pose: 'sleep', fur: '#c98d52', rim: '#f0cfa0', rim2: '#f6dcb4' });
    const top = art.books(L.on(0.745, 0.62), [[74, 18, '#394f6b', 2], [66, 14, '#b9874a', -4]]);
    art.mug({ x: top.x - 4 * u, y: top.y }, { color: '#c4ccd0', handle: '#aab4ba' });

    // A ticket, waiting to be checked.
    const t = L.on(0.128, 0.72);
    art.shape((c) => { c.moveTo(t.x - 44 * u, t.y); c.lineTo(t.x - 30 * u, t.y - 24 * u); c.lineTo(t.x + 50 * u, t.y - 20 * u); c.lineTo(t.x + 40 * u, t.y + 5 * u); c.closePath(); }, '#d9cba6', facing(0, -0.85));
    art.line((c) => { c.moveTo(t.x + 20 * u, t.y - 20 * u); c.lineTo(t.x + 11 * u, t.y + 3 * u); }, 3 * u, '#7a5a3c', facing(0, -0.8));

    art.lamp({ shade: '#3f7a4c', rim: '#a9d49a', foot: ['#7a5a2c', '#a07c3c'] });
  },

  view(view) {
    const { rand, base, tall } = view;

    // Mountains, with snow on the peaks.
    const range = view.layer({ speed: 0.3 });
    const peaks = [];
    for (let c = 0; c < range.cols; c += 16 + rand() * 26) peaks.push([c, tall * (0.3 + rand() * 0.3), 0.55 + rand() * 0.5]);
    for (let c = 0; c < range.cols; c++) {
      let h = tall * 0.18;
      let sunny = 0;
      for (const [at, high, steep] of peaks) {
        const d = ((c - at + range.cols * 1.5) % range.cols) - range.cols / 2; // measured around the join
        if (high - Math.abs(d) * steep > h) { h = high - Math.abs(d) * steep; sunny = d < 0 ? 1 : 0; }
      }
      const snow = tall * 0.36 + Math.sin(c * 1.9) * 1.4;
      for (let k = 0; k < h; k++) range.put(c, base - k, { depth: 1, edge: sunny, glow: k > snow ? 0.035 + sunny * 0.05 : 0 });
    }

    // Villages between the hills, with someone still awake in most houses.
    const valley = view.layer({ speed: 1.4 });
    const ground = valley.hills({ depth: 2, low: 0.08, high: 0.24, waves: 3 });
    for (let c = 4; c < valley.cols - 14; c += 6 + Math.floor(rand() * 11)) {
      const w = 5 + Math.floor(rand() * 5);
      const h = 2 + Math.floor(rand() * 2);
      const top = Math.round(base - ground(c + w / 2)) - h;
      valley.block(c, top, w, h + 3, { depth: 2, edge: 0 });
      for (let k = 0; k < 2; k++) valley.block(c + k, top - 1 - k, w - k * 2, 1, { depth: 2, edge: 1 });
      for (let k = 1; k < w - 1; k += 2) valley.put(c + k, top + 1, { depth: 2, light: rand() * 0.4 });
    }

    // Pine trees and telephone poles, close to the track.
    const near = view.layer({ speed: 6 });
    const bank = near.hills({ depth: 3, low: 0.02, high: 0.09, waves: 5 });
    for (let c = 3; c < near.cols - 6; c += 3 + Math.floor(rand() * 13)) {
      const h = Math.round(tall * (0.05 + rand() * 0.13));
      const foot = Math.round(base - bank(c));
      for (let k = 0; k < h; k++) { const half = Math.floor((k / h) * 3 + (k % 2) * 0.6); near.block(c - half, foot - h + k, half * 2 + 1, 1, { edge: 0 }); }
    }
    const gap = near.cols / Math.max(2, Math.round(near.cols / 74));
    const height = Math.round(tall * 0.46);
    for (let p = 0; p * gap < near.cols - 1; p++) {
      const c = Math.round(p * gap);
      near.block(c, base - height, 1, height, { edge: 0 });
      near.block(c - 3, base - height + 1, 7, 1, { edge: 1 });
      if (p % 2) near.block(c + 1, base - height + 4, 3, 1, { light: 0.16, color: 'cream', char: '=' }); // a lamp on every other one
      for (let k = 1; k < gap; k++) { const sag = Math.sin((k / gap) * Math.PI) * tall * 0.06; near.put(c + k, base - height + 1 + sag, { depth: 0, glow: 0.02, char: '-' }); }
    }
  },
});
