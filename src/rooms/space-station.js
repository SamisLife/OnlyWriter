// Orbit, night side. Cities glow on the ground below, and nothing on the desk stays put.
OnlyWriter.room({
  id: 'space-station',
  name: 'Space station',
  by: 'SamisLife',
  seed: 1969,
  hour: 23, // it's always this dark up here

  sound: { hum: 0.8 },
  // The cat drifts slowly up and down.
  sway: (time) => 0.5 + 0.5 * Math.sin(time * 0.7),

  // No weather and no clouds, just black.
  sky(sky) {
    sky.top = sky.mid = [0.004, 0.004, 0.004];
    sky.hor = [0.03, 0.03, 0.03];
    sky.rain = sky.haze = sky.clouds = 0;
    sky.city = 0.5;
  },

  paint(art, L) {
    const { W, H, u, facing } = art;

    // Padded wall panels.
    art.wall('#4b4f57');
    const size = 96 * u;
    for (let y = -20 * u; y < L.sill; y += size) for (let x = -10 * u; x < W; x += size * 1.5) {
      art.shape(art.box(x + 4 * u, y + 4 * u, size * 1.5 - 8 * u, size - 8 * u, 12 * u), '#767b84', facing(0, -0.15, 0.85));
      for (const [dx, dy] of [[14, 14], [130, 14], [14, 82], [130, 82]]) art.shape(art.oval(x + dx * u, y + dy * u, 3.5 * u), '#33363c', facing(0, 0, 0.5));
    }

    // One big window and two slanted ones beside it.
    const top = L.winTop;
    const bottom = L.winBottom;
    const cut = (bottom - top) * 0.17;
    const panes = [
      [[0.02, top + cut], [0.19, top], [0.19, bottom], [0.02, bottom - cut]],
      [[0.225, top], [0.775, top], [0.775, bottom], [0.225, bottom]],
      [[0.81, top], [0.98, top + cut], [0.98, bottom - cut], [0.81, bottom]],
    ];
    for (const points of panes) {
      const pane = (c) => { points.forEach(([k, y], i) => (i ? c.lineTo(W * k, y) : c.moveTo(W * k, y))); c.closePath(); };
      art.cut(pane);
      art.line(pane, 24 * u, '#9ea3ab', facing(0, -0.3));
      art.line(pane, 6 * u, '#4a4e55', facing(0, 0.3, 0.5));
      for (const [k, y] of points) art.shape(art.oval(W * k, y, 7 * u), '#d0d4da', facing(-0.2, -0.5));
    }

    art.desk({ sill: '#8d929a', back: '#33363c', top: '#7b8089', front: '#8f949c', grain: null });
    art.shelf({ back: '#50545c', gap: '#24262b', lip: '#141518', edge: '#5b5f67' });
    for (let x = 0; x < W; x += 180 * u) art.line((c) => { c.moveTo(x, L.deskBack); c.lineTo(x - 26 * u, L.deskFront); }, 3 * u, '#4a4e56', facing(0, -0.6, 0.6));

    // Switches along the back of the desk.
    const strip = (L.sill + L.deskBack) / 2;
    for (let x = 18 * u, i = 0; x < W; x += 26 * u, i++) {
      if (i % 9 > 5) continue;
      art.shape(art.rect(x, strip - 5 * u, 15 * u, 10 * u), ['#b34a3c', '#c9a13a', '#4f8f6a', '#9da2aa'][(i * 7) % 4], facing(0, -0.4));
    }

    // A tomato plant in a sealed jar.
    {
      const { x, y } = L.on(0.088, 0.5);
      art.shadow(x, y, 44);
      art.line((c) => { c.moveTo(x, y - 20 * u); c.quadraticCurveTo(x - 14 * u, y - 60 * u, x + 4 * u, y - 104 * u); }, 5 * u, '#4d7a45', facing(-0.3, -0.2));
      for (const [dx, dy, r] of [[-20, -56, 15], [18, -74, 17], [-12, -96, 16], [12, -112, 13]]) art.shape(art.oval(x + dx * u, y + dy * u, r * u, r * 0.6 * u), '#5d9455', facing(0, -0.6));
      for (const [dx, dy] of [[-16, -76], [15, -52], [6, -92]]) art.shape(art.oval(x + dx * u, y + dy * u, 8 * u), '#c8402f', facing(-0.2, -0.4));
      art.shape(art.rect(x - 32 * u, y - 24 * u, 64 * u, 24 * u), '#5a3d2c', art.round(x - 32 * u, x + 32 * u));
      art.line(art.box(x - 36 * u, y - 134 * u, 72 * u, 134 * u, 26 * u), 4 * u, '#aebcc2', facing(0, -0.4));
      art.shape(art.rect(x - 38 * u, y - 7 * u, 76 * u, 8 * u), '#a3a8b0', facing(0, -0.4));
    }

    // The cat, asleep in mid-air with its helmet on.
    {
      const lift = art.sway * 34;
      const x = W * 0.29;
      const y = L.winBottom + 34 * u;
      const p = (dx, dy) => [x + dx * u, y + (dy - lift) * u];
      const suit = '#d5d3cc';
      art.moves(x - 118 * u, y - 176 * u, x + 128 * u, y + 2 * u);
      art.line((c) => { c.moveTo(...p(66, -62)); c.bezierCurveTo(...p(104, -48), ...p(96, -92), ...p(116, -104)); }, 12 * u, '#a8a29c', facing(0, -0.6));
      for (const [dx, dy] of [[-18, -22], [14, -16], [48, -22]]) {
        art.line((c) => { c.moveTo(...p(dx, -48)); c.lineTo(...p(dx + 5, dy)); }, 18 * u, suit, facing(-0.3, 0));
        art.shape(art.oval(...p(dx + 6, dy + 4), 10 * u, 8 * u), '#8a8f98', facing(0, 0));
      }
      art.shape(art.oval(...p(18, -66), 62 * u, 34 * u), suit, art.round(x - 44 * u, x + 80 * u, -0.4));
      art.shape(art.box(x + 2 * u, y - (118 + lift) * u, 50 * u, 28 * u, 7 * u), '#a4a9b1', facing(0, -0.5));
      art.shape(art.rect(x + 10 * u, y - (108 + lift) * u, 12 * u, 8 * u), '#c8402f', facing(0, -0.4));
      art.shape((c) => {
        c.moveTo(...p(-84, -62));
        c.lineTo(...p(-88, -106)); c.lineTo(...p(-68, -92));
        c.lineTo(...p(-48, -92)); c.lineTo(...p(-30, -106)); c.lineTo(...p(-32, -62));
        c.quadraticCurveTo(...p(-58, -46), ...p(-84, -62));
      }, '#a8a29c', art.round(x - 88 * u, x - 30 * u, -0.2));
      for (const dx of [-72, -46]) art.line((c) => { c.moveTo(...p(dx - 5, -74)); c.quadraticCurveTo(...p(dx, -69), ...p(dx + 5, -74)); }, 3.5 * u, '#3a3436', facing(0, 0));
      art.line(art.oval(...p(-58, -78), 45 * u), 5 * u, '#c6d6dc', facing(0, -0.6));
      art.line((c) => c.ellipse(...p(-58, -78), 34 * u, 34 * u, 0, 3.5, 4.3), 4 * u, '#f2f6f7', facing(0, -0.8));
    }

    // A pen and a ball of coffee, both on their way somewhere.
    {
      const { x, y } = L.on(0.742, 0.4);
      art.line((c) => { c.moveTo(x - 58 * u, y - 60 * u); c.lineTo(x - 4 * u, y - 92 * u); }, 8 * u, '#d9a441', facing(-0.3, -0.6));
      art.line((c) => { c.moveTo(x - 4 * u, y - 92 * u); c.lineTo(x + 6 * u, y - 98 * u); }, 4 * u, '#e8e4da', facing(-0.3, -0.6));
      const ball = [x + 40 * u, y - 42 * u];
      art.shape(art.oval(...ball, 24 * u, 21 * u), '#6b3d22', art.round(ball[0] - 24 * u, ball[0] + 24 * u, -0.4));
      art.shape(art.oval(ball[0] - 8 * u, ball[1] - 9 * u, 6 * u, 4 * u), '#e6c9a4', facing(-0.3, -0.7));
      art.shape(art.oval(ball[0] + 31 * u, ball[1] - 29 * u, 6 * u), '#6b3d22', facing(-0.3, -0.4));
    }

    art.lamp({ shade: '#c9782f', rim: '#f4c58c', arm: '#aeb3bb', joint: '#d7dbe0', foot: ['#5a5e66', '#80858e'] });
  },

  view(view) {
    const { cols, rand, base, tall } = view;
    view.layer().stars(0.012);

    // The ground turns under us. Each column is lowered to follow the curve of the planet.
    const round = (c) => Math.pow((c - cols * 0.46) / (cols * 0.5), 2) * tall * 0.2;
    const top = Math.round(base - tall * 0.44);

    // Air, glowing along the edge.
    const air = view.layer({ curve: round });
    for (let c = 0; c < cols; c++) [0.015, 0.045, 0.12, 0.3, 0.16].forEach((glow, k) => air.put(c, top - 4 + k, { depth: 0, glow }));

    const ground = view.layer({ speed: 0.7, curve: round });
    ground.block(0, top + 1, ground.cols, base - top + 1, { depth: 3, edge: 0 });

    // Clouds catch a little light.
    for (let i = 0; i < ground.cols / 9; i++) {
      const c = rand() * ground.cols;
      const r = top + 3 + rand() * (base - top - 4);
      const w = 5 + rand() * 20;
      for (let k = 0; k < w; k++) if (rand() > 0.25) ground.put(c + k, r + Math.sin(k * 0.4) * 0.9, { glow: 0.02 + rand() * 0.035 });
    }

    // Cities, joined by roads. They thin out towards the edge.
    let last = null;
    for (let i = 0; i < ground.cols / 8; i++) {
      const c = (i + rand() * 0.8) * 8;
      const f = Math.pow(rand(), 0.7);
      const r = top + 3 + f * (base - top - 4);
      const many = 6 + rand() * 34 * (0.35 + f);
      for (let k = 0; k < many; k++) {
        const far = Math.pow(rand(), 1.8) * (3 + 8 * f);
        const turn = rand() * 6.28;
        ground.put(c + Math.cos(turn) * far, r + Math.sin(turn) * far * 0.32, { light: 0.03 + rand() * 0.42, color: rand() < 0.75 ? 'amber' : 'cream', char: rand() < 0.4 ? '*' : rand() < 0.5 ? '.' : ':' });
      }
      if (last && rand() < 0.6) {
        const steps = Math.abs(c - last.c);
        for (let k = 2; k < steps; k += 2) ground.put(last.c + ((c - last.c) * k) / steps, last.r + ((r - last.r) * k) / steps, { light: 0.2 + rand() * 0.25, char: '.' });
      }
      last = { c, r };
    }

    // Another station, blinking.
    const other = view.layer({ speed: -0.35, wide: cols * 1.6 });
    other.beacon(cols * 0.8, base - tall * 0.84);
  },
});
