// Turns brightness patterns into characters.
// Each cell is split into 2x3 regions, and we pick the character whose ink
// best matches those six regions, so edges and curves stay sharp.
(() => {
  const OW = (window.OnlyWriter = window.OnlyWriter || {});
  const CHARS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));
  const ATLAS_COLS = 16;
  const ATLAS_ROWS = 6;

  OW.buildGlyphs = function buildGlyphs(cellW, cellH) {
    const atlas = document.createElement('canvas');
    atlas.width = ATLAS_COLS * cellW;
    atlas.height = ATLAS_ROWS * cellH;
    const ctx = atlas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${(cellW / 0.6).toFixed(2)}px "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace`;
    CHARS.forEach((ch, i) => {
      const x = (i % ATLAS_COLS) * cellW;
      const y = Math.floor(i / ATLAS_COLS) * cellH;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, cellW, cellH);
      ctx.clip();
      ctx.fillText(ch, x + cellW / 2, y + cellH / 2 + cellH * 0.03);
      ctx.restore();
    });

    const img = ctx.getImageData(0, 0, atlas.width, atlas.height).data;
    const vecs = new Float32Array(95 * 6);
    let max = 0;
    for (let g = 0; g < 95; g++) {
      const gx = (g % ATLAS_COLS) * cellW;
      const gy = Math.floor(g / ATLAS_COLS) * cellH;
      const count = new Float32Array(6);
      for (let y = 0; y < cellH; y++) {
        for (let x = 0; x < cellW; x++) {
          const k = Math.min(2, Math.floor((y / cellH) * 3)) * 2 + (x < cellW / 2 ? 0 : 1);
          vecs[g * 6 + k] += img[((gy + y) * atlas.width + gx + x) * 4 + 3] / 255;
          count[k]++;
        }
      }
      for (let k = 0; k < 6; k++) {
        vecs[g * 6 + k] /= count[k];
        max = Math.max(max, vecs[g * 6 + k]);
      }
    }
    for (let i = 0; i < vecs.length; i++) vecs[i] = Math.min(1, vecs[i] / (max * 0.86));

    // Six regions at 8 levels each, solved on first use.
    const cache = new Uint8Array(1 << 18).fill(255);
    const want = new Float32Array(6);
    function solve(key) {
      for (let k = 0; k < 6; k++) want[k] = ((key >> (k * 3)) & 7) / 7;
      let best = 0;
      let bestD = Infinity;
      for (let g = 0; g < 95; g++) {
        let d = 0;
        for (let k = 0; k < 6; k++) {
          const e = vecs[g * 6 + k] - want[k];
          d += e * e;
        }
        if (d < bestD) { bestD = d; best = g; }
      }
      return (cache[key] = best);
    }

    // Flat areas use a calm ramp instead, ordered by how much ink each one has.
    const density = (g) => { let d = 0; for (let k = 0; k < 6; k++) d += vecs[g * 6 + k]; return d / 6; };
    const steps = Array.from(" .,:;-~=+*coxzXOZ%&#8@").map((ch) => ({ g: ch.charCodeAt(0) - 32, d: 0 }));
    steps.forEach((s) => { s.d = density(s.g); });
    steps.sort((a, b) => a.d - b.d);
    const full = steps[steps.length - 1].d;
    const ramp = Uint8Array.from({ length: 64 }, (_, i) => {
      const want = (i / 63) * full;
      return steps.reduce((m, s) => (Math.abs(s.d - want) < Math.abs(m.d - want) ? s : m)).g;
    });

    return {
      flat: (v) => ramp[Math.max(0, Math.min(63, Math.round(v * 63)))],
      atlas, cellW, cellH, atlasCols: ATLAS_COLS,
      pick(key) {
        const g = cache[key];
        return g === 255 ? solve(key) : g;
      },
      code: (ch) => {
        const c = ch.charCodeAt(0) - 32;
        return c >= 0 && c < 95 ? c : 0;
      },
    };
  };
})();
