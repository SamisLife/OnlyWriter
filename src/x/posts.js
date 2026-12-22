// Fills the shelf from what's already on your screen: posts as you send them,
// and your own posts when X shows them on your profile. It never asks X for anything.
(() => {
  const OW = (window.OnlyWriter = window.OnlyWriter || {});
  const { S, textOf } = OW.x;

  // Your posts among whatever is on the page.
  function visible(handle) {
    const me = handle.toLowerCase();
    const found = [];
    document.querySelectorAll(S.tweet).forEach((el) => {
      const time = el.querySelector('a[href*="/status/"] time');
      const m = time && time.closest('a').getAttribute('href').match(/^\/([^/]+)\/status\/(\d+)/);
      if (!m || m[1].toLowerCase() !== me) return;
      const body = el.querySelector('[data-testid="tweetText"]');
      // A quoted post has its own text further down. Only take text that comes before it.
      const quote = [...el.querySelectorAll('[role="link"]')].find((q) => q.querySelector('time'));
      const own = body && !(quote && quote.contains(body)) ? textOf(body) : '';
      found.push({ id: m[2], text: own || 'Photo or video', date: Date.parse(time.getAttribute('datetime')) || Date.now() });
    });
    return found;
  }

  // Follows one press of the Post button until X says it went out.
  class Outbox {
    constructor(onSent) { this.onSent = onSent; this.label = ''; this.pending = null; this.links = new Set(); }

    // Remembers what the button normally says, so "Schedule" isn't mistaken for a post.
    learn(root) {
      const b = root.querySelector(S.send);
      if (b && !this.label) this.label = b.textContent.trim();
    }

    // Links already showing belong to an earlier post.
    toastLinks() { return [...document.querySelectorAll(`${S.toast} a[href*="/status/"]`)].map((a) => a.getAttribute('href')); }

    pressed(from) {
      const dialog = from.closest(S.dialog);
      if (dialog && dialog.querySelector(S.tweet)) return; // a reply, not a post
      const scope = dialog || from.closest('[data-ow-composer]');
      if (!scope) return;
      const button = scope.querySelector(S.send);
      if (button && (button.disabled || button.getAttribute('aria-disabled') === 'true')) return;
      const box = scope.querySelector('[contenteditable="true"]');
      const text = box ? textOf(box) : '';
      const media = !!scope.querySelector('[data-testid="attachments"]');
      if (!text && !media) return;
      this.links = new Set(this.toastLinks());
      this.pending = { text: text || 'Photo or video', at: Date.now(), box, scheduled: !!(this.label && button && !dialog && button.textContent.trim() !== this.label) };
    }

    check() {
      const p = this.pending;
      if (!p) return;
      const href = this.toastLinks().find((h) => !this.links.has(h));
      if (href) {
        const id = href.match(/\/status\/(\d+)/);
        this.pending = null;
        this.onSent({ id: id ? id[1] : `new-${p.at}`, text: p.text, date: p.at });
        return;
      }
      const age = Date.now() - p.at;
      // No link this time, but the box was emptied, so it went out. Its real id
      // is filled in when the post is next seen on your profile.
      const emptied = !p.box || !p.box.isConnected || !textOf(p.box);
      if (age > 4000 && emptied) {
        this.pending = null;
        if (!p.scheduled) this.onSent({ id: `new-${p.at}`, text: p.text, date: p.at });
      } else if (age > 60000) this.pending = null; // it failed, or was kept to edit
    }
  }

  OW.posts = { visible, Outbox };
})();
