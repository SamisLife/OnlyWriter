// Everything OnlyWriter draws itself: the room, the sidebar, the shelf labels and messages.
// It lives in a shadow root, so X's styles and ours can't affect each other.
(() => {
  const OW = (window.OnlyWriter = window.OnlyWriter || {});

  const GUIDE = 'https://github.com/SamisLife/OnlyWriter/blob/main/CONTRIBUTING.md#add-a-room';

  const CSS = `
  :host { --lamp: 0; --ink: #f3efe9; --soft: #b3b3b5; --line: rgb(255 255 255 / .11); --mono: "SF Mono", ui-monospace, Menlo, Consolas, monospace;
    color: var(--ink); color-scheme: dark; font: 15px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  * { box-sizing: border-box; }
  button { font: inherit; color: inherit; cursor: pointer; border: 0; background: none; padding: 0; }
  :focus-visible { outline: 2px solid #ffc27a; outline-offset: 2px; }
  [hidden] { display: none !important; }
  .glass { background: rgb(14 14 15 / .74); border: 1px solid var(--line); backdrop-filter: blur(16px); }
  canvas { position: fixed; inset: 0; width: 100%; height: 100%; display: block; background: #0a0a0b; }

  nav { position: fixed; left: 16px; top: 16px; width: 248px; height: min(calc(66vh - 16px), 640px); padding: 8px; border-radius: 14px; display: flex; flex-direction: column; transition: transform .6s cubic-bezier(.3,.8,.2,1), opacity .4s, visibility .6s; }
  .tucked nav { transform: translateX(calc(-100% - 32px)); opacity: 0; visibility: hidden; }
  nav header { display: flex; justify-content: space-between; align-items: center; padding: 6px 4px 10px 10px; }
  nav strong { font: 600 14px var(--mono); }
  .small { font-size: 13px; color: var(--soft); padding: 4px 8px; border-radius: 7px; }
  .small:hover { color: var(--ink); background: rgb(255 255 255 / .08); }
  ul, ol { list-style: none; margin: 0; padding: 0; }
  li button { width: 100%; text-align: left; padding: 7px 10px; border-radius: 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  li button:hover { background: rgb(255 255 255 / .08); }
  li button.here { background: rgb(255 255 255 / .1); }
  i { font: 500 14px var(--mono); color: color-mix(in oklab, #ffbf70 calc(var(--lamp) * 100%), #98989b); display: inline-block; width: 22px; }
  h2 { font-size: 13px; font-weight: 500; color: var(--soft); margin: 16px 10px 6px; }
  ol { overflow-y: auto; flex: 1; min-height: 0; scrollbar-width: none; mask-image: linear-gradient(#000 calc(100% - 24px), transparent); padding-bottom: 20px; }
  ol button { font-size: 14px; color: #d6d6d8; }
  .empty { margin: 0 10px; font-size: 14px; color: var(--soft); flex: 1; }
  nav footer { padding-top: 6px; border-top: 1px solid var(--line); }
  nav footer button { width: 100%; text-align: left; padding: 7px 10px; }
  .rooms { display: none; }
  .picking > :not(.rooms) { display: none; }
  .picking .rooms { display: flex; flex-direction: column; flex: 1; min-height: 0; }
  .rooms ul { overflow-y: auto; flex: 1; min-height: 0; scrollbar-width: thin; }
  .rooms li button { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .rooms li span { font-size: 13px; color: var(--soft); overflow: hidden; text-overflow: ellipsis; }
  .rooms a { display: block; margin-top: 8px; padding: 10px; border-top: 1px solid var(--line); font-size: 14px; color: var(--ink); text-underline-offset: 3px; }
  .flips { margin-top: 8px; padding: 4px 0; border-top: 1px solid var(--line); }
  .flips label { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 7px 10px; font-size: 14px; cursor: pointer; }
  .rooms .flips + a { margin-top: 0; }
  .flips input { appearance: none; flex: none; width: 36px; height: 21px; margin: 0; border-radius: 99px; background: #47474b; position: relative; cursor: pointer; transition: background .2s; }
  .flips input::after { content: ""; position: absolute; left: 3px; top: 3px; width: 15px; height: 15px; border-radius: 50%; background: #f3efe9; transition: transform .2s; }
  .flips input:checked { background: #d98f3c; }
  .flips input:checked::after { transform: translateX(15px); }
  .menu { position: fixed; left: 16px; top: 16px; padding: 8px 14px; border-radius: 10px; font-size: 14px; opacity: 0; visibility: hidden; transition: opacity .4s .2s, visibility .4s; }
  .tucked .menu { opacity: 1; visibility: visible; }

  h1 { position: fixed; left: 50%; bottom: calc(67vh + 16px); transform: translateX(-50%); white-space: nowrap; font: 500 22px/1.3 var(--mono); letter-spacing: -.02em; margin: 0; padding: 6px 14px; border-radius: 9px; background: rgb(14 14 15 / .62); transition: opacity .5s; }
  .writing h1, .waiting h1 { opacity: 0; }

  h2 { display: flex; justify-content: space-between; align-items: baseline; }
  h2 .small { margin: -4px -8px; }

  /* Windows that take the place of the post box. */
  .sheet { position: fixed; left: 50%; transform: translateX(-50%); border-radius: 16px; padding: 18px; background: rgb(14 14 15 / .92); }
  .sheet header { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .sheet h3 { font: 500 18px/1.3 var(--mono); letter-spacing: -.02em; margin: 0; }
  .sheet p { margin: 6px 0 0; font-size: 14px; color: var(--soft); }
  .key { font-size: 14px; padding: 8px 14px; border-radius: 9px; background: rgb(255 255 255 / .1); }
  .key:hover { background: rgb(255 255 255 / .18); }
  .key.main { background: #ffbf70; color: #20140a; font-weight: 600; }
  .key.main:hover { background: #ffcf94; }
  .keys { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
  .sheeted h1 { opacity: 0; }
  .sheeted nav, .sheeted .menu { visibility: hidden; transition: none; }

  .welcome { top: 27vh; width: min(620px, calc(100vw - 32px)); }
  .welcome ul { display: flex; flex-wrap: wrap; gap: 6px; margin: 14px 0 4px; }
  .welcome li { flex: 1 1 160px; }
  .welcome li button { padding: 11px 12px; background: rgb(255 255 255 / .06); border: 1px solid transparent; }
  .welcome li button.here { background: rgb(255 191 112 / .14); border-color: rgb(255 191 112 / .6); }
  .welcome li span { display: none; }
  .welcome .flips { margin: 8px -10px 10px; border: 0; }

  .picture { top: 50%; transform: translate(-50%, -50%); width: min(900px, calc(100vw - 32px), calc((100vh - 170px) * 1.78)); }
  .picture canvas { position: static; height: auto; aspect-ratio: 16 / 9; margin: 14px 0; border-radius: 9px; }

  .archive { top: 5vh; bottom: 5vh; width: min(720px, calc(100vw - 32px)); display: flex; flex-direction: column; }
  .archive input { width: 100%; margin: 14px 0 0; padding: 10px 14px; border: 1px solid var(--line); border-radius: 9px; background: rgb(255 255 255 / .06); color: inherit; font: inherit; }
  .archive input::placeholder { color: var(--soft); opacity: 1; }
  .archive .found { flex: 1; min-height: 0; overflow-y: auto; margin: 6px -10px -8px; scrollbar-width: thin; overscroll-behavior: contain; }
  .archive h4 { font: 500 13px var(--mono); color: var(--soft); margin: 18px 10px 4px; }
  .archive .post { display: flex; align-items: flex-start; gap: 4px; border-radius: 8px; }
  .archive .post:hover { background: rgb(255 255 255 / .06); }
  .archive .open { flex: 1; min-width: 0; text-align: left; padding: 8px 10px; overflow-wrap: anywhere; white-space: pre-line; }
  .archive .open time { display: block; margin-top: 2px; font-size: 13px; color: var(--soft); }
  .archive .post .small { margin: 5px 6px 0 0; }
  .archive .older { margin: 12px 10px; }

  .tip { position: fixed; width: 260px; padding: 11px 13px; border-radius: 10px; pointer-events: none; transform: translate(-50%, calc(-100% - 10px)); background: rgb(14 14 15 / .92); }
  .tip p { margin: 0 0 4px; font-size: 14px; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }
  .tip time { font-size: 13px; color: var(--soft); }

  .note { position: fixed; left: 50%; bottom: calc(19.5vh + 14px); transform: translateX(-50%); width: max-content; max-width: min(680px, calc(100vw - 32px)); display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; padding: 10px 10px 10px 16px; border-radius: 12px; font-size: 14px; background: rgb(14 14 15 / .92); pointer-events: auto; }
  .note span { flex: 1 1 auto; }
  .note button, .pill button { font-size: 14px; padding: 6px 12px; border-radius: 8px; background: rgb(255 255 255 / .1); }
  .note button:hover, .pill button:hover { background: rgb(255 255 255 / .18); }
  .pill { position: fixed; left: 16px; top: 16px; padding: 7px 7px 7px 14px; border-radius: 12px; display: flex; align-items: center; gap: 12px; font-size: 14px; pointer-events: auto; background: rgb(14 14 15 / .94); color: var(--ink); }
  .pill.plain { padding: 7px; }
  .pill output { font: 13px var(--mono); }

  .room { display: none; }
  .desk .room { display: block; }
  /* No room: the canvas stays, unseen, so clicking beside the menu still closes it. */
  .bare .room { position: fixed; inset: 0; background: #000; }
  .bare canvas { opacity: 0; }
  .bare .flips { display: none; }
  .bare h1 { background: none; }
  .desk .pill { display: none; }
  @media (max-height: 560px) { h1 { display: none; } }
  @media (max-width: 1180px) { .all:not(.tucked) h1 { opacity: 0; } }
  /* Phones: sit higher, clear of the keyboard, with room for thumbs. Keep 15vh in step with page.css. */
  @media (max-width: 600px) {
    h1 { bottom: auto; top: calc(15vh - 12px); transform: translate(-50%, -100%); font-size: 20px; }
    .pill { top: auto; bottom: 16px; }
    li button { padding: 11px 10px; }
    .menu, .small { padding: 11px 14px; }
    nav { height: min(calc(100vh - 32px), 560px); }
  }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }`;

  const FLIPS = `<div class="flips">
            <label><span>Pause animations</span><input type="checkbox" role="switch" data-flip="still"></label>
            <label><span>Keep lamp off</span><input type="checkbox" role="switch" data-flip="dark"></label>
            <label><span>Sound</span><input type="checkbox" role="switch" data-flip="sound"></label>
          </div>`;

  const HTML = `
  <div class="all tucked waiting">
    <div class="room">
      <canvas aria-hidden="true"></canvas>
      <h1>What do you want to say?</h1>
      <button class="menu glass" type="button">Menu</button>
      <nav class="glass" aria-label="OnlyWriter">
        <header><strong>OnlyWriter</strong><button class="small tuck" type="button">Hide</button></header>
        <ul>
          <li><button type="button" class="here" data-go="new"><i aria-hidden="true">+</i>New post</button></li>
          <li><button type="button" data-go="drafts"><i aria-hidden="true">#</i>Drafts</button></li>
          <li><button type="button" data-go="replies"><i aria-hidden="true">&gt;</i>Replies</button></li>
          <li hidden><button type="button" data-go="messages"><i aria-hidden="true">~</i>Messages</button></li>
          <li><button type="button" data-go="profile"><i aria-hidden="true">@</i>My profile</button></li>
          <li><button type="button" class="pick"><i aria-hidden="true">%</i>Change room</button></li>
        </ul>
        <h2>On the shelf<button class="small all-posts" type="button" hidden>See all</button></h2>
        <p class="empty">Your posts will line up here as you write them. Open My profile once to bring in recent ones.</p>
        <ol hidden></ol>
        <footer><button class="small" type="button" data-go="break">Take a ${OW.BREAK_MINUTES}-minute break</button></footer>
        <div class="rooms">
          <header><strong>Rooms</strong><button class="small back" type="button">Back</button></header>
          <ul></ul>
          ${FLIPS}
          <a href="${GUIDE}" target="_blank" rel="noopener">Make your own room</a>
        </div>
      </nav>
      <section class="sheet glass welcome" role="dialog" aria-label="Choose a room" hidden>
        <h3>Where do you want to write?</h3>
        <p>Try a few. You can change this any time from the menu.</p>
        <ul></ul>
        ${FLIPS}
        <div class="keys"><button class="key main start" type="button">Start writing</button></div>
      </section>
      <section class="sheet glass picture" role="dialog" aria-label="Your post as a picture" hidden>
        <header><h3>Your post as a picture</h3><button class="small shut" type="button">Close</button></header>
        <div class="frame"></div>
        <div class="keys"><button class="key copy" type="button">Copy</button><button class="key main save" type="button">Save picture</button></div>
      </section>
      <section class="sheet glass archive" role="dialog" aria-label="Your shelf" hidden>
        <header><h3></h3><button class="small shut" type="button">Close</button></header>
        <input type="search" placeholder="Search your posts" aria-label="Search your posts">
        <div class="found"></div>
      </section>
      <div class="tip glass" hidden><p></p><time></time></div>
    </div>
    <div class="pill glass" hidden><span></span><button type="button"></button></div>
    <div class="note glass" role="status" hidden><span></span></div>
  </div>`;

  OW.Desk = class Desk {
    // on: { go(where), openPost(post), room(id), still(yes), dark(yes), sound(yes), welcomed() }
    constructor(on) {
      this.on = on;
      this.host = document.createElement('only-writer');
      const root = (this.root = this.host.attachShadow({ mode: 'open' }));
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(CSS);
      root.adoptedStyleSheets = [sheet];
      root.innerHTML = HTML;
      const $ = (q) => root.querySelector(q);
      Object.assign(this, { all: $('.all'), canvas: $('canvas'), tip: $('.tip'), note: $('.note'), pill: $('.pill'), list: $('ol'), empty: $('.empty') });
      this.posts = [];
      this.narrow = matchMedia('(max-width: 1180px)');
      this.pinned = this.narrow.matches; // tucked on purpose, so it stays that way
      this.tuck(this.pinned);
      this.narrow.addEventListener('change', () => { this.pinned = this.narrow.matches; this.tuck(this.pinned); });
      $('.tuck').onclick = () => { this.pinned = true; this.tuck(true); $('.menu').focus(); };
      $('.menu').onclick = () => { this.pinned = false; this.tuck(false); $('[data-go]').focus(); };
      root.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => on.go(b.dataset.go); });
      root.querySelectorAll('[data-flip]').forEach((b) => { b.onchange = () => on[b.dataset.flip](b.checked); });
      this.sound = new OW.Sound();
      this.sheets($, on);
      this.roomList($, on);
      this.shelfEvents();
      document.documentElement.append(this.host);
    }

    roomList($, on) {
      const nav = $('nav');
      const list = $('.rooms ul');
      const others = $('.welcome ul');
      const turn = (open) => { nav.classList.toggle('picking', open); (open ? list.querySelector('.here') || list.querySelector('button') : $('.pick')).focus(); };
      $('.pick').onclick = () => turn(true);
      this.showRooms = () => { this.pinned = false; this.tuck(false); turn(true); };
      $('.back').onclick = () => turn(false);
      nav.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('picking')) turn(false); });
      const choices = () => [...OW.rooms.values(), { id: OW.NO_ROOM, name: 'No room', by: 'Just black' }].map((r) => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        const by = document.createElement('span');
        b.type = 'button';
        b.dataset.room = r.id;
        by.textContent = r.by;
        b.append(r.name, by);
        b.onclick = () => on.room(r.id);
        li.append(b);
        return li;
      });
      list.replaceChildren(...choices());
      others.replaceChildren(...choices());
      this.setRoom('');
    }

    setRoom(id) {
      this.bare = id === OW.NO_ROOM;
      this.scene = this.bare ? id : OW.findRoom(id).id;
      this.all.classList.toggle('bare', this.bare);
      if (this.room && !this.bare) this.room.setRoom(this.scene);
      this.run();
      this.root.querySelectorAll('[data-room]').forEach((b) => {
        const here = b.dataset.room === this.scene;
        b.classList.toggle('here', here);
        b.setAttribute('aria-pressed', here);
      });
    }

    // Holds the room still, with its lights off.
    setStill(yes) { this.still = yes; this.flip('still', yes); if (this.room) this.room.freeze(yes); }
    // Keeps the lamp off, however much you write. The room still moves.
    setDark(yes) { this.dark = yes; this.flip('dark', yes); if (this.room) this.room.setDark(yes); }
    // The time of day to show, or null for the real one.
    setHour(h) { this.hour = h; if (this.room) this.room.setHour(h); this.listen(); }
    setSound(yes) { this.loud = yes; this.flip('sound', yes); this.listen(); }
    flip(name, yes) { this.root.querySelectorAll(`[data-flip="${name}"]`).forEach((b) => { b.checked = yes; }); }

    // Sound follows the room you can see, and stops with it.
    listen() {
      this.heard = Date.now();
      this.sound.play(this.loud && this.room && this.seen() ? this.room.soundscape() : {});
    }
    seen() { return !this.bare && this.all.classList.contains('desk'); }

    // Windows over the desk
    sheets($, on) {
      const shut = (this.shut = () => { this.sheet(''); on.go('new'); });
      this.root.querySelectorAll('.shut').forEach((b) => { b.onclick = shut; });
      this.root.addEventListener('keydown', (e) => {
        e.stopPropagation(); // X has shortcuts on single letters
        if (e.key === 'Escape' && this.opened && this.opened !== 'welcome') { e.preventDefault(); shut(); }
      });
      $('.start').onclick = () => { this.sheet(''); on.welcomed(); on.go('new'); };
      $('.all-posts').onclick = () => this.archive();
      const search = $('.archive input');
      search.oninput = () => { this.many = 200; this.find(search.value); $('.found').scrollTop = 0; };
    }

    // Shows one of them, or none with ''.
    sheet(name) {
      this.opened = name;
      for (const s of this.root.querySelectorAll('.sheet')) s.hidden = !s.classList.contains(name || '-');
      this.all.classList.toggle('sheeted', !!name);
      this.host.toggleAttribute('data-sheet', !!name);
      if (name !== 'picture') this.root.querySelector('.frame').replaceChildren();
      if (name && this.narrow.matches) this.close();
    }

    welcome() { this.sheet('welcome'); (this.root.querySelector('.welcome .here') || this.root.querySelector('.start')).focus(); }

    picture(post) {
      const $ = (q) => this.root.querySelector(q);
      this.hush();
      const canvas = OW.picture(post, { room: this.scene, posts: this.posts, clock: this.room ? this.room.clock : 0, handle: this.handle });
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', post.text);
      this.sheet('picture');
      $('.frame').replaceChildren(canvas);
      const blob = () => new Promise((yes, no) => { canvas.toBlob((b) => (b ? yes(b) : no(new Error('The picture came out empty'))), 'image/png'); });
      const copy = $('.copy');
      copy.hidden = typeof ClipboardItem === 'undefined' || !navigator.clipboard;
      copy.textContent = 'Copy';
      copy.onclick = async () => {
        try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob() })]); copy.textContent = 'Copied'; } catch { copy.textContent = "Couldn't copy. Save it instead"; }
      };
      $('.save').onclick = async () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(await blob());
        a.download = `onlywriter-${new Date(post.date).toISOString().slice(0, 10)}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      };
      $('.save').focus();
    }

    archive() {
      const search = this.root.querySelector('.archive input');
      search.value = '';
      this.many = 200;
      this.find('');
      this.sheet('archive');
      search.focus();
    }

    // Newest first, under a heading for each month.
    find(words) {
      const want = words.toLowerCase().split(/\s+/).filter(Boolean);
      const hits = this.posts.filter((p) => { const t = p.text.toLowerCase(); return want.every((w) => t.includes(w)); }).reverse();
      const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
      const button = (cls, text, fn) => { const b = make('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
      const out = [];
      let month = '';
      for (const p of hits.slice(0, this.many)) {
        const day = new Date(p.date);
        const m = day.toLocaleDateString(undefined, { year: 'numeric', month: 'long' });
        if (m !== month) { month = m; out.push(make('h4', '', m)); }
        const row = make('div', 'post');
        const open = button('open', p.text, () => this.on.openPost(p));
        open.append(make('time', '', day.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })));
        row.append(open);
        if (p.text !== 'Photo or video') row.append(button('small', 'Picture', () => this.picture(p)));
        out.push(row);
      }
      if (hits.length > this.many) out.push(button('key older', 'Show older posts', () => { this.many += 200; this.find(words); }));
      if (!hits.length) out.push(make('p', 'empty', 'No posts match that.'));
      this.root.querySelector('.archive h3').textContent = this.posts.length === 1 ? 'Your shelf: 1 post' : `Your shelf: ${this.posts.length.toLocaleString()} posts`;
      this.root.querySelector('.found').replaceChildren(...out);
    }

    tuck(on) { this.all.classList.toggle('tucked', on); this.host.toggleAttribute('data-menu', !on); }

    show(kind) {
      this.all.classList.toggle('desk', kind === 'desk');
      if (kind !== 'desk' && this.opened) this.sheet('');
      this.run();
    }

    // The room is made the first time it's seen, and only runs while it can be.
    run() {
      if (!this.seen()) {
        if (this.room) this.room.pause();
        this.tip.hidden = true;
        if (this.bare) this.glow(0);
        this.listen();
        return;
      }
      if (this.room) { this.room.resume(); this.listen(); return; }
      this.room = new OW.Room(this.canvas, { room: this.scene, frozen: this.still, dark: this.dark, onFrame: (r) => { this.glow(r.warmth); if (Date.now() - this.heard > 20000) this.listen(); } });
      this.room.setHour(this.hour ?? null);
      this.room.setPosts(this.posts);
      this.listen();
    }

    // Passes the lamp's warmth on to the sidebar and the post box.
    glow(warmth) {
      const v = warmth.toFixed(3);
      if (v === this.lamp) return;
      this.lamp = v;
      this.host.style.setProperty('--lamp', v);
      const box = document.querySelector('[data-ow-composer]');
      if (box) box.style.setProperty('--ow-lamp', v);
    }

    ready(yes) { this.all.classList.toggle('waiting', !yes); }
    writing(yes) { this.all.classList.toggle('writing', yes); }
    // Once you've written for the day, the break button opens X instead.
    free(yes) { this.root.querySelector('[data-go="break"]').textContent = yes ? 'Open X' : `Take a ${OW.BREAK_MINUTES}-minute break`; }
    messages(yes) { this.root.querySelector('[data-go="messages"]').parentElement.hidden = !yes; }

    typed() {
      if (this.room) this.room.typed();
      this.tuck(true);
      clearTimeout(this.back);
      this.back = setTimeout(() => { if (!this.pinned && !this.narrow.matches) this.tuck(false); }, 5000);
    }

    // On narrow screens the menu covers the post box, so it closes once it's been used.
    close() { if (this.narrow.matches) { this.pinned = true; this.tuck(true); } }

    // Oldest first. The one marked fresh drops onto the shelf.
    setPosts(posts, fresh) {
      this.posts = posts;
      if (this.room) {
        if (fresh && posts[posts.length - 1] === fresh) { this.room.setPosts(posts.slice(0, -1)); this.room.addPost(fresh); } else this.room.setPosts(posts);
      }
      this.root.querySelector('.all-posts').hidden = !posts.length;
      if (this.opened === 'archive') this.find(this.root.querySelector('.archive input').value);
      this.empty.hidden = posts.length > 0;
      this.list.hidden = !posts.length;
      this.list.replaceChildren(...posts.slice(-60).reverse().map((p) => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = p.text;
        b.onmouseenter = b.onfocus = () => this.room && this.room.setHover(p);
        b.onmouseleave = b.onblur = () => this.room && this.room.setHover(null);
        b.onclick = () => this.on.openPost(p);
        li.append(b);
        return li;
      }));
    }

    shelfEvents() {
      const { canvas, tip } = this;
      const recordAt = (e) => (this.room && !this.bare ? this.room.recordAt(e.clientX, e.clientY) : null);
      canvas.addEventListener('mousemove', (e) => {
        const hit = recordAt(e);
        if (this.room) this.room.setHover(hit && hit.post);
        canvas.style.cursor = hit ? 'pointer' : '';
        tip.hidden = !hit;
        if (!hit) return;
        tip.querySelector('p').textContent = hit.post.text;
        tip.querySelector('time').textContent = new Date(hit.post.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
        tip.style.left = `${Math.min(innerWidth - 146, Math.max(146, hit.left + hit.width / 2))}px`;
        tip.style.top = `${hit.top}px`;
      });
      canvas.addEventListener('mouseleave', () => { if (this.room) this.room.setHover(null); tip.hidden = true; });
      canvas.addEventListener('click', (e) => { if (this.opened) { if (this.opened !== 'welcome') this.shut(); return; } if (!this.all.classList.contains('tucked') && this.narrow.matches) return this.close(); const hit = recordAt(e); if (hit) this.on.openPost(hit.post); });
    }

    // actions: [[label, fn], ...]. Leaves on its own after `ms`, or stays if ms is 0.
    say(text, actions = [], ms = 9000) {
      clearTimeout(this.noteTimer);
      const span = document.createElement('span');
      span.textContent = text;
      this.note.replaceChildren(span, ...actions.map(([label, fn]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.onclick = () => { this.hush(); fn(); };
        return b;
      }));
      this.note.hidden = false;
      if (ms) this.noteTimer = setTimeout(() => this.hush(), ms);
    }
    hush() { clearTimeout(this.noteTimer); this.note.hidden = true; }

    // The small bar shown over X itself. Pass nothing to remove it.
    bar(label, button, fn) {
      this.pill.hidden = !button;
      if (!button) return;
      this.pill.classList.toggle('plain', !label);
      const [span, b] = this.pill.children;
      span.hidden = !label;
      if (span.textContent !== label) span.textContent = label || '';
      if (b.textContent !== button) b.textContent = button;
      b.onclick = fn;
    }
  };
})();
