// What the light is doing at any hour. Values between keyframes are blended.
(() => {
  const OW = (window.OnlyWriter = window.OnlyWriter || {});
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

  // sky: top / middle / horizon. amb: light everywhere in the room.
  // win: light coming in through the window. city: share of lit windows.
  const K = [
    { t: 0,    top: '#080d20', mid: '#1a274d', hor: '#56608c', amb: '#2a3054', a: 0.9, win: '#4a5f9e', w: 0.42, sun: '#000000', city: 0.62, rain: 1,    haze: 0.35 },
    { t: 4.8,  top: '#080d20', mid: '#1c2950', hor: '#5a6390', amb: '#2a3054', a: 0.9, win: '#4a5f9e', w: 0.42, sun: '#000000', city: 0.4,  rain: 0.8,  haze: 0.35 },
    { t: 5.8,  top: '#1c2450', mid: '#5a4a78', hor: '#c07a78', amb: '#3a3656', a: 0.8,  win: '#a87a92', w: 0.6,  sun: '#5a2a20', city: 0.34, rain: 0.1,  haze: 0.5 },
    { t: 7,    top: '#5c86c4', mid: '#f2a596', hor: '#ffb878', amb: '#6e6270', a: 0.95, win: '#ffc487', w: 1.15, sun: '#ff9a4a', city: 0.12, rain: 0,    haze: 0.6 },
    { t: 8.6,  top: '#74a8dc', mid: '#f6cda6', hor: '#ffd29a', amb: '#837a72', a: 1.05, win: '#ffdc9c', w: 1.45, sun: '#ffd27a', city: 0.03, rain: 0,    haze: 0.62 },
    { t: 11.5, top: '#3f86cf', mid: '#7db4e4', hor: '#c6e2f2', amb: '#8f979e', a: 1.15, win: '#fff6e2', w: 1.4,  sun: '#fff0c0', city: 0,    rain: 0,    haze: 0.4 },
    { t: 15.5, top: '#3d80c6', mid: '#86b4dc', hor: '#dfe2d6', amb: '#908f90', a: 1.1,  win: '#fff0d0', w: 1.35, sun: '#ffe6a0', city: 0.02, rain: 0,    haze: 0.42 },
    { t: 17.6, top: '#44509a', mid: '#c47088', hor: '#ff9d4c', amb: '#6a5468', a: 0.9,  win: '#ff9c5c', w: 1.05, sun: '#ff7a30', city: 0.22, rain: 0,    haze: 0.6 },
    { t: 18.9, top: '#262a66', mid: '#7c4280', hor: '#e8685a', amb: '#443a60', a: 0.78, win: '#c86a80', w: 0.7,  sun: '#c03a28', city: 0.48, rain: 0,    haze: 0.55 },
    { t: 20.2, top: '#10153a', mid: '#322d60', hor: '#7c5080', amb: '#2f3058', a: 0.85, win: '#6a62a0', w: 0.5,  sun: '#000000', city: 0.7,  rain: 0.25, haze: 0.42 },
    { t: 21.3, top: '#080d20', mid: '#1a274d', hor: '#56608c', amb: '#2a3054', a: 0.9, win: '#4a5f9e', w: 0.42, sun: '#000000', city: 0.72, rain: 1,    haze: 0.35 },
  ].map((k) => ({
    ...k, top: hex(k.top), mid: hex(k.mid), hor: hex(k.hor), sun: hex(k.sun),
    amb: hex(k.amb).map((v) => v * k.a), win: hex(k.win).map((v) => v * k.w),
  }));
  K.push({ ...K[0], t: 24 });

  OW.daylight = function daylight(hour) {
    const t = ((hour % 24) + 24) % 24;
    let i = 0;
    while (i < K.length - 2 && K[i + 1].t <= t) i++;
    const p = K[i];
    const q = K[i + 1];
    let f = (t - p.t) / (q.t - p.t);
    f = f * f * (3 - 2 * f);
    const out = { hour: t };
    for (const key of ['top', 'mid', 'hor', 'amb', 'win', 'sun']) out[key] = p[key].map((v, n) => v + (q[key][n] - v) * f);
    for (const key of ['city', 'rain', 'haze']) out[key] = p[key] + (q[key] - p[key]) * f;
    const day = (t - 6) / 13; // 0 at sunrise, 1 at sunset
    out.sunX = day;
    out.sunY = Math.sin(Math.PI * Math.min(1, Math.max(0, day)));
    return out;
  };

  OW.partOfDay = (h) => (h < 5.4 || h >= 20.6 ? 'Night' : h < 10.5 ? 'Morning' : h < 16.8 ? 'Day' : 'Dusk');
})();
