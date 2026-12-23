const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));

test('one manifest serves Chrome and Firefox', () => {
  assert.equal(manifest.manifest_version, 3);
  const gecko = manifest.browser_specific_settings && manifest.browser_specific_settings.gecko;
  assert.ok(gecko && /^[^@\s]+@[^@\s]+$/.test(gecko.id), 'Firefox needs an add-on id');
  // Before 153, content scripts can't set adoptedStyleSheets, and X is left blank.
  assert.ok(parseInt(gecko.strict_min_version, 10) >= 153, 'Firefox has to be 153 or newer');
  assert.ok(parseInt(manifest.browser_specific_settings.gecko_android.strict_min_version, 10) >= 153, 'the same goes for Android');
  assert.deepEqual(gecko.data_collection_permissions, { required: ['none'] }, 'OnlyWriter collects nothing');
});

test('every file the manifest names exists', () => {
  const named = [
    ...Object.values(manifest.icons),
    manifest.action.default_popup,
    ...Object.values(manifest.action.default_icon),
    ...manifest.content_scripts.flatMap((c) => [...c.js, ...(c.css || [])]),
  ];
  for (const f of named) assert.ok(fs.existsSync(path.join(root, f)), f);
});

test('x.com and twitter.com are the only sites', () => {
  const sites = ['https://x.com/*', 'https://twitter.com/*'];
  assert.deepEqual(manifest.host_permissions, sites);
  for (const c of manifest.content_scripts) assert.deepEqual(c.matches, sites);
  assert.deepEqual(manifest.permissions, ['storage']);
});
