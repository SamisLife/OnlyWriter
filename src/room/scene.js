// The room itself. Every object is painted twice: once for its color, and once
// for the direction its surface faces, so the lamp and window can relight it live.
(() => {
  const OW = (window.OnlyWriter = window.OnlyWriter || {});
  const TAU = Math.PI * 2;

  OW.rng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  OW.layout = function layout(W, H) {
    const u = Math.min(1.7, Math.max(0.62, Math.min(W / 1440, H / 900)));
    const top = H * 0.035;
    const bottom = H * 0.655;
    const lampX = W * 0.895;
    const deskBack = H * 0.708;
    const deskFront = H * 0.782;
    const lampY = deskBack + (deskFront - deskBack) * 0.42;
    const head = { x: lampX - 84 * u, y: lampY - 318 * u };
    return {
      W, H, u,
      arches: [[0.02, 0.196], [0.226, 0.774], [0.804, 0.98]].map(([a, b]) => ({ x0: W * a, x1: W * b, y0: top, y1: bottom })),
      winTop: top, winBottom: bottom, sill: H * 0.68, deskBack, deskFront,
      shelfTop: H * 0.806, shelfBottom: H * 0.972,
      lamp: { x: lampX, y: lampY, elbow: { x: lampX + 58 * u, y: lampY - 176 * u }, head, angle: 0.56 },
      cat: { x: W * 0.281, y: deskBack + (deskFront - deskBack) * 0.66 },
      books: { x: W * 0.752, y: deskBack + (deskFront - deskBack) * 0.62 },
      plant: { x: W * 0.085, y: deskBack + (deskFront - deskBack) * 0.45 },
      jar: { x: W * 0.965, y: deskBack + (deskFront - deskBack) * 0.7 },
    };
  };

  // Surface direction packed into a color: x, y, and how exposed it is.
  const N = (x, y, ao = 1) => `rgb(${Math.round((x * 0.5 + 0.5) * 255)},${Math.round((y * 0.5 + 0.5) * 255)},${Math.round(ao * 255)})`;

  OW.paintRoom = function paintRoom(color, normal, L, tail = 0) {
    const { W, H, u } = L;
    const rand = OW.rng(7);
    const both = [color, normal];

    const shape = (path, fill, dir) => {
      both.forEach((c, i) => {
        c.beginPath();
        path(c);
        const f = i ? dir : fill;
        c.fillStyle = typeof f === 'function' ? f(c) : f;
        c.fill();
      });
    };
    const line = (path, width, stroke, dir) => {
      both.forEach((c, i) => {
        c.beginPath();
        path(c);
        c.lineWidth = width;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.strokeStyle = i ? dir : stroke;
        c.stroke();
      });
    };
    const rect = (x, y, w, h) => (c) => c.rect(x, y, w, h);
    const round = (x0, x1, ny = 0, ao = 1, tilt = 0) => (c) => {
      const g = c.createLinearGradient(x0, 0, x1, 0);
      for (let i = 0; i <= 6; i++) {
        const nx = -0.92 + (1.84 * i) / 6;
        g.addColorStop(i / 6, N(nx * Math.cos(tilt), ny + nx * Math.sin(tilt), ao));
      }
      return g;
    };
    const archPath = (a) => (c) => {
      const w = (a.x1 - a.x0) / 2;
      const rise = Math.min(w * 0.72, (a.y1 - a.y0) * 0.36);
      c.moveTo(a.x0, a.y1);
      c.lineTo(a.x0, a.y0 + rise);
      c.ellipse(a.x0 + w, a.y0 + rise, w, rise, 0, Math.PI, TAU);
      c.lineTo(a.x1, a.y1);
      c.closePath();
    };

    // Wall, with faint courses of brick.
    shape(rect(0, 0, W + 40, H + 40), '#38313d', N(0, 0, 0.85));
    const course = 26 * u;
    for (let y = 0, r = 0; y < L.sill; y += course, r++) {
      for (let x = -(r % 2) * 34 * u; x < W; x += 68 * u) {
        const s = rand();
        shape(rect(x + 2 * u, y + 2 * u, 64 * u, course - 4 * u), `rgb(${70 + s * 14},${57 + s * 11},${68 + s * 10})`, N(0, -0.1, 0.9));
      }
    }

    // Arched windows cut through the wall, then steel bars set into them.
    for (const a of L.arches) {
      const w = a.x1 - a.x0;
      const rise = Math.min((w / 2) * 0.72, (a.y1 - a.y0) * 0.36);
      const spring = a.y0 + rise;
      const cx = a.x0 + w / 2;
      both.forEach((c) => {
        c.save();
        c.globalCompositeOperation = 'destination-out';
        c.beginPath();
        archPath(a)(c);
        c.fill();
        c.restore();
        c.save();
        c.beginPath();
        archPath(a)(c);
        c.clip();
      });
      const steel = '#25222b';
      const bays = Math.max(2, Math.round(w / (150 * u)));
      for (let i = 1; i < bays; i++) {
        const x = a.x0 + (w * i) / bays;
        line((c) => { c.moveTo(x, spring); c.lineTo(x, a.y1); }, 5 * u, steel, N(0.4, 0));
      }
      line((c) => { c.moveTo(a.x0, spring); c.lineTo(a.x1, spring); }, 8 * u, steel, N(0, -0.7));
      const mid = spring + (a.y1 - spring) * 0.5;
      line((c) => { c.moveTo(a.x0, mid); c.lineTo(a.x1, mid); }, 5 * u, steel, N(0, -0.6));
      const rays = Math.max(3, bays + 1);
      for (let i = 1; i < rays; i++) {
        const t = Math.PI + (Math.PI * i) / rays;
        line((c) => {
          c.moveTo(cx + Math.cos(t) * w * 0.13, spring + Math.sin(t) * rise * 0.26);
          c.lineTo(cx + Math.cos(t) * w * 0.52, spring + Math.sin(t) * rise * 1.05);
        }, 5 * u, steel, N(0.3, -0.3));
      }
      line((c) => c.ellipse(cx, spring, w * 0.13, rise * 0.26, 0, Math.PI, TAU), 5 * u, steel, N(0, -0.5));
      both.forEach((c) => c.restore());
      line(archPath(a), 15 * u, '#8a7468', N(0, -0.25));
    }

    // Sill and the strip of wall behind the desk.
    shape(rect(0, L.winBottom, W + 40, L.sill - L.winBottom), '#85737a', N(0, -0.75));
    shape(rect(0, L.sill, W + 40, L.deskBack - L.sill), '#40363f', N(0, 0.1, 0.55));

    // Desk top with grain.
    shape(rect(0, L.deskBack, W + 40, L.deskFront - L.deskBack), '#8f5f45', N(0, -0.88));
    for (let i = 0; i < 90; i++) {
      const y = L.deskBack + rand() * (L.deskFront - L.deskBack);
      const x = rand() * W;
      const len = (60 + rand() * 340) * u;
      line((c) => { c.moveTo(x, y); c.lineTo(x + len, y + (rand() - 0.5) * 2); }, (1 + rand() * 2.4) * u, rand() > 0.5 ? 'rgba(62,34,28,.5)' : 'rgba(205,146,104,.34)', N(0, -0.88));
    }
    shape(rect(0, L.deskFront, W + 40, L.shelfTop - L.deskFront), '#a06a48', N(0, -0.2, 0.9));

    // Record shelf.
    shape(rect(0, L.shelfTop, W + 40, L.shelfBottom - L.shelfTop), '#6a4838', N(0, 0, 0.5));
    for (let x = 0; x < W; x += 46 * u) shape(rect(x, L.shelfTop, 3 * u, L.shelfBottom - L.shelfTop), '#2a1c1a', N(0, 0, 0.4));
    shape(rect(0, L.shelfTop, W + 40, 10 * u), '#1a1418', N(0, 0.5, 0.2));
    shape(rect(0, L.shelfBottom, W + 40, H + 40 - L.shelfBottom), '#6d4636', N(0, -0.5, 0.7));

    contact(L.plant.x, L.plant.y, 46); contact(L.cat.x + 14 * u, L.cat.y, 74);
    contact(L.books.x, L.books.y, 92); contact(L.lamp.x, L.lamp.y, 60); contact(L.jar.x, L.jar.y, 26);

    function contact(x, y, r) {
      color.save();
      color.fillStyle = 'rgba(24,12,14,.5)';
      color.beginPath();
      color.ellipse(x, y + 2 * u, r * u, 9 * u, 0, 0, TAU);
      color.fill();
      color.restore();
    }

    // Plant.
    {
      const { x, y } = L.plant;
      const pr = OW.rng(21);
      const leaf = (bx, by, ang, len, wide, col) => {
        const tx = bx + Math.cos(ang) * len;
        const ty = by + Math.sin(ang) * len;
        const px = -Math.sin(ang) * wide;
        const py = Math.cos(ang) * wide;
        const mx = (bx + tx) / 2;
        const my = (by + ty) / 2;
        shape((c) => {
          c.moveTo(bx, by);
          c.quadraticCurveTo(mx + px, my + py, tx, ty);
          c.quadraticCurveTo(mx - px, my - py, bx, by);
        }, col, N(Math.cos(ang) * 0.55, -0.5));
        line((c) => { c.moveTo(bx, by); c.lineTo(tx, ty); }, 1.6 * u, 'rgba(18,38,30,.7)', N(0, -0.4));
      };
      for (let i = 0; i < 17; i++) {
        const f = i / 16;
        const ang = -Math.PI * (0.03 + 0.94 * f);
        const stem = (38 + pr() * 86) * u;
        const bx = x + Math.cos(ang) * stem * 0.8;
        const by = y - 52 * u + Math.sin(ang) * stem;
        line((c) => { c.moveTo(x, y - 48 * u); c.quadraticCurveTo(x + Math.cos(ang) * stem * 0.2, by, bx, by); }, 2.4 * u, '#3c5a40', N(0, -0.3));
        leaf(bx, by, ang + (pr() - 0.5) * 1.1, (44 + pr() * 36) * u, (17 + pr() * 9) * u, ['#3f7a55', '#5b9464', '#2f6350'][i % 3]);
      }
      shape((c) => { c.moveTo(x - 36 * u, y - 54 * u); c.lineTo(x + 36 * u, y - 54 * u); c.lineTo(x + 26 * u, y); c.lineTo(x - 26 * u, y); }, '#b9694c', round(x - 36 * u, x + 36 * u));
      shape(rect(x - 39 * u, y - 62 * u, 78 * u, 13 * u), '#cc7b5a', round(x - 39 * u, x + 39 * u, -0.2));
    }

    // Cat, watching the city.
    {
      const { x, y } = L.cat;
      const fur = '#1f1c25';
      const s = u * 1.08;
      const p = (dx, dy) => [x + dx * s, y + dy * s];
      line((c) => {
        c.moveTo(...p(26, -7));
        c.bezierCurveTo(...p(60, 6), ...p(92, 4), ...p(112 + tail * 5, -10 - tail * 9));
        c.quadraticCurveTo(...p(122 + tail * 6, -22 - tail * 14), ...p(112 + tail * 12, -34 - tail * 12));
      }, 13 * s, fur, N(0.1, -0.6));
      const back = (c) => {
        c.moveTo(...p(-40, 1));
        c.bezierCurveTo(...p(-58, -34), ...p(-38, -62), ...p(-19, -88));
        c.lineTo(...p(19, -88));
        c.bezierCurveTo(...p(38, -62), ...p(58, -34), ...p(40, 1));
      };
      const skull = (c) => {
        c.moveTo(...p(-20, -84));
        c.bezierCurveTo(...p(-36, -90), ...p(-39, -108), ...p(-34, -122));
        c.lineTo(...p(-35, -154));
        c.lineTo(...p(-13, -137));
        c.quadraticCurveTo(...p(0, -140), ...p(13, -137));
        c.lineTo(...p(35, -154));
        c.lineTo(...p(34, -122));
        c.bezierCurveTo(...p(39, -108), ...p(36, -90), ...p(20, -84));
      };
      shape(back, fur, round(x - 48 * s, x + 48 * s, -0.15));
      shape(skull, fur, round(x - 37 * s, x + 37 * s, -0.3));
      // Rim of light from the window.
      line(back, 3 * s, '#7f7688', N(0, -0.8));
      line(skull, 3 * s, '#8d8494', N(0, -0.8));
      shape((c) => c.rect(...p(-17, -96), 34 * s, 16 * s), fur, N(0, 0));
    }

    // Books with a mug on top.
    {
      const { x, y } = L.books;
      const stack = [[88, 20, '#7a3f46', 3], [78, 16, '#d8c8a4', -5], [82, 22, '#35606a', 4], [64, 15, '#c4913f', -2]];
      let by = y;
      for (const [half, h, col, off] of stack) {
        const x0 = x + (off - half) * u;
        shape(rect(x0, by - h * u, half * 2 * u, h * u), col, N(0, -0.15));
        line((c) => { c.moveTo(x0 + 2 * u, by - h * u + 1.5 * u); c.lineTo(x0 + half * 2 * u - 2 * u, by - h * u + 1.5 * u); }, 3 * u, 'rgba(255,240,215,.45)', N(0, -0.9));
        shape(rect(x0 + 14 * u, by - h * u, 6 * u, h * u), 'rgba(20,12,14,.55)', N(0, 0));
        shape(rect(x0, by - 2 * u, half * 2 * u, 2.4 * u), '#1d1518', N(0, 0.6, 0.3));
        by -= h * u;
      }
      const mx = x - 6 * u;
      line((c) => c.ellipse(mx + 27 * u, by - 21 * u, 13 * u, 12 * u, 0, -1.5, 1.6), 6 * u, '#d9d2c6', N(0.5, -0.2));
      shape((c) => { c.moveTo(mx - 25 * u, by - 42 * u); c.lineTo(mx + 25 * u, by - 42 * u); c.lineTo(mx + 21 * u, by); c.lineTo(mx - 21 * u, by); }, '#e6dfd2', round(mx - 26 * u, mx + 26 * u));
      shape((c) => c.ellipse(mx, by - 42 * u, 25 * u, 5 * u, 0, 0, TAU), '#4a2c20', N(0, -0.9));
      L.steam = { x: mx, y: by - 46 * u };
    }

    // Jar of pencils.
    {
      const { x, y } = L.jar;
      [[-9, -92, '#d8a441'], [1, -104, '#b4483f'], [10, -86, '#4f8088']].forEach(([dx, dy, col]) =>
        line((c) => { c.moveTo(x + dx * 0.4 * u, y - 20 * u); c.lineTo(x + dx * 1.7 * u, y + dy * u); }, 5 * u, col, N(-0.4, -0.2)));
      shape(rect(x - 20 * u, y - 52 * u, 40 * u, 52 * u), '#5d7f86', round(x - 20 * u, x + 20 * u));
    }

    // Desk lamp.
    {
      const { x, y, elbow, head, angle } = L.lamp;
      const brass = '#c89b56';
      shape((c) => c.ellipse(x, y, 50 * u, 11 * u, 0, 0, TAU), '#2f6f78', N(0, -0.8));
      shape((c) => c.ellipse(x, y - 6 * u, 40 * u, 10 * u, 0, 0, TAU), '#3f8a93', N(-0.2, -0.75));
      line((c) => { c.moveTo(x, y - 8 * u); c.lineTo(elbow.x, elbow.y); }, 11 * u, brass, N(-0.55, -0.2));
      line((c) => { c.moveTo(x + 13 * u, y - 8 * u); c.lineTo(elbow.x + 13 * u, elbow.y + 8 * u); }, 5 * u, brass, N(-0.4, -0.2));
      line((c) => { c.moveTo(elbow.x, elbow.y); c.lineTo(head.x, head.y); }, 11 * u, brass, N(-0.4, 0.4));
      shape((c) => c.ellipse(elbow.x, elbow.y, 11 * u, 11 * u, 0, 0, TAU), '#e0b768', N(-0.3, -0.3));
      both.forEach((c) => { c.save(); c.translate(head.x, head.y); c.rotate(angle); c.scale(1.3, 1.3); });
      shape((c) => {
        c.moveTo(-15 * u, -34 * u);
        c.quadraticCurveTo(0, -46 * u, 15 * u, -34 * u);
        c.bezierCurveTo(20 * u, -6 * u, 54 * u, 6 * u, 60 * u, 44 * u);
        c.lineTo(-60 * u, 44 * u);
        c.bezierCurveTo(-54 * u, 6 * u, -20 * u, -6 * u, -15 * u, -34 * u);
      }, '#2f8791', round(-56 * u, 56 * u, -0.35, 1, angle));
      line((c) => { c.moveTo(-60 * u, 44 * u); c.lineTo(60 * u, 44 * u); }, 5 * u, '#7cc4c4', N(0, -0.6));
      both.forEach((c) => c.restore());
      L.bulb = { x: head.x - Math.sin(angle) * 64 * u, y: head.y + Math.cos(angle) * 64 * u };
    }
  };

  // The city outside, built straight onto the character grid.
  OW.buildCity = function buildCity(cols, rows, L, cellW, cellH) {
    const rand = OW.rng(1931);
    const n = cols * rows;
    const depth = new Uint8Array(n);
    const lit = new Float32Array(n).fill(2);
    const hue = new Uint8Array(n);
    const face = new Float32Array(n);
    const beacons = [];
    const base = Math.ceil(L.sill / cellH);
    const tall = (L.winBottom - L.winTop) / cellH;
    const put = (c, r, d, f) => {
      if (c < 0 || c >= cols || r < 0 || r >= rows) return;
      const i = r * cols + c;
      depth[i] = d;
      face[i] = f;
      lit[i] = 2;
    };
    const layers = [
      { d: 1, min: 0.24, max: 0.56, w: [5, 11], gap: 0.1 },
      { d: 2, min: 0.16, max: 0.42, w: [8, 17], gap: 0.16 },
      { d: 3, min: 0.06, max: 0.25, w: [13, 25], gap: 0.2 },
    ];
    for (const { d, min, max, w, gap } of layers) {
      let x = -Math.floor(rand() * 8);
      while (x < cols) {
        const bw = Math.round(w[0] + rand() * (w[1] - w[0]));
        const bh = Math.round(tall * (min + Math.pow(rand(), 1.6) * (max - min)));
        const topRow = base - bh;
        const setback = d < 3 && bw > 7 && rand() > 0.4 ? Math.round(bw * 0.22) : 0;
        const setRows = Math.round(bh * (0.18 + rand() * 0.2));
        const style = rand();
        for (let r = topRow; r <= base; r++) {
          const inset = r - topRow < setRows ? setback : 0;
          for (let c = x + inset; c < x + bw - inset; c++) {
            const edge = c - x - inset < Math.max(1, bw * 0.22) ? 1 : 0;
            put(c, r, d, edge);
            const lc = c - x - inset;
            const lr = r - topRow;
            const isWin = lr > 0 && lc > 0 && c < x + bw - inset - 1 && (style > 0.45 ? lc % 2 === 1 && lr % 2 === 1 : lc % 3 !== 0 && lr % 2 === 1);
            if (isWin && r >= 0 && r < rows && c >= 0 && c < cols) {
              const i = r * cols + c;
              lit[i] = rand();
              hue[i] = rand() < 0.68 ? 0 : rand() < 0.6 ? 1 : 2;
            }
          }
        }
        if (d < 3 && rand() > 0.5) {
          const ax = x + Math.floor(bw / 2);
          const ah = 2 + Math.floor(rand() * 5);
          for (let r = topRow - ah; r < topRow; r++) put(ax, r, d, 0);
          if (bh > tall * 0.36) beacons.push({ c: ax, r: topRow - ah - 1, phase: rand() * 3 });
        }
        if (d === 3 && rand() > 0.5) { // rooftop water tank
          const tx = x + 2 + Math.floor(rand() * Math.max(1, bw - 8));
          for (let c = 0; c < 5; c++) for (let r = 2; r < 5; r++) put(tx + c, topRow - r, 3, c < 2 ? 1 : 0);
          put(tx + 2, topRow - 5, 3, 0);
          put(tx, topRow - 1, 3, 0);
          put(tx + 4, topRow - 1, 3, 0);
        }
        x += bw + (rand() < gap ? 1 + Math.floor(rand() * 3) : 0);
      }
    }
    return { depth, lit, hue, face, beacons };
  };
})();
