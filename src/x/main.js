// Watches where you are on X and decides what to show.
(async () => {
  if (window.top !== window || window.__onlyWriter) return;
  window.__onlyWriter = true;
  const OW = window.OnlyWriter;
  const { store, x } = OW;
  const html = document.documentElement;
  const session = {
    get(k, d) { try { return JSON.parse(sessionStorage.getItem(`only-writer:${k}`)) ?? d; } catch { return d; } },
    set(k, v) { try { sessionStorage.setItem(`only-writer:${k}`, JSON.stringify(v)); } catch { /* storage is off */ } },
  };
  try { OW.version = chrome.runtime.getManifest().version; } catch { /* preview */ }

  // Cover the page straight away, before X can draw a feed.
  html.dataset.ow = OW.route(location.pathname).kind === 'system' ? 'off' : 'boot';

  let settings = OW.DEFAULTS;
  try { settings = await store.read(); } catch (e) { html.dataset.ow = 'off'; throw e; }
  const trail = new Set(session.get('trail', []));
  let path = null;
  let here = null;
  let since = 0;       // when we arrived on this page
  let leaving = 0;     // when we started leaving a closed page
  let focused = false;
  let told = false;    // already said the composer is missing
  let phone = session.get('phone', false); // X's phone layout, where the post box has its own page
  let tries = 0;       // times we opened that page without finding the box
  const home = () => (phone ? '/compose/post' : '/home');

  const desk = new OW.Desk({
    go(where) {
      if (where === 'new') return focus();
      if (where === 'break') return free() ? openX() : takeBreak();
      if (where === 'drafts') return x.go('/compose/post/unsent/drafts');
      if (where === 'replies') return x.go('/notifications/mentions');
      if (where === 'messages') return x.go('/messages');
      if (where === 'profile') return settings.handle ? x.go(`/${settings.handle}`) : desk.say("Still finding your profile. Try again in a moment.");
    },
    room(id) { save({ room: id }); desk.setRoom(id); },
    still(yes) { save({ still: yes }); desk.setStill(yes); },
    dark(yes) { save({ dark: yes }); desk.setDark(yes); },
    sound(yes) { save({ sound: yes }); desk.setSound(yes); },
    welcomed() { save({ welcomed: true }); },
    openPost(post) { x.go(/^\d+$/.test(post.id) ? `/${settings.handle}/status/${post.id}` : `/${settings.handle}`); },
  });

  // The shelf
  let shelf = [];
  let shelfOf = '';
  let seen = '';
  let saving = Promise.resolve();
  async function loadShelf() {
    shelfOf = settings.handle;
    shelf = settings.handle ? await store.posts(settings.handle) : [];
    desk.setPosts(shelf);
  }
  // One at a time, so two saves can't overwrite each other.
  const keep = (found, fresh) => {
    const handle = settings.handle;
    if (!handle || !found.length) return;
    saving = saving.then(async () => {
      const after = await store.addPosts(handle, found);
      if (handle !== settings.handle) return;
      const changed = after.length !== shelf.length || after.some((p, i) => p.id !== shelf[i].id || p.text !== shelf[i].text);
      shelf = after;
      if (changed) desk.setPosts(shelf, fresh && shelf.find((p) => p.id === fresh.id));
    }).catch((e) => console.error('OnlyWriter:', e));
  };
  const outbox = new OW.posts.Outbox((post) => {
    keep([post], post);
    if (!wroteToday(post) && here && here.kind === 'desk' && picture(post).length) desk.say("It's on your shelf.", picture(post));
  });
  function gather() {
    if (!settings.handle || !here || !(here.kind === 'desk' || (here.kind === 'open' && here.page === 'profile'))) return;
    const found = OW.posts.visible(settings.handle);
    const key = found.map((p) => p.id).join();
    if (key === seen) return;
    seen = key;
    keep(found);
  }

  // "Write first": X is closed until you've written today, then it's yours. `staying` keeps
  // the desk where it is until you leave it.
  const free = () => settings.first && settings.wroteOn === OW.today();
  let staying = false;
  let typedAt = 0;
  const active = () => settings.on && Date.now() >= settings.breakUntil && (staying || !free());
  function wroteToday(post) {
    if (!settings.first || free()) return false;
    staying = true;
    save({ wroteOn: OW.today() });
    desk.free(true);
    desk.say("You've written today, so X is open.", [['Open X', openX], ...picture(post)], 20000);
    return true;
  }
  function openX() {
    staying = false;
    apply();
    if (phone) x.go('/home');
  }
  const picture = (post) => (post && post.text !== 'Photo or video' ? [['Make a picture', () => desk.picture(post)]] : []);
  const save = (v) => { settings = { ...settings, ...v }; return store.write(v); };
  const mode = (m) => { if (html.dataset.ow !== m) html.dataset.ow = m; };

  async function takeBreak(url) {
    await save({ breakUntil: Date.now() + OW.BREAK_MINUTES * 60e3 });
    if (url && url !== location.pathname) location.assign(url);
    else apply();
  }
  const endBreak = async () => { await save({ breakUntil: 0 }); apply(); };

  function focus() {
    const c = x.composer();
    desk.close();
    if (c) c.textbox.focus();
  }

  function apply() {
    html.toggleAttribute('data-ow-messages', settings.messages);
    desk.messages(settings.messages);
    desk.setStill(settings.still);
    desk.setDark(settings.dark);
    desk.setRoom(settings.room);
    desk.setSound(settings.sound);
    desk.free(free());
    desk.handle = settings.handle;
    const kind = OW.route(location.pathname, { ...settings, trail, phone }).kind;
    if (kind === 'desk' && session.get('stay')) { session.set('stay', null); staying = true; }
    if (kind === 'closed') staying = false;
    if (!active()) {
      here = null;
      x.drop();
      mode('off');
      desk.show('off');
      desk.hush();
      showBreak();
      return;
    }
    const r = OW.route(location.pathname, { ...settings, trail, phone });
    const arrived = !here || here.kind !== r.kind;
    here = r;
    if (r.kind !== 'closed') leaving = 0;

    if (r.kind === 'closed') return leave(r);
    if (r.kind === 'unknown') { mode('boot'); desk.show('off'); return; }
    if (r.kind === 'system') { x.drop(); mode('off'); desk.show('off'); desk.bar(); return; }
    if (r.kind === 'open') {
      x.drop();
      mode('open');
      desk.show('open');
      desk.hush();
      desk.bar('', 'Back to desk', () => x.go(home()));
      return;
    }
    mode('desk');
    desk.bar();
    desk.show('desk');
    if (arrived) { focused = false; told = false; }
    const shut = session.get('shut');
    if (shut) {
      session.set('shut', null);
      desk.say(settings.first ? `${shut.what} opens once you've written something today.` : `${shut.what} is closed while you write.`, [[`Open for ${OW.BREAK_MINUTES} minutes`, () => takeBreak(shut.url)]]);
    }
  }

  // Closed pages send you back to the desk.
  function leave(r) {
    mode('boot');
    desk.show('off');
    if (leaving) return;
    leaving = Date.now();
    const recent = session.get('left', []).filter((t) => Date.now() - t < 10000);
    session.set('left', [...recent, Date.now()]);
    if (recent.length >= 5) { // X keeps sending us back here, so step aside instead of looping
      session.set('left', []);
      save({ breakUntil: Date.now() + OW.BREAK_MINUTES * 60e3 }).then(apply);
      return;
    }
    session.set('shut', { what: r.what, url: location.pathname + location.search });
    if (document.readyState === 'loading') location.replace(home());
    else x.go(home());
  }

  function showBreak() {
    if (!settings.on || OW.route(location.pathname).kind === 'system') return desk.bar();
    const left = Math.max(0, Math.ceil((settings.breakUntil - Date.now()) / 1000));
    if (!left && free()) desk.bar('', 'Back to desk', () => { session.set('stay', true); if (OW.route(location.pathname).kind === 'desk') apply(); else x.go(home()); });
    if (left) desk.bar(`Break ends in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, 'Back to desk', endBreak);
  }

  // On a post, X follows the replies with unrelated posts. Hide from that heading down.
  let moreAt = Infinity;
  function trimPage() {
    if (!here || here.kind !== 'open' || here.page === 'replies' || here.page === 'messages') return;
    const cells = [...document.querySelectorAll('main [data-testid="cellInnerDiv"]')];
    const top = (c) => { const m = (c.style.transform || '').match(/translateY\(([\d.]+)px\)/); return m ? +m[1] : c.offsetTop; };
    if (here.page === 'post') {
      for (const c of cells) if (c.querySelector('h2') && !c.querySelector(x.S.tweet) && top(c) > 0) moreAt = Math.min(moreAt, top(c));
    }
    for (const c of cells) {
      const hide = here.page === 'post' ? top(c) >= moreAt : !c.querySelector(x.S.tweet) && !!c.querySelector('h2, [data-testid="UserCell"], aside');
      if (c.hasAttribute('data-ow-more') !== hide) c.toggleAttribute('data-ow-more', hide);
    }
  }

  function tick() {
    if (location.pathname !== path) {
      const reply = OW.leadsToReply(here, location.pathname);
      if (reply) { trail.add(reply); session.set('trail', [...trail].slice(-50)); }
      path = location.pathname;
      since = Date.now();
      moreAt = Infinity;
      apply();
    }
    if (!phone && x.phone()) { phone = true; session.set('phone', true); apply(); }
    const handle = x.handle();
    if (handle && handle !== settings.handle) { save({ handle }); apply(); }
    if (settings.handle !== shelfOf) loadShelf();
    outbox.check();
    if (!active()) return showBreak();
    if (!here) apply();

    if (here.kind === 'unknown') {
      // Signed out, or X is still loading. Don't leave anyone staring at a blank page.
      if (document.querySelector('[data-testid="loginButton"], a[href="/login"]') || Date.now() - since > 8000) mode('off');
      return;
    }
    if (here.kind === 'closed' && Date.now() - leaving > 2000) { leaving = Date.now(); location.replace(home()); return; }
    trimPage();
    if (!outbox.pending) gather();
    if (here.kind !== 'desk') return;

    const c = x.composer();
    desk.ready(!!c);
    if (c) {
      tries = 0;
      x.lift(c);
      outbox.learn(c.root);
      desk.writing(!!x.textOf(c.textbox));
      if (told) { told = false; desk.hush(); }
      if (!settings.welcomed && !settings.room && !desk.opened) desk.welcome();
      // Writing counts even if you never post it. Wait for a pause before saying so.
      if (settings.first && Date.now() - typedAt > 2500 && x.textOf(c.textbox).length >= OW.ENOUGH) wroteToday();
      if (!focused && !desk.opened) { focused = true; if (document.activeElement === document.body && !document.querySelector(x.S.dialog)) c.textbox.focus(); }
    } else if (phone && location.pathname === '/home' && tries < 3) {
      // After posting, X lands here first. Wait for its button, since a reload would flash.
      if (document.readyState === 'loading') { tries += 1; location.replace(home()); } else if (x.canOpen() || Date.now() - since > 4000) { tries += 1; x.go(home()); }
    } else if (!told && Date.now() - since > 12000) {
      told = true;
      desk.say("Can't find X's post box. X may have changed its page.", [
        ['Reload', () => location.reload()],
        [`Open X for ${OW.BREAK_MINUTES} minutes`, () => takeBreak()],
        ['Copy details', () => navigator.clipboard.writeText(x.report())],
      ], 0);
    }
  }

  let queued = 0;
  const soon = () => { if (!queued) queued = setTimeout(() => { queued = 0; run(); }, 120); };
  function run() {
    try { tick(); } catch (e) {
      if (String(e).includes('Extension context invalidated')) { stop(); return; }
      console.error('OnlyWriter:', e);
    }
  }
  const observer = new MutationObserver(soon);
  const every = setInterval(run, 500);
  function stop() { observer.disconnect(); clearInterval(every); } // the extension was updated under this tab

  // Writing warms the lamp, whether it's typed, dictated or picked. X handles deleting
  // and new lines itself, so those only show up as key presses.
  const wrote = (e) => {
    if (!here || here.kind !== 'desk' || !(e.target instanceof Element) || !e.target.closest(x.S.editable)) return;
    if (e.type === 'keydown' && (e.metaKey || e.ctrlKey || (e.key !== 'Backspace' && e.key !== 'Enter'))) return;
    typedAt = Date.now();
    desk.typed();
    soon();
  };
  for (const type of ['beforeinput', 'keydown', 'paste']) document.addEventListener(type, wrote, true);
  // Posting, by button or by Cmd/Ctrl+Enter.
  document.addEventListener('click', (e) => {
    if (here && here.kind === 'desk' && e.target instanceof Element && e.target.closest(x.S.send)) outbox.pressed(e.target);
  }, true);
  document.addEventListener('keydown', (e) => {
    if (here && here.kind === 'desk' && e.key === 'Enter' && (e.metaKey || e.ctrlKey) && e.target instanceof Element) outbox.pressed(e.target);
  }, true);
  // Videos in the hidden feed would keep playing otherwise.
  document.addEventListener('play', (e) => {
    if (here && here.kind === 'desk' && !e.target.closest('[data-ow-composer], #layers')) e.target.pause();
  }, true);

  store.watch((changes) => {
    let mine = false;
    for (const k of Object.keys(OW.DEFAULTS)) if (changes[k] && settings[k] !== changes[k].newValue) { settings = { ...settings, [k]: changes[k].newValue ?? OW.DEFAULTS[k] }; mine = true; }
    if (changes.wroteOn && mine && here && here.kind === 'desk') staying = true; // you wrote in another tab, so leave this one be
    if (mine) apply();
    const k = settings.handle && changes[store.key(settings.handle)];
    if (k && (k.newValue || []).length < shelf.length) { seen = ''; loadShelf(); } // cleared from the popup
  });
  window.addEventListener('popstate', soon);
  if (window.navigation) window.navigation.addEventListener('currententrychange', soon);
  observer.observe(html, { childList: true, subtree: true });
  run();
})();
