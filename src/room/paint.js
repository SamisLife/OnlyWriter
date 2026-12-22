// Drawing tools for rooms, and the things rooms can share: the desk, shelf, lamp, cat and so on.
// Everything is painted twice: once for its color, and once for the direction its surface
// faces, so the lamp and the window can relight it live.
(() => {
  const OW = (window.OnlyWriter = window.OnlyWriter || {});
  const TAU = Math.PI * 2;

  // Surface direction packed into a color: x (-1 left, 1 right), y (-1 up, 1 down),
  // and how open it is to the light (0 deep in shadow, 1 open).
  const N = (x, y, ao = 1) => `rgb(${Math.round((x * 0.5 + 0.5) * 255)},${Math.round((y * 0.5 + 0.5) * 255)},${Math.round(ao * 255)})`;

  OW.Art = class Art {
    // sway goes from 0 to 1 and back, for the one thing in the room that moves.
    constructor(color, normal, L, sway = 0) {
      Object.assign(this, { color, normal, both: [color, normal], L, W: L.W, H: L.H, u: L.u, sway, rand: OW.rng(7) });
      this.facing = N;
    }

    // path is a function that draws on the canvas it's given. facing says which way the
    // surface points: art.facing(x, y, open), or art.round(...) for something curved.
    shape(path, fill, facing = N(0, 0)) {
      this.both.forEach((c, i) => {
        c.beginPath();
        path(c);
        const f = i ? facing : fill;
        c.fillStyle = typeof f === 'function' ? f(c) : f;
        c.fill();
      });
    }
    line(path, width, stroke, facing = N(0, 0)) {
      this.both.forEach((c, i) => {
        c.beginPath();
        path(c);
        c.lineWidth = width;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.strokeStyle = i ? facing : stroke;
        c.stroke();
      });
    }
    rect(x, y, w, h) { return (c) => c.rect(x, y, w, h); }
    box(x, y, w, h, r) { return (c) => c.roundRect(x, y, w, h, r); }
    oval(x, y, rx, ry = rx) { return (c) => c.ellipse(x, y, rx, ry, 0, 0, TAU); }

    // The way a cylinder between x0 and x1 catches light.
    round(x0, x1, ny = 0, ao = 1, tilt = 0) {
      return (c) => {
        const g = c.createLinearGradient(x0, 0, x1, 0);
        for (let i = 0; i <= 6; i++) {
          const nx = -0.92 + (1.84 * i) / 6;
          g.addColorStop(i / 6, N(nx * Math.cos(tilt), ny + nx * Math.sin(tilt), ao));
        }
        return g;
      };
    }

    // Cuts a hole you can see out of. Anything inside() draws stays within it.
    cut(path, inside) {
      for (const c of this.both) {
        c.save();
        c.globalCompositeOperation = 'destination-out';
        c.beginPath();
        path(c);
        c.fill();
        c.restore();
        c.save();
        c.beginPath();
        path(c);
        c.clip();
      }
      if (inside) inside();
      for (const c of this.both) c.restore();
    }

    // Tells the room which part gets redrawn as sway changes. Keep it small.
    moves(x0, y0, x1, y1) { this.L.moving = [x0, y0, x1, y1]; }

    // The room's furniture

    wall(color) { this.shape(this.rect(0, 0, this.W + 40, this.H + 40), color, N(0, 0, 0.85)); }

    shadow(x, y, r) {
      const { color, u } = this;
      color.save();
      color.fillStyle = 'rgba(24,12,14,.5)';
      color.beginPath();
      color.ellipse(x, y + 2 * u, r * u, 9 * u, 0, 0, TAU);
      color.fill();
      color.restore();
    }

    // The window sill, the wall behind the desk, and the desk itself.
    desk({ sill = '#85737a', back = '#40363f', top = '#8f5f45', front = '#a06a48', grain = ['rgba(62,34,28,.5)', 'rgba(205,146,104,.34)'] } = {}) {
      const { L, W, u, rand } = this;
      this.shape(this.rect(0, L.winBottom, W + 40, L.sill - L.winBottom), sill, N(0, -0.75));
      this.shape(this.rect(0, L.sill, W + 40, L.deskBack - L.sill), back, N(0, 0.1, 0.55));
      this.shape(this.rect(0, L.deskBack, W + 40, L.deskFront - L.deskBack), top, N(0, -0.88));
      for (let i = 0; grain && i < 90; i++) {
        const y = L.deskBack + rand() * (L.deskFront - L.deskBack);
        const x = rand() * W;
        const len = (60 + rand() * 340) * u;
        this.line((c) => { c.moveTo(x, y); c.lineTo(x + len, y + (rand() - 0.5) * 2); }, (1 + rand() * 2.4) * u, rand() > 0.5 ? grain[0] : grain[1], N(0, -0.88));
      }
      this.shape(this.rect(0, L.deskFront, W + 40, L.shelfTop - L.deskFront), front, N(0, -0.2, 0.9));
    }

    // Where the posts stand.
    shelf({ back = '#6a4838', gap = '#2a1c1a', lip = '#1a1418', edge = '#6d4636' } = {}) {
      const { L, W, H, u } = this;
      this.shape(this.rect(0, L.shelfTop, W + 40, L.shelfBottom - L.shelfTop), back, N(0, 0, 0.5));
      for (let x = 0; x < W; x += 46 * u) this.shape(this.rect(x, L.shelfTop, 3 * u, L.shelfBottom - L.shelfTop), gap, N(0, 0, 0.4));
      this.shape(this.rect(0, L.shelfTop, W + 40, 10 * u), lip, N(0, 0.5, 0.2));
      this.shape(this.rect(0, L.shelfBottom, W + 40, H + 40 - L.shelfBottom), edge, N(0, -0.5, 0.7));
    }

    // The things on the desk. Place them with L.on(across, depth).

    plant({ x, y }, { pot = '#b9694c', rim = '#cc7b5a', leaves = ['#3f7a55', '#5b9464', '#2f6350'], seed = 21 } = {}) {
      const { u } = this;
      this.shadow(x, y, 46);
      const pr = OW.rng(seed);
      const leaf = (bx, by, ang, len, wide, col) => {
        const tx = bx + Math.cos(ang) * len;
        const ty = by + Math.sin(ang) * len;
        const px = -Math.sin(ang) * wide;
        const py = Math.cos(ang) * wide;
        const mx = (bx + tx) / 2;
        const my = (by + ty) / 2;
        this.shape((c) => {
          c.moveTo(bx, by);
          c.quadraticCurveTo(mx + px, my + py, tx, ty);
          c.quadraticCurveTo(mx - px, my - py, bx, by);
        }, col, N(Math.cos(ang) * 0.55, -0.5));
        this.line((c) => { c.moveTo(bx, by); c.lineTo(tx, ty); }, 1.6 * u, 'rgba(18,38,30,.7)', N(0, -0.4));
      };
      for (let i = 0; i < 17; i++) {
        const f = i / 16;
        const ang = -Math.PI * (0.03 + 0.94 * f);
        const stem = (38 + pr() * 86) * u;
        const bx = x + Math.cos(ang) * stem * 0.8;
        const by = y - 52 * u + Math.sin(ang) * stem;
        this.line((c) => { c.moveTo(x, y - 48 * u); c.quadraticCurveTo(x + Math.cos(ang) * stem * 0.2, by, bx, by); }, 2.4 * u, '#3c5a40', N(0, -0.3));
        leaf(bx, by, ang + (pr() - 0.5) * 1.1, (44 + pr() * 36) * u, (17 + pr() * 9) * u, leaves[i % 3]);
      }
      this.shape((c) => { c.moveTo(x - 36 * u, y - 54 * u); c.lineTo(x + 36 * u, y - 54 * u); c.lineTo(x + 26 * u, y); c.lineTo(x - 26 * u, y); }, pot, this.round(x - 36 * u, x + 36 * u));
      this.shape(this.rect(x - 39 * u, y - 62 * u, 78 * u, 13 * u), rim, this.round(x - 39 * u, x + 39 * u, -0.2));
    }

    // pose: 'sit' looks out of the window and flicks its tail, 'sleep' breathes slowly.
    cat({ x, y }, { pose = 'sit', fur = '#1f1c25', rim = '#7f7688', rim2 = '#8d8494', size = 1 } = {}) {
      const { u, sway: tail } = this;
      if (pose === 'sleep') { this.sleepingCat(x, y, fur, rim, rim2, u * size); return; }
      this.shadow(x + 14 * u, y, 74);
      this.moves(x + 20 * u, y - 80 * u, x + 175 * u, y + 26 * u);
      const s = u * 1.08 * size;
      const p = (dx, dy) => [x + dx * s, y + dy * s];
      this.line((c) => {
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
      this.shape(back, fur, this.round(x - 48 * s, x + 48 * s, -0.15));
      this.shape(skull, fur, this.round(x - 37 * s, x + 37 * s, -0.3));
      // Rim of light from the window.
      this.line(back, 3 * s, rim, N(0, -0.8));
      this.line(skull, 3 * s, rim2, N(0, -0.8));
      this.shape((c) => c.rect(...p(-17, -96), 34 * s, 16 * s), fur, N(0, 0));
    }
    sleepingCat(x, y, fur, rim, rim2, s) {
      const up = this.sway * 6;
      const p = (dx, dy) => [x + dx * s, y + dy * s];
      this.shadow(x, y, 84 * (s / this.u));
      this.moves(x - 100 * s, y - 76 * s, x + 104 * s, y + 4 * s);
      const back = (c) => {
        c.moveTo(...p(-70, 0));
        c.bezierCurveTo(...p(-84, -40 - up), ...p(-30, -58 - up), ...p(14, -56 - up));
        c.bezierCurveTo(...p(66, -54 - up), ...p(92, -26), ...p(78, 0));
      };
      const skull = (c) => {
        c.moveTo(...p(-86, -4));
        c.bezierCurveTo(...p(-98, -18), ...p(-94, -34), ...p(-86, -42));
        c.lineTo(...p(-88, -62)); c.lineTo(...p(-70, -50));
        c.lineTo(...p(-54, -50)); c.lineTo(...p(-38, -64)); c.lineTo(...p(-36, -42));
        c.bezierCurveTo(...p(-28, -28), ...p(-30, -10), ...p(-40, -2));
      };
      this.shape(back, fur, this.round(x - 80 * s, x + 84 * s, -0.4));
      this.line(back, 3 * s, rim, N(0, -0.8));
      this.shape(skull, fur, this.round(x - 96 * s, x - 30 * s, -0.3));
      this.line(skull, 3 * s, rim2, N(0, -0.8));
      this.line((c) => { c.moveTo(...p(80, -8)); c.bezierCurveTo(...p(70, 4), ...p(10, 2), ...p(-24, -4)); }, 12 * s, fur, N(0, -0.6));
      this.line((c) => { c.moveTo(...p(74, -13)); c.bezierCurveTo(...p(56, -4), ...p(10, -5), ...p(-20, -10)); }, 2.5 * s, rim, N(0, -0.8));
    }

    // A stack of [half width, height, color, how far it sticks out], bottom first.
    // Returns the spot on top, so something can stand there.
    books({ x, y }, stack = [[88, 20, '#7a3f46', 3], [78, 16, '#d8c8a4', -5], [82, 22, '#35606a', 4], [64, 15, '#c4913f', -2]]) {
      const { u } = this;
      this.shadow(x, y, stack[0][0] + 4);
      let by = y;
      for (const [half, h, col, off] of stack) {
        const x0 = x + (off - half) * u;
        this.shape(this.rect(x0, by - h * u, half * 2 * u, h * u), col, N(0, -0.15));
        this.line((c) => { c.moveTo(x0 + 2 * u, by - h * u + 1.5 * u); c.lineTo(x0 + half * 2 * u - 2 * u, by - h * u + 1.5 * u); }, 3 * u, 'rgba(255,240,215,.45)', N(0, -0.9));
        this.shape(this.rect(x0 + 14 * u, by - h * u, 6 * u, h * u), 'rgba(20,12,14,.55)', N(0, 0));
        this.shape(this.rect(x0, by - 2 * u, half * 2 * u, 2.4 * u), '#1d1518', N(0, 0.6, 0.3));
        by -= h * u;
      }
      return { x, y: by };
    }

    // A steaming mug.
    mug({ x, y }, { color = '#e6dfd2', handle = '#d9d2c6', inside = '#4a2c20' } = {}) {
      const { u } = this;
      this.line((c) => c.ellipse(x + 27 * u, y - 21 * u, 13 * u, 12 * u, 0, -1.5, 1.6), 6 * u, handle, N(0.5, -0.2));
      this.shape((c) => { c.moveTo(x - 25 * u, y - 42 * u); c.lineTo(x + 25 * u, y - 42 * u); c.lineTo(x + 21 * u, y); c.lineTo(x - 21 * u, y); }, color, this.round(x - 26 * u, x + 26 * u));
      this.shape((c) => c.ellipse(x, y - 42 * u, 25 * u, 5 * u, 0, 0, TAU), inside, N(0, -0.9));
      this.steam(x, y - 46 * u);
    }
    steam(x, y) { this.L.steam = { x, y }; }

    pencils({ x, y }, { jar = '#5d7f86', colors = ['#d8a441', '#b4483f', '#4f8088'] } = {}) {
      const { u } = this;
      this.shadow(x, y, 26);
      [[-9, -92], [1, -104], [10, -86]].forEach(([dx, dy], i) =>
        this.line((c) => { c.moveTo(x + dx * 0.4 * u, y - 20 * u); c.lineTo(x + dx * 1.7 * u, y + dy * u); }, 5 * u, colors[i], N(-0.4, -0.2)));
      this.shape(this.rect(x - 20 * u, y - 52 * u, 40 * u, 52 * u), jar, this.round(x - 20 * u, x + 20 * u));
    }

    // The desk lamp. Its place comes from the layout, because its light does too.
    lamp({ shade = '#2f8791', rim = '#7cc4c4', arm = '#c89b56', joint = '#e0b768', foot = ['#2f6f78', '#3f8a93'] } = {}) {
      const { L, u } = this;
      const { x, y, elbow, head, angle } = L.lamp;
      this.shadow(x, y, 60);
      this.shape((c) => c.ellipse(x, y, 50 * u, 11 * u, 0, 0, TAU), foot[0], N(0, -0.8));
      this.shape((c) => c.ellipse(x, y - 6 * u, 40 * u, 10 * u, 0, 0, TAU), foot[1], N(-0.2, -0.75));
      this.line((c) => { c.moveTo(x, y - 8 * u); c.lineTo(elbow.x, elbow.y); }, 11 * u, arm, N(-0.55, -0.2));
      this.line((c) => { c.moveTo(x + 13 * u, y - 8 * u); c.lineTo(elbow.x + 13 * u, elbow.y + 8 * u); }, 5 * u, arm, N(-0.4, -0.2));
      this.line((c) => { c.moveTo(elbow.x, elbow.y); c.lineTo(head.x, head.y); }, 11 * u, arm, N(-0.4, 0.4));
      this.shape((c) => c.ellipse(elbow.x, elbow.y, 11 * u, 11 * u, 0, 0, TAU), joint, N(-0.3, -0.3));
      this.both.forEach((c) => { c.save(); c.translate(head.x, head.y); c.rotate(angle); c.scale(1.3, 1.3); });
      this.shape((c) => {
        c.moveTo(-15 * u, -34 * u);
        c.quadraticCurveTo(0, -46 * u, 15 * u, -34 * u);
        c.bezierCurveTo(20 * u, -6 * u, 54 * u, 6 * u, 60 * u, 44 * u);
        c.lineTo(-60 * u, 44 * u);
        c.bezierCurveTo(-54 * u, 6 * u, -20 * u, -6 * u, -15 * u, -34 * u);
      }, shade, this.round(-56 * u, 56 * u, -0.35, 1, angle));
      this.line((c) => { c.moveTo(-60 * u, 44 * u); c.lineTo(60 * u, 44 * u); }, 5 * u, rim, N(0, -0.6));
      this.both.forEach((c) => c.restore());
      L.bulb = { x: head.x - Math.sin(angle) * 64 * u, y: head.y + Math.cos(angle) * 64 * u };
    }
  };
})();
