const test = require('node:test');
const assert = require('node:assert');
const { route, leadsToReply } = require('../src/x/routes.js');
const me = { handle: 'Maker', messages: false, trail: new Set(['55']) };
const kind = (p, ctx = me) => route(p, ctx).kind;

test('writing happens on the desk', () => {
  for (const p of ['/home', '/compose/post', '/compose/post/unsent/drafts']) assert.equal(kind(p), 'desk', p);
});
test('on phones, drafts and other post pages are open', () => {
  const phone = { ...me, phone: true };
  assert.equal(kind('/compose/post', phone), 'desk');
  assert.equal(kind('/compose/post/unsent/drafts', phone), 'open');
});
test('feeds are closed', () => {
  for (const p of ['/explore', '/explore/tabs/trending', '/search', '/notifications', '/jobs', '/i/grok', '/i/bookmarks', '/i/trending/1', '/i/lists/3', '/i/jf/stories/home', '/hashtag/x']) assert.equal(kind(p), 'closed', p);
});
test('other people are closed', () => {
  for (const p of ['/stranger', '/stranger/with_replies', '/stranger/status/1']) assert.equal(kind(p), 'closed', p);
});
test('your own pages are open, whatever the capitals', () => {
  for (const p of ['/maker', '/MAKER', '/maker/with_replies', '/maker/status/9', '/i/status/9', '/i/web/status/9', '/notifications/mentions']) assert.equal(kind(p), 'open', p);
  assert.equal(kind('/maker/likes'), 'closed');
});
test('sign-in, settings and sharing are never touched', () => {
  for (const p of ['/', '/login', '/logout', '/i/flow/login', '/i/jf/onboarding/web', '/i/oauth2/authorize', '/settings/account', '/account/access', '/intent/post', '/i/premium_sign_up']) assert.equal(kind(p), 'system', p);
});
test('messages follow the setting', () => {
  assert.equal(kind('/messages/1'), 'closed');
  assert.equal(kind('/messages/1', { ...me, messages: true }), 'open');
  assert.equal(kind('/i/chat', { ...me, messages: true }), 'open');
});
test('someone pages wait until we know who you are', () => {
  assert.equal(kind('/stranger', {}), 'unknown');
  assert.equal(kind('/home', {}), 'desk');
});
test('a reply to you can be opened, but not posts beyond it', () => {
  assert.equal(leadsToReply(route('/notifications/mentions', me), '/friend/status/77'), '77');
  assert.equal(leadsToReply(route('/maker/status/9', me), '/friend/status/77'), '77');
  assert.equal(leadsToReply(route('/friend/status/55', me), '/other/status/88'), null);
  assert.equal(leadsToReply(route('/maker', me), '/friend/status/77'), null);
  assert.equal(kind('/friend/status/55'), 'open');
});
