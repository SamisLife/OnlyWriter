const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { SOUNDS, soundLoop } = require('../src/room/sound.js');

test('every sound loops cleanly at the same loudness', () => {
  for (const name of SOUNDS) {
    const loop = soundLoop(name, 8000);
    assert.equal(loop.length, 72000);
    let sum = 0;
    for (const v of loop) { assert.ok(Number.isFinite(v) && Math.abs(v) <= 0.95, name); sum += v * v; }
    const level = Math.sqrt(sum / loop.length);
    assert.ok(level > 0.08 && level < 0.12, `${name} came out at ${level}`);
  }
});

const box = vm.createContext({});
vm.runInContext('var window = globalThis;', box);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/room/picture.js'), 'utf8'), box);
const wrap = (text, width) => [...box.OnlyWriter.wrap(text, width, (t) => Array.from(t).length)];

test('words on a picture wrap between words and keep your own line breaks', () => {
  assert.deepEqual(wrap('one two three', 8), ['one two', 'three']);
  assert.deepEqual(wrap('one\n\ntwo', 8), ['one', '', 'two']);
});
test('links and languages without spaces still fit', () => {
  assert.deepEqual(wrap('see abcdefghij ok', 4), ['see', 'abcd', 'efgh', 'ij', 'ok']);
  assert.deepEqual(wrap('夜の列車は静か', 3), ['夜の列', '車は静', 'か']);
  assert.deepEqual(wrap('🌞🌞🌞', 1), ['🌞', '🌞', '🌞']);
});
