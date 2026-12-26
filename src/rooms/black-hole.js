// Parked a safe distance from a black hole. The light around it is traced the way gravity
// really bends it, which is why the far side of the disk shows above and below the shadow.
OnlyWriter.room({
  id: 'black-hole',
  name: 'Black hole',
  by: 'SamisLife',
  seed: 1916,
  hour: 23, // time hardly passes here

  sound: { hum: 0.6, air: 0.35 },

  sky(sky) {
    sky.top = sky.mid = sky.hor = [0.003, 0.003, 0.003];
    sky.rain = sky.haze = sky.clouds = 0;
    sky.city = 0.5;
  },

  paint(art, L) {
    const { W, u, facing } = art;
    const { winTop: top, winBottom: bottom } = L;

    // One wide window with round ends, in a dark hull.
    art.wall('#3b3d44');
    const pane = art.box(W * 0.02, top, W * 0.96, bottom - top, Math.min((bottom - top) * 0.3, W * 0.2));
    art.cut(pane);
    art.line(pane, 26 * u, '#7d818a', facing(0, -0.3));
    art.line(pane, 7 * u, '#33353b', facing(0, 0.3, 0.5));
    for (let i = 1; i < 12; i++) art.shape(art.oval(W * (0.14 + i * 0.06), bottom, 5 * u), '#c4c8cf', facing(-0.2, -0.5));

    art.desk({ sill: '#7b7f88', back: '#2a2c32', top: '#5d626c', front: '#7b808a', grain: null });
    art.shelf({ back: '#40434a', gap: '#1d1f23', lip: '#111215', edge: '#50545c' });

    // A strip of dials along the back of the desk.
    const strip = (L.sill + L.deskBack) / 2;
    for (let x = 30 * u, i = 0; x < W; x += 44 * u, i++) {
      if (i % 7 > 4) continue;
      art.shape(art.oval(x, strip, 8 * u, 6 * u), '#c9cdd4', facing(0, -0.4));
      art.line((c) => { c.moveTo(x, strip); c.lineTo(x + Math.cos(i * 2.1) * 6 * u, strip + Math.sin(i * 2.1) * 4 * u); }, 2 * u, '#b34a3c', facing(0, 0));
    }

    // Two clocks: one for here, and one for home, which runs much faster.
    {
      const { x, y } = L.on(0.1, 0.5);
      art.shadow(x + 24 * u, y, 76);
      for (const [dx, r, a, b, rim] of [[-14, 38, -1.6, -1.2, '#c79a4e'], [66, 29, 0.6, 3.4, '#8f959f']]) {
        const cx = x + dx * u;
        const cy = y - (r + 7) * u;
        art.shape(art.rect(cx - 13 * u, y - 10 * u, 26 * u, 10 * u), rim, facing(0, -0.4));
        art.shape(art.oval(cx, cy, r * u), rim, art.round(cx - r * u, cx + r * u, -0.3));
        art.shape(art.oval(cx, cy, (r - 6) * u), '#e9e2d2', facing(-0.1, -0.2));
        for (const [t, k] of [[a, 0.5], [b, 0.72]]) art.line((c) => { c.moveTo(cx, cy); c.lineTo(cx + Math.cos(t) * r * k * u, cy + Math.sin(t) * r * k * u); }, 4 * u, '#2a2528', facing(0, 0));
      }
    }

    // The cat can't stop looking at it.
    art.cat(L.on(0.26, 0.5), { fur: '#1c1a22', rim: '#8b8590', rim2: '#9a949f' });

    // A little world under glass, to remember which one is home.
    {
      const { x, y } = L.on(0.655, 0.5);
      const cy = y - 58 * u;
      art.shadow(x, y, 46);
      art.shape((c) => { c.moveTo(x - 30 * u, y - 18 * u); c.lineTo(x + 30 * u, y - 18 * u); c.lineTo(x + 38 * u, y); c.lineTo(x - 38 * u, y); }, '#6a4630', art.round(x - 38 * u, x + 38 * u));
      art.shape(art.oval(x, cy, 27 * u), '#3d78a8', art.round(x - 27 * u, x + 27 * u, -0.4));
      art.shape(art.oval(x - 9 * u, cy - 8 * u, 11 * u, 8 * u), '#5f9a55', facing(-0.3, -0.5));
      art.shape(art.oval(x + 10 * u, cy + 8 * u, 9 * u, 7 * u), '#5f9a55', facing(0.2, 0));
      art.line(art.oval(x, cy, 42 * u), 4 * u, '#b6c4ca', facing(0, -0.5));
      art.line((c) => c.ellipse(x, cy, 33 * u, 33 * u, 0, 3.6, 4.4), 4 * u, '#f0f4f5', facing(0, -0.8));
    }

    art.mug(L.on(0.745, 0.7), { color: '#c9ccd2', handle: '#b4b8bf' });
    art.lamp({ shade: '#8d4a3a', rim: '#e5a07c', arm: '#a9aeb7', joint: '#d3d7dd', foot: ['#4c5058', '#747982'] });
  },

  view(view, L) {
    const { cols, rand, base } = view;
    const cell = { w: L.W / cols, h: L.sill / base };
    const X = L.W * 0.5;
    const narrow = L.W < L.H * 0.8; // on phones the post box is taller, so the hole sits lower
    const Y = L.winTop + (L.winBottom - L.winTop) * (narrow ? 0.79 : 0.53);
    // Pixels for one radius of the black hole. Its shadow looks 2.6 times as wide.
    const R = Math.min((L.winBottom - L.winTop) * 0.088, L.W * (narrow ? 0.064 : 0.072));
    const INNER = 2.6;
    const OUTER = 13;

    // Follows one ray of light back from the window. Gives how bright the disk is along it,
    // and where it was hit first.
    const tilt = 0.105; // how far above the disk we are
    const [sin, cos] = [Math.sin(tilt), Math.cos(tilt)];
    const trace = (a, b) => {
      // Start in front of the hole, moving straight ahead, turned so the disk lies flat.
      const far = 24;
      let x = a, y = b * cos + far * sin, z = -b * sin + far * cos;
      let vx = 0, vy = -sin, vz = -cos;
      const h2 = (y * vz - z * vy) ** 2 + (z * vx - x * vz) ** 2 + (x * vy - y * vx) ** 2;
      let glow = 0;
      let hit = null;
      let through = 1;
      for (let i = 0; i < 260; i++) {
        const r2 = x * x + y * y + z * z;
        const r = Math.sqrt(r2);
        if (r < 1.02) return { glow, hit, lost: true };
        if (r > far * 1.3 && i > 20) break;
        const step = Math.max(0.03, r * 0.075);
        const pull = (-1.5 * h2) / (r2 * r2 * r);
        vx += x * pull * step; vy += y * pull * step; vz += z * pull * step;
        const was = y;
        x += vx * step; y += vy * step; z += vz * step;
        if (was * y > 0) continue;
        const d = Math.hypot(x, z);
        if (d < INNER || d > OUTER) continue;
        // Hotter near the middle, and brighter on the side that turns towards us.
        const heat = Math.pow(INNER / d, 1.25) * Math.min(1, (d - INNER) * 2.2 + 0.25) * Math.min(1, (OUTER - d) / 4);
        const toward = 1 / (1 + (0.62 * x) / d / Math.sqrt(d * 0.5));
        glow += through * heat * toward * toward;
        if (!hit) hit = { d, turn: Math.atan2(z, x) };
        through *= 0.45;
      }
      return { glow, hit, lost: false };
    };

    // Stars, dragged into arcs near the hole.
    const stars = view.layer();
    for (let i = 0; i < cols * base * 0.011; i++) {
      const c = rand() * cols;
      const r = rand() * base;
      const dx = ((c + 0.5) * cell.w - X) / R;
      const dy = ((r + 0.5) * cell.h - Y) / R;
      const d = Math.hypot(dx, dy);
      const b = rand();
      if (d < 3) continue;
      const long = d < 9 ? ((9 - d) / 9) * 0.35 : 0;
      for (let t = 0; t <= long; t += 0.04) {
        const [s, k] = [Math.sin(t), Math.cos(t)];
        stars.put((X + (dx * k - dy * s) * R) / cell.w, (Y + (dx * s + dy * k) * R) / cell.h, { depth: 0, glow: 0.03 + b * b * (long ? 0.1 : 0.26), char: long ? '.' : b > 0.9 ? '*' : b > 0.6 ? '+' : '.' });
      }
    }

    // The disk and the shadow.
    const disk = view.layer();
    for (let r = 0; r < base; r++) {
      const b = (Y - (r + 0.5) * cell.h) / R;
      for (let c = 0; c < cols; c++) {
        const a = ((c + 0.5) * cell.w - X) / R;
        if (Math.abs(a) > OUTER * 1.05 || Math.abs(b) > 8) continue;
        // The innermost ring is thinner than a character, so it takes a closer look.
        const fine = Math.hypot(a, b) < 3.4 ? 4 : 2;
        let glow = 0;
        let hit = null;
        let lost = 0;
        for (let i = 0; i < fine; i++) for (let j = 0; j < fine / 2; j++) {
          const ray = trace(a + ((j + 0.5) / (fine / 2) - 0.5) * (cell.w / R), b + ((i + 0.5) / fine - 0.5) * (cell.h / R));
          glow += ray.glow / ((fine * fine) / 2);
          if (ray.lost) lost++;
          if (ray.hit && (!hit || ray.hit.d < hit.d)) hit = ray.hit;
        }
        if (hit && glow > 0.015) {
          // Rings of gas. The inner ones go round faster.
          const ring = Math.floor((hit.d - INNER) * 1.6);
          const speed = 5.5 / Math.pow(INNER + ring / 1.6, 0.8);
          disk.put(c, r, {
            depth: 0, glow: Math.min(0.42, glow * 0.27), color: hit.d < 4.6 ? 'cream' : 'amber',
            flow: { along: (-hit.turn / 6.28319) * 64, lane: ring * 2.7 + 1, speed, heat: 2.3 },
          });
        } else if (lost) disk.put(c, r, { depth: 0 });
      }
    }

    // Another ship, keeping its distance.
    const ship = view.layer({ speed: 0.25, wide: cols * 2.5 });
    const sc = Math.round(cols * 0.84);
    const sr = Math.round(base * 0.2);
    ship.block(sc, sr, 9, 1, { depth: 2, edge: 1 });
    ship.block(sc + 2, sr - 1, 4, 1, { depth: 2 });
    for (const [k, light] of [[1, 0.04], [3, 0.1], [5, 0.16], [7, 0.22]]) ship.put(sc + k, sr, { depth: 2, light, color: 'amber', char: ':' });
    ship.beacon(sc + 9, sr);
  },
});
