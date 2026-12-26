// Checks every room without a browser. The messages are written for whoever is making one.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const listed = JSON.parse(read('manifest.json')).content_scripts[0].js.filter((f) => f.startsWith('src/rooms/'));
const files = fs.readdirSync(path.join(root, 'src/rooms')).filter((f) => f.endsWith('.js')).map((f) => `src/rooms/${f}`);

function load(file) {
  const box = vm.createContext({});
  vm.runInContext('var window = globalThis;', box);
  for (const f of ['src/room/paint.js', 'src/room/scene.js', file]) vm.runInContext(read(f), box, { filename: f });
  const { OnlyWriter: OW } = box;
  assert.equal(OW.rooms.size, 1, `${file} should call OnlyWriter.room once`);
  return { OW, room: [...OW.rooms.values()][0] };
}

// Stands in for a canvas. It draws nothing, but notices numbers that would.
function fakeCanvas(where) {
  const check = (what, args) => args.flat().forEach((a) => {
    if (typeof a === 'number') assert.ok(Number.isFinite(a), `${where}: ${what} was given ${a}`);
    if (typeof a === 'string') assert.ok(!/NaN|undefined/.test(a), `${where}: ${what} was given "${a}"`);
  });
  const depth = { now: 0 };
  const known = new Set(['save', 'restore', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'fill', 'stroke', 'clip', 'translate', 'rotate', 'scale', 'fillRect']);
  const ctx = new Proxy({}, {
    get(_, key) {
      if (key === 'createLinearGradient' || key === 'createRadialGradient') return (...a) => { check(key, a); return { addColorStop: (...b) => check('addColorStop', b) }; };
      assert.ok(known.has(key), `${where}: a canvas has no "${String(key)}", or rooms shouldn't use it`);
      return (...a) => { check(key, a); if (key === 'save') depth.now++; if (key === 'restore') depth.now--; };
    },
    set(_, key, value) { check(key, [value]); return true; },
  });
  return { ctx, depth };
}

test('every room file is in manifest.json, and nothing else is', () => {
  assert.deepEqual([...listed].sort(), [...files].sort(), 'src/rooms and the list in manifest.json should match');
  assert.equal(listed[0], 'src/rooms/city-loft.js', 'city-loft should stay first, because the first room is the default');
});

test('the starter room passes too', () => check('tools/room-template.js'));
for (const file of files) test(`${path.basename(file, '.js')} is a working room`, () => check(file, path.basename(file, '.js')));

