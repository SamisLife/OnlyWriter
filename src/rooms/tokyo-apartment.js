// A small apartment above a side street. The signs outside are dark until you write.
OnlyWriter.room({
  id: 'tokyo-apartment',
  name: 'Tokyo apartment',
  by: 'SamisLife',
  seed: 47,

  // The lucky cat waves, then rests its arm for a moment.
  sway: (time) => { const t = time % 9; return t < 5 ? 0.5 - 0.5 * Math.cos((t / 5) * Math.PI * 6) : 0; },

  paint(art, L) {
    const { W, H, u, facing } = art;
    art.wall('#6a6460');

    // Sliding glass doors, with a handrail outside.
    const x0 = W * 0.03;
    const x1 = W * 0.97;
    const glass = art.rect(x0, L.winTop, x1 - x0, L.winBottom - L.winTop);
    art.cut(glass, () => {
      const rail = L.winTop + (L.winBottom - L.winTop) * 0.86;
      art.line((c) => { c.moveTo(x0, rail); c.lineTo(x1, rail); }, 8 * u, '#7b8086', facing(0, -0.7));
      for (let x = x0; x < x1; x += 46 * u) art.line((c) => { c.moveTo(x, rail); c.lineTo(x, L.winBottom); }, 4 * u, '#5c6167', facing(0.3, 0));
      for (const k of [0.25, 0.5, 0.75]) {
        const x = x0 + (x1 - x0) * k;
        art.shape(art.rect(x - 9 * u, L.winTop, 18 * u, L.winBottom - L.winTop), '#4d5157', art.round(x - 9 * u, x + 9 * u));
      }
    });
    art.line(glass, 13 * u, '#83888d', facing(0, -0.3));

    // Bamboo blinds, rolled most of the way up.
    const blind = H * 0.13;
    for (let y = 0; y < blind; y += 9 * u) art.shape(art.rect(0, y, W + 40, 6 * u), '#a98a58', facing(0, -0.35, 0.8));
    art.line((c) => { c.moveTo(0, blind + 4 * u); c.lineTo(W, blind + 4 * u); }, 17 * u, '#b89a66', facing(0, -0.2));
    for (const k of [0.16, 0.4, 0.62, 0.86]) art.line((c) => { c.moveTo(W * k, 0); c.lineTo(W * k, blind + 34 * u); }, 3 * u, '#d9c99e', facing(0, 0));

    art.desk({ sill: '#8c8680', back: '#4e4843', top: '#b08a5c', front: '#a37c50', grain: ['rgba(98,66,38,.4)', 'rgba(232,200,150,.35)'] });
    art.shelf({ back: '#7a5c40', gap: '#33241a', edge: '#80603f' });

    // Bonsai.
    {
      const { x, y } = L.on(0.09, 0.5);
      art.shadow(x, y, 56);
      const p = (dx, dy) => [x + dx * u, y + dy * u];
      art.line((c) => { c.moveTo(...p(4, -24)); c.bezierCurveTo(...p(-34, -52), ...p(38, -70), ...p(-4, -112)); }, 13 * u, '#6b4a34', facing(-0.4, -0.2));
      art.line((c) => { c.moveTo(...p(6, -66)); c.quadraticCurveTo(...p(40, -78), ...p(52, -92)); }, 7 * u, '#6b4a34', facing(0, -0.4));
      art.line((c) => { c.moveTo(...p(-8, -52)); c.quadraticCurveTo(...p(-38, -58), ...p(-50, -74)); }, 7 * u, '#6b4a34', facing(0, -0.4));
      for (const [dx, dy, rx, ry, color] of [[-52, -84, 38, 17, '#3d6b43'], [54, -102, 40, 18, '#4b7d4c'], [-4, -128, 48, 24, '#5a8f55'], [-10, -140, 28, 14, '#6fa562']]) {
        art.shape(art.oval(...p(dx, dy), rx * u, ry * u), color, art.round(x + (dx - rx) * u, x + (dx + rx) * u, -0.5));
      }
      art.shape((c) => { c.moveTo(...p(-48, -24)); c.lineTo(...p(48, -24)); c.lineTo(...p(38, 0)); c.lineTo(...p(-38, 0)); }, '#3f5f78', art.round(x - 48 * u, x + 48 * u));
    }

    // Lucky cat, waving.
    {
      const { x, y } = L.on(0.28, 0.66);
      const s = u * 1.05;
      const p = (dx, dy) => [x + dx * s, y + dy * s];
      const white = '#ded6c8';
      art.shadow(x, y, 56);
      art.moves(x + 18 * s, y - 176 * s, x + 86 * s, y - 40 * s);
      art.shape((c) => {
        c.moveTo(...p(-42, 0));
        c.bezierCurveTo(...p(-58, -40), ...p(-40, -74), ...p(-24, -82));
        c.lineTo(...p(24, -82));
        c.bezierCurveTo(...p(40, -74), ...p(58, -40), ...p(42, 0));
      }, white, art.round(x - 50 * s, x + 50 * s));
      const a = -0.25 + art.sway * 0.6; // how far the arm tips
      const paw = p(50 + Math.sin(a) * 74, -66 - Math.cos(a) * 74);
      art.line((c) => { c.moveTo(...p(36, -54)); c.quadraticCurveTo(...p(54, -66), ...paw); }, 21 * s, white, facing(0.3, -0.3));
      art.shape(art.oval(...paw, 14 * s), '#efe8da', facing(0, -0.5));
      art.shape((c) => {
        c.moveTo(...p(-22, -78));
        c.bezierCurveTo(...p(-46, -88), ...p(-44, -112), ...p(-38, -122));
        c.lineTo(...p(-36, -152)); c.lineTo(...p(-14, -136));
        c.lineTo(...p(14, -136)); c.lineTo(...p(36, -152)); c.lineTo(...p(38, -122));
        c.bezierCurveTo(...p(44, -112), ...p(46, -88), ...p(22, -78));
      }, white, art.round(x - 44 * s, x + 44 * s, -0.2));
      for (const side of [-1, 1]) {
        art.shape((c) => { c.moveTo(...p(side * 31, -143)); c.lineTo(...p(side * 21, -133)); c.lineTo(...p(side * 33, -126)); }, '#c8493f', facing(0, 0));
        art.line((c) => { c.moveTo(...p(side * 22, -108)); c.quadraticCurveTo(...p(side * 15, -116), ...p(side * 9, -108)); }, 5 * s, '#2a2220', facing(0, 0));
      }
      art.line((c) => { c.moveTo(...p(-26, -80)); c.quadraticCurveTo(...p(0, -68), ...p(26, -80)); }, 9 * s, '#c23b34', facing(0, -0.3));
      art.shape(art.oval(...p(0, -40), 17 * s, 23 * s), '#d9a63c', facing(0, -0.3));
    }

    // Manga, and a cup of noodles on top.
    const top = art.books(L.on(0.75, 0.62), [[62, 15, '#d8d2c4', 2], [62, 15, '#b3423c', -2], [60, 15, '#d8d2c4', 3], [62, 15, '#3b5d86', -1]]);
    const n = { x: top.x - 4 * u, y: top.y };
    art.line((c) => { c.moveTo(n.x + 2 * u, n.y - 50 * u); c.lineTo(n.x + 46 * u, n.y - 78 * u); }, 4 * u, '#c98f56', facing(-0.2, -0.5));
    art.shape((c) => { c.moveTo(n.x - 31 * u, n.y - 50 * u); c.lineTo(n.x + 31 * u, n.y - 50 * u); c.lineTo(n.x + 22 * u, n.y); c.lineTo(n.x - 22 * u, n.y); }, '#e8e0d0', art.round(n.x - 31 * u, n.x + 31 * u));
    art.shape((c) => { c.moveTo(n.x - 29 * u, n.y - 36 * u); c.lineTo(n.x + 29 * u, n.y - 36 * u); c.lineTo(n.x + 26 * u, n.y - 17 * u); c.lineTo(n.x - 26 * u, n.y - 17 * u); }, '#c4362f', art.round(n.x - 29 * u, n.x + 29 * u));
    art.steam(n.x - 6 * u, n.y - 54 * u);

    art.lamp({ shade: '#c8503c', rim: '#f0b49a', arm: '#c9c4ba', joint: '#e6e0d4', foot: ['#8c3a2e', '#b04a3a'] });
  },

  view(view) {
    const { cols, rand, base, tall } = view;
    view.layer().buildings({ depth: 1, min: 0.2, max: 0.42, width: [6, 13], gap: 0.05 });

    // The tower, far away.
    const tower = view.layer();
    const at = Math.round(cols * 0.775);
    const height = Math.round(tall * 0.8);
    for (let k = 0; k < height; k++) {
      const f = k / height;
      const half = f < 0.2 ? 0 : Math.round(Math.pow((f - 0.2) / 0.8, 2) * 9 + 0.6);
      const r = base - height + k;
      const deck = Math.abs(f - 0.42) < 0.03 || Math.abs(f - 0.64) < 0.035;
      for (let c = -half - (deck ? 1 : 0); c <= half + (deck ? 1 : 0); c++) {
        const strut = deck || Math.abs(c) === half || (k + c) % 4 === 0;
        if (strut) tower.put(at + c, r, { depth: 1, light: k % 2 && !deck ? 2 : 0.1 + f * 0.2, color: deck ? 'cream' : 'red' });
      }
    }
    tower.beacon(at, base - height - 1);

    view.layer().buildings({ depth: 2, min: 0.14, max: 0.38, width: [9, 18], gap: 0.05 });

    // The street below, crowded with signs.
    const street = view.layer();
    street.buildings({ depth: 3, min: 0.1, max: 0.27, width: [12, 22], gap: 0.05 });
    const words = [['RAMEN', 'red'], ['SAKE', 'amber'], ['KARAOKE', 'pink'], ['HOTEL', 'blue'], ['BOOKS', 'green'], ['CURRY', 'amber'], ['ARCADE', 'pink'], ['SUSHI', 'blue'], ['COFFEE', 'cream'], ['GYOZA', 'red'], ['VINYL', 'green']];
    let c = 4;
    for (let i = 0; c < cols - 3; i++) {
      const [word, color] = words[i % words.length];
      const low = Math.round(tall * (0.05 + rand() * 0.2));
      street.sign(c, base - low - word.length, word, { color, light: 0.08 + rand() * 0.26 });
      c += 9 + Math.floor(rand() * 15);
    }

    // A utility pole and its wires.
    const wires = view.layer();
    const pole = Math.round(cols * 0.245);
    const top = Math.round(base - tall * 0.62);
    for (const [drop, sag] of [[2, 0.07], [4, 0.1], [9, 0.05]]) {
      for (let x = 0; x < cols; x++) {
        const span = cols * 0.75;
        const f = (((x - pole) / span) % 1 + 1) % 1;
        wires.put(x, top + drop + Math.sin(f * Math.PI) * tall * sag, { depth: 0, glow: 0.015, char: '-' });
      }
    }
    wires.block(pole, top, 2, base - top + 1, { edge: 0 });
    for (const r of [2, 4]) wires.block(pole - 5, top + r, 12, 1, { edge: 1 });
    wires.block(pole + 2, top + 7, 4, 5, { edge: 1 });
  },
});
