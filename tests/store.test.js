const test = require('node:test');
const assert = require('node:assert');
const { mergePosts, today } = require('../src/x/store.js');
const p = (id, text, date) => ({ id, text, date });

test('keeps posts in order and never twice', () => {
  const a = mergePosts([], [p('2', 'b', 200), p('1', 'a', 100)]);
  assert.deepEqual(a.map((q) => q.id), ['1', '2']);
  assert.equal(mergePosts(a, [p('1', 'a', 100)]), a);
});
test('a just-sent post takes its real id once X shows it', () => {
  const a = mergePosts([], [p('new-1000', 'Hello there', 1000)]);
  const b = mergePosts(a, [p('77', 'Hello  there', 3000)]);
  assert.deepEqual(b.map((q) => q.id), ['77']);
  assert.equal(mergePosts(b, [p('new-1000', 'Hello there', 1000)]), b);
});
test('links X shortens do not stop a match', () => {
  const b = mergePosts([p('new-1', 'Read this https://example.com/a/long/path today', 1000)], [p('8', 'Read this example.com/a/long… today', 2000)]);
  assert.equal(b.length, 1);
});
test('the same words on another day are another post', () => {
  assert.equal(mergePosts([p('1', 'gm', 0)], [p('new-9', 'gm', 864e5)]).length, 2);
  assert.equal(mergePosts([p('1', 'gm', 0)], [p('2', 'gm', 60e3)]).length, 2);
});
test('a shortened copy never replaces the full text', () => {
  const a = [p('1', 'the whole thing', 0)];
  assert.equal(mergePosts(a, [p('1', 'the whole', 0)]), a);
});
test('the shelf stops growing at 5000', () => {
  const a = mergePosts([], Array.from({ length: 5100 }, (_, i) => p(String(i + 1), `t${i}`, i)));
  assert.equal(a.length, 5000);
  assert.equal(a[4999].id, '5100');
});
test('a day starts at 4 in the morning', () => {
  assert.equal(today(new Date(2026, 11, 24, 23, 50)), '2026-12-24');
  assert.equal(today(new Date(2026, 11, 25, 3, 59)), '2026-12-24');
  assert.equal(today(new Date(2026, 11, 25, 4, 1)), '2026-12-25');
});