function check(file, id) {
  // Rooms run on X's page, so they may only draw. People review new rooms as well; this
  // catches mistakes early, and isn't a sandbox.
  const code = read(file).replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const reach = code.match(/\b(window|document|globalThis|self|chrome|browser|navigator|location|history|localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|WebSocket|EventSource|Worker|Image|Audio|import|require|eval|Function|constructor|__proto__|prototype|Reflect|Proxy|setTimeout|setInterval|requestAnimationFrame|postMessage|addEventListener|alert|crypto)\b/);
  assert.equal(reach && reach[0], null, `${file} uses "${reach && reach[0]}". Rooms can only draw with art, view and Math.`);
  assert.doesNotMatch(code, /Math\.random|Date\b/, `${file}: use art.rand() or view.rand(), so the room looks the same every time`);
  assert.doesNotMatch(code, /https?:|\\x|\\u|atob/, `${file}: rooms can't link to or hide anything`);

  const { OW, room } = load(file);
  if (id) {
    assert.equal(room.id, id, `the id should match the file name, ${id}`);
    assert.notEqual(id, OW.NO_ROOM, `${id} is what "No room" is saved as, so pick another name`);
    assert.ok(room.name && room.name.length <= 24, 'name should be 1 to 24 characters, so it fits in the list');
    assert.ok(room.by && room.by.length <= 39, 'by should be your GitHub name');
  }
  assert.equal(typeof room.paint, 'function', 'a room needs a paint function');

  for (const [W, H] of [[1440, 900], [2560, 1440], [1024, 640], [375, 667]]) {
    const where = `${file} at ${W}x${H}`;
    let L;
    for (const sway of [0, 0.5, 1]) {
      L = OW.layout(W, H, room);
      for (const [a, b] of [['winTop', 'winBottom'], ['winBottom', 'sill'], ['deskBack', 'deskFront'], ['deskFront', 'shelfTop'], ['shelfTop', 'shelfBottom']]) assert.ok(L[a] <= L[b], `${where}: ${a} should be above ${b}`);
      const color = fakeCanvas(where);
      const normal = fakeCanvas(where);
      room.paint(new OW.Art(color.ctx, normal.ctx, L, sway), L);
      assert.ok(color.depth.now === 0 && normal.depth.now === 0, `${where}: every save() needs a restore()`);
      assert.ok(L.bulb && Number.isFinite(L.bulb.x + L.bulb.y), `${where}: call art.lamp(), or set L.bulb to where your light is`);
    }
    if (L.moving) {
      const [x0, y0, x1, y1] = L.moving;
      assert.ok(x1 > x0 && y1 > y0, `${where}: art.moves needs left, top, right, bottom`);
      assert.ok((x1 - x0) * (y1 - y0) < W * H * 0.2 || W < 600, `${where}: the moving part should be under a fifth of the window`);
    }
    const { layer } = OW.View.prototype;
    OW.View.prototype.layer = function watched(options) {
      const l = layer.call(this, options);
      const { at } = l;
      l.at = (c, r) => { assert.ok(Number.isFinite(c) && Number.isFinite(r), `${where}: view drew at column ${c}, row ${r}`); return at.call(l, c, r); };
      return l;
    };
    const view = new OW.View(room, Math.ceil(W / 6), Math.ceil(H / 11), L, 6, 11);
    assert.ok(view.layers.every((l) => l.beacons.length || l.on.some(Boolean)), `${where}: one sheet of scenery is empty, so a number in view() is probably wrong`);
    OW.View.prototype.layer = layer;
    assert.ok(view.layers.length <= 10, `${where}: use 10 sheets of scenery at most, so it stays smooth`);
    assert.ok(view.layers.every((l) => l.cols <= view.cols * 4), `${where}: a sheet can be 4 windows wide at most`);
    assert.ok(view.layers.every((l) => Math.abs(l.speed) <= 12), `${where}: speeds above 12 are distracting`);
    for (const time of [0, 7.3, 4000]) view.flatten(time);
    for (const grid of [view.lit, view.glow, view.face, ...(view.flows ? [view.along, view.lane, view.pace, view.heat] : [])]) assert.ok(grid.every(Number.isFinite), `${where}: a light or glow isn't a number`);
    if (view.flows) assert.ok(view.pace.every((p) => Math.abs(p) <= 6), `${where}: a flow faster than 6 is distracting`);
    assert.ok(view.mark.every((m) => m === 0 || (m >= 32 && m < 127)), `${where}: char has to be a plain keyboard character`);
  }

  const wake = OW.layout(1440, 900, room);
  const lights = new OW.View(room, 240, 82, wake, 6, 11).lit.filter((v) => v < 0.5).length;
  assert.ok(lights > 0, `${file}: give the view some lights that writing can switch on`);
  const { SOUNDS } = require('../src/room/sound.js');
  for (const [name, loud] of Object.entries(room.sound || {})) {
    assert.ok(SOUNDS.includes(name), `${file}: there's no sound called "${name}". Pick from ${SOUNDS.join(', ')}`);
    assert.ok(loud >= 0 && loud <= 1, `${file}: ${name} should be from 0 (silent) to 1`);
  }
  if (room.sway) for (let t = 0; t < 60; t += 0.25) { const v = room.sway(t); assert.ok(v >= -0.001 && v <= 1.001, `${file}: sway(${t}) should stay between 0 and 1, but was ${v}`); }
}
