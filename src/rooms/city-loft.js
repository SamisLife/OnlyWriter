// The original room: brick walls and tall arched windows, high above a rainy city.
OnlyWriter.room({
  id: 'city-loft',
  name: 'City loft',
  by: 'SamisLife',

  paint(art, L) {
    const { W, u, rand, facing } = art;

    // Faint courses of brick.
    art.wall('#38313d');
    const course = 26 * u;
    for (let y = 0, r = 0; y < L.sill; y += course, r++) {
      for (let x = -(r % 2) * 34 * u; x < W; x += 68 * u) {
        const s = rand();
        art.shape(art.rect(x + 2 * u, y + 2 * u, 64 * u, course - 4 * u), `rgb(${70 + s * 14},${57 + s * 11},${68 + s * 10})`, facing(0, -0.1, 0.9));
      }
    }

    // Arched windows cut through the wall, then steel bars set into them.
    const steel = '#25222b';
    for (const [from, to] of [[0.02, 0.196], [0.226, 0.774], [0.804, 0.98]]) {
      const x0 = W * from;
      const x1 = W * to;
      const w = x1 - x0;
      const cx = x0 + w / 2;
      const rise = Math.min((w / 2) * 0.72, (L.winBottom - L.winTop) * 0.36);
      const spring = L.winTop + rise;
      const arch = (c) => {
        c.moveTo(x0, L.winBottom);
        c.lineTo(x0, spring);
        c.ellipse(cx, spring, w / 2, rise, 0, Math.PI, Math.PI * 2);
        c.lineTo(x1, L.winBottom);
        c.closePath();
      };
      art.cut(arch, () => {
        const bays = Math.max(2, Math.round(w / (150 * u)));
        for (let i = 1; i < bays; i++) {
          const x = x0 + (w * i) / bays;
          art.line((c) => { c.moveTo(x, spring); c.lineTo(x, L.winBottom); }, 5 * u, steel, facing(0.4, 0));
        }
        art.line((c) => { c.moveTo(x0, spring); c.lineTo(x1, spring); }, 8 * u, steel, facing(0, -0.7));
        const mid = spring + (L.winBottom - spring) * 0.5;
        art.line((c) => { c.moveTo(x0, mid); c.lineTo(x1, mid); }, 5 * u, steel, facing(0, -0.6));
        const rays = Math.max(3, bays + 1);
        for (let i = 1; i < rays; i++) {
          const t = Math.PI + (Math.PI * i) / rays;
          art.line((c) => {
            c.moveTo(cx + Math.cos(t) * w * 0.13, spring + Math.sin(t) * rise * 0.26);
            c.lineTo(cx + Math.cos(t) * w * 0.52, spring + Math.sin(t) * rise * 1.05);
          }, 5 * u, steel, facing(0.3, -0.3));
        }
        art.line((c) => c.ellipse(cx, spring, w * 0.13, rise * 0.26, 0, Math.PI, Math.PI * 2), 5 * u, steel, facing(0, -0.5));
      });
      art.line(arch, 15 * u, '#8a7468', facing(0, -0.25));
    }

    art.desk();
    art.shelf();
    art.plant(L.on(0.085, 0.45));
    art.cat(L.on(0.281, 0.66));
    const top = art.books(L.on(0.752, 0.62));
    art.mug({ x: top.x - 6 * u, y: top.y });
    art.pencils(L.on(0.965, 0.7));
    art.lamp();
  },

  view(view) {
    view.layer().buildings({ depth: 1, min: 0.24, max: 0.56, width: [5, 11], gap: 0.1 });
    view.layer().buildings({ depth: 2, min: 0.16, max: 0.42, width: [8, 17], gap: 0.16 });
    view.layer().buildings({ depth: 3, min: 0.06, max: 0.25, width: [13, 25], gap: 0.2 });
  },
});
