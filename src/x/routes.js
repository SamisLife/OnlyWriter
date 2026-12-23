// Decides what each X address is allowed to be. No page access in here, so it can be tested on its own.
//
//   desk    the writing room
//   open    shown as X made it, minus the sidebars (your profile, your posts, replies to you)
//   closed  feeds and other people's pages
//   system  sign-in, settings and anything else that must never be touched
((root) => {
  const OW = (root.OnlyWriter = root.OnlyWriter || {});

  const SYSTEM = new Set(['login', 'logout', 'account', 'settings', 'signup', 'oauth', 'tos', 'privacy', 'intent', 'share', 'download', 'about', 'personalization', 'teams', 'access']);
  const CLOSED = new Set(['explore', 'search', 'notifications', 'jobs', 'communities', 'lists', 'bookmarks', 'topics', 'hashtag', 'moments', 'who_to_follow', 'connect_people', 'follower_requests', 'news']);
  // Under /i/ only known feeds are closed. Sign-in, payments and the rest live there too.
  const CLOSED_I = new Set(['grok', 'trending', 'trends', 'events', 'topics', 'lists', 'communities', 'spaces', 'broadcasts', 'bookmarks', 'connect_people', 'related_users', 'timeline', 'moments', 'news', 'birdwatch', 'communitynotes']);
  const OWN_CLOSED = new Set(['likes', 'lists', 'topics', 'communities']);

  // ctx: { handle, messages, trail, phone } where trail is a Set of post ids reached from a reply to you.
  OW.route = function route(pathname, ctx = {}) {
    const parts = pathname.split('/').filter(Boolean);
    const a = (parts[0] || '').toLowerCase();
    const b = (parts[1] || '').toLowerCase();
    const c = (parts[2] || '').toLowerCase();
    const me = (ctx.handle || '').toLowerCase();

    if (!a) return { kind: 'system' };
    if (a === 'home') return { kind: 'desk' };
    // On phones, drafts and the photo editor are pages of their own instead of pop-ups.
    if (a === 'compose') return ctx.phone && c ? { kind: 'open', page: 'compose' } : { kind: 'desk' };
    if (a === 'notifications' && b === 'mentions') return { kind: 'open', page: 'replies' };
    if (a === 'messages' || (a === 'i' && b === 'chat')) return ctx.messages ? { kind: 'open', page: 'messages' } : { kind: 'closed', what: 'Messages' };
    if (a === 'i') {
      if (b === 'status' || (b === 'web' && c === 'status')) return { kind: 'open', page: 'post', id: b === 'status' ? parts[2] : parts[3] };
      if (CLOSED_I.has(b) || (b === 'jf' && c === 'stories')) return { kind: 'closed', what: 'That page' };
      return { kind: 'system' };
    }
    if (SYSTEM.has(a)) return { kind: 'system' };
    if (CLOSED.has(a)) return { kind: 'closed', what: a === 'explore' || a === 'search' || a === 'notifications' ? a[0].toUpperCase() + a.slice(1) : 'That page' };

    // What's left is /someone or /someone/status/123
    const id = b === 'status' ? parts[2] : undefined;
    if (!me) return { kind: 'unknown', id };
    if (a === me) {
      if (OWN_CLOSED.has(b)) return { kind: 'closed', what: 'That page' };
      if (id) return { kind: 'open', page: 'post', own: true, id };
      return { kind: 'open', page: b ? 'profile-tab' : 'profile', own: true };
    }
    if (id && ctx.trail && ctx.trail.has(id)) return { kind: 'open', page: 'post', id };
    return { kind: 'closed', what: id ? 'That post' : `@${parts[0]}` };
  };

  // Opening someone's post is fine when you got there from a reply to you.
  OW.leadsToReply = (from, pathname) => {
    if (!from || from.kind !== 'open' || !(from.page === 'replies' || (from.page === 'post' && from.own))) return null;
    const m = pathname.match(/^\/[^/]+\/status\/(\d+)/);
    return m ? m[1] : null;
  };

  if (typeof module !== 'undefined') module.exports = OW;
})(typeof window === 'undefined' ? globalThis : window);
