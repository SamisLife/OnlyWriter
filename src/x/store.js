// Everything OnlyWriter remembers. It stays in this browser and is never sent anywhere.
((root) => {
  const OW = (root.OnlyWriter = root.OnlyWriter || {});
  const LIMIT = 5000;
  OW.DEFAULTS = { on: true, messages: false, breakUntil: 0, handle: '', room: '', still: false, dark: false, sound: false, welcomed: false, first: false, wroteOn: '' };
  OW.BREAK_MINUTES = 10;

  // With "Write first", X opens once you've posted, or written this much without posting.
  OW.ENOUGH = 100;
  // Which day it is, as 2026-12-24. Days start at 4 in the morning, so a late night counts as one.
  OW.today = (now = Date.now()) => { const d = new Date(now - 4 * 36e5); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); };

  const tidy = (t) => t.replace(/https?:\/\/\S+|\S+\.\S+\/\S*…?/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

  // Adds posts to a shelf, oldest first. A post saved the moment you sent it has a
  // temporary id, and is swapped for the real one when X shows it to us.
  OW.mergePosts = function mergePosts(shelf, found) {
    const out = shelf.slice();
    let changed = false;
    for (const p of found) {
      if (!p || !p.id || !p.text) continue;
      const same = out.findIndex((q) => q.id === p.id);
      if (same >= 0) {
        if (out[same].text !== p.text && p.text.length > out[same].text.length) { out[same] = { ...out[same], text: p.text }; changed = true; }
        continue;
      }
      const isNew = p.id.startsWith('new-');
      const twin = out.findIndex((q) => q.id.startsWith('new-') !== isNew && tidy(q.text) === tidy(p.text) && Math.abs(q.date - p.date) < 10 * 60e3);
      if (twin >= 0) {
        if (!isNew) { out[twin] = p; changed = true; }
        continue;
      }
      out.push(p);
      changed = true;
    }
    if (!changed) return shelf;
    return out.sort((x, y) => x.date - y.date).slice(-LIMIT);
  };

  OW.store = {
    async read() { return { ...OW.DEFAULTS, ...(await chrome.storage.local.get(Object.keys(OW.DEFAULTS))) }; },
    write: (values) => chrome.storage.local.set(values),
    key: (handle) => `posts:${handle.toLowerCase()}`,
    async posts(handle) { const k = this.key(handle); return (await chrome.storage.local.get(k))[k] || []; },
    async addPosts(handle, found) {
      const before = await this.posts(handle);
      const after = OW.mergePosts(before, found);
      if (after !== before) await chrome.storage.local.set({ [this.key(handle)]: after });
      return after;
    },
    watch: (fn) => chrome.storage.onChanged.addListener((changes, area) => { if (area === 'local') fn(changes); }),
  };

  if (typeof module !== 'undefined') module.exports = OW;
})(typeof window === 'undefined' ? globalThis : window);
