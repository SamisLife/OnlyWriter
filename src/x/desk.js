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
  .calm { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 8px; padding: 10px; border-top: 1px solid var(--line); font-size: 14px; cursor: pointer; }
  .calm + a { margin-top: 0; }
  .calm input { appearance: none; flex: none; width: 36px; height: 21px; margin: 0; border-radius: 99px; background: #47474b; position: relative; cursor: pointer; transition: background .2s; }
  .calm input::after { content: ""; position: absolute; left: 3px; top: 3px; width: 15px; height: 15px; border-radius: 50%; background: #f3efe9; transition: transform .2s; }
  .calm input:checked { background: #d98f3c; }
  .calm input:checked::after { transform: translateX(15px); }
  .menu { position: fixed; left: 16px; top: 16px; padding: 8px 14px; border-radius: 10px; font-size: 14px; opacity: 0; visibility: hidden; transition: opacity .4s .2s, visibility .4s; }
  .tucked .menu { opacity: 1; visibility: visible; }

  h1 { position: fixed; left: 50%; bottom: calc(67vh + 16px); transform: translateX(-50%); white-space: nowrap; font: 500 22px/1.3 var(--mono); letter-spacing: -.02em; margin: 0; padding: 6px 14px; border-radius: 9px; background: rgb(14 14 15 / .62); transition: opacity .5s; }
  .writing h1, .waiting h1 { opacity: 0; }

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
  .bare .calm { display: none; }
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
        <h2>On the shelf</h2>
        <p class="empty">Your posts will line up here as you write them. Open My profile once to bring in recent ones.</p>
        <ol hidden></ol>
        <footer><button class="small" type="button" data-go="break">Take a ${OW.BREAK_MINUTES}-minute break</button></footer>
        <div class="rooms">
          <header><strong>Rooms</strong><button class="small back" type="button">Back</button></header>
          <ul></ul>
          <label class="calm"><span>Pause animations</span><input type="checkbox" role="switch"></label>
          <a href="${GUIDE}" target="_blank" rel="noopener">Make your own room</a>
        </div>
      </nav>
      <div class="tip glass" hidden><p></p><time></time></div>
    </div>
    <div class="pill glass" hidden><span></span><button type="button"></button></div>
    <div class="note glass" role="status" hidden><span></span></div>
  </div>`;

  OW.Desk = class Desk {
    // on: { go(where), openPost(post), room(id), still(yes) }
    constructor(on) {
      this.on = on;
      this.host = document.createElement('only-writer');
      const root = (this.root = this.host.attachShadow({ mode: 'open' }));
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(CSS);
      root.adoptedStyleSheets = [sheet];
      root.innerHTML = HTML;
      const $ = (q) => root.querySelector(q);
      Object.assign(this, { all: $('.all'), canvas: $('canvas'), tip: $('.tip'), note: $('.note'), pill: $('.pill'), calm: $('.calm input'), list: $('ol'), empty: $('.empty') });
      this.posts = [];
      this.narrow = matchMedia('(max-width: 1180px)');
      this.pinned = this.narrow.matches; // tucked on purpose, so it stays that way
      this.tuck(this.pinned);
      this.narrow.addEventListener('change', () => { this.pinned = this.narrow.matches; this.tuck(this.pinned); });
      $('.tuck').onclick = () => { this.pinned = true; this.tuck(true); $('.menu').focus(); };
      $('.menu').onclick = () => { this.pinned = false; this.tuck(false); $('[data-go]').focus(); };
      root.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => on.go(b.dataset.go); });
      this.calm.onchange = () => on.still(this.calm.checked);
      this.roomList($, on);
      this.shelfEvents();
      document.documentElement.append(this.host);
    }

    roomList($, on) {
      const nav = $('nav');
      const list = $('.rooms ul');
      const turn = (open) => { nav.classList.toggle('picking', open); (open ? list.querySelector('.here') || list.querySelector('button') : $('.pick')).focus(); };
      $('.pick').onclick = () => turn(true);
      this.showRooms = () => { this.pinned = false; this.tuck(false); turn(true); };
      $('.back').onclick = () => turn(false);
      nav.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('picking')) turn(false); });
      list.replaceChildren(...[...OW.rooms.values(), { id: OW.NO_ROOM, name: 'No room', by: 'Just black' }].map((r) => {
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
      }));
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
    setStill(yes) { this.still = this.calm.checked = yes; if (this.room) this.room.freeze(yes); }
    // The time of day to show, or null for the real one.
    setHour(h) { this.hour = h; if (this.room) this.room.setHour(h); }

    tuck(on) { this.all.classList.toggle('tucked', on); this.host.toggleAttribute('data-menu', !on); }

    show(kind) {
      this.all.classList.toggle('desk', kind === 'desk');
      this.run();
    }

    // The room is made the first time it's seen, and only runs while it can be.
    run() {
      if (this.bare || !this.all.classList.contains('desk')) {
        if (this.room) this.room.pause();
        this.tip.hidden = true;
        if (this.bare) this.glow(0);
        return;
      }
      if (this.room) { this.room.resume(); return; }
      this.room = new OW.Room(this.canvas, { room: this.scene, frozen: this.still, onFrame: (r) => this.glow(r.warmth) });
      this.room.setHour(this.hour ?? null);
      this.room.setPosts(this.posts);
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
      canvas.addEventListener('click', (e) => { if (!this.all.classList.contains('tucked') && this.narrow.matches) return this.close(); const hit = recordAt(e); if (hit) this.on.openPost(hit.post); });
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
