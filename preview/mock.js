// Behaves like X's web app where OnlyWriter depends on it: page changes without
// reloading, the composer, the timeline, pop-ups and the "your post was sent" notice.
// Shows X's phone layout on Android, or with ?phone.
// ?signedout, ?nobox and ?quiet (no link in the notice) switch on awkward cases.
(() => {
  const ME = 'maker';
  const root = document.getElementById('react-root');
  const flag = (f) => new URLSearchParams(location.search).has(f);
  if (flag('phone')) sessionStorage.setItem('mock-phone', '1');
  const PHONE = /Android/.test(navigator.userAgent) || !!sessionStorage.getItem('mock-phone');
  const K = 'mock-x-posts';
  const mine = () => JSON.parse(localStorage.getItem(K) || 'null') || [
    { id: '1001', text: 'Rain all day. Good.', at: Date.now() - 9 * 864e5 },
    { id: '1002', text: 'Every tool I keep is one that does less', at: Date.now() - 6 * 864e5 },
    { id: '1003', text: 'A lamp is a very small sun 🌞 and that is enough for tonight', at: Date.now() - 2 * 864e5 },
  ];
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const emoji = (s) => esc(s).replace(/🌞/g, '<img alt="🌞" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">');
  const tweet = (who, p) => `<article data-testid="tweet"><div data-testid="User-Name"><a href="/${who}">@${who}</a> <a href="/${who}/status/${p.id}"><time datetime="${new Date(p.at).toISOString()}">date</time></a></div><div data-testid="tweetText"><span>${emoji(p.text)}</span></div></article>`;
  const list = (cells) => `<section role="region"><h1 class="x-sr" style="display:none">Timeline</h1><div class="x-list">${cells.map((c, i) => `<div data-testid="cellInnerDiv" style="transform: translateY(${i * 100}px)">${c}</div>`).join('')}</div></section>`;
  const others = (n, tag) => Array.from({ length: n }, (_, i) => tweet('stranger', { id: `90${i}${tag}`, text: `FEED ${tag} ${i}: something loud`, at: Date.now() - i * 6e5 }));
  const icon = '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const composer = () => `<div class="x-compose"><div class="x-avatar"></div><div class="x-content"><div class="x-text"><div class="public-DraftEditorPlaceholder-root">What’s happening?</div><div data-testid="tweetTextarea_0RichTextInputContainer"><div data-testid="tweetTextarea_0" role="textbox" contenteditable="true"><div data-block="true"><span><br></span></div></div></div></div><div class="x-sticky"><div class="x-reply"><button aria-label="Everyone can reply"><div>${icon}<span>Everyone can reply</span></div></button></div><div data-testid="toolBar"><input type="file" data-testid="fileInput" hidden><button aria-label="Media">${icon}</button><button aria-label="Poll">${icon}</button><button aria-label="Schedule">${icon}</button><div class="x-grow"></div><button data-testid="tweetButtonInline" disabled><div><span>Post</span></div></button></div></div></div></div>`;

  // On phones the post box is a page: Post in the bar on top, a plain text field, tools at the bottom.
  const postPage = () => `<div class="p-post"><div data-testid="TopNavBar" class="p-top"><button data-testid="app-bar-back">X</button><div class="x-grow"></div><a href="/compose/post/unsent/drafts">Drafts</a><button data-testid="tweetButton" disabled><div><span>Post</span></div></button></div><div class="x-compose"><div class="x-avatar" data-testid="UserAvatar-Container-${ME}"></div><div class="x-content"><div class="x-text"><div data-testid="tweetTextarea_0"><textarea placeholder="What’s happening?" rows="3"></textarea></div></div></div></div><div class="x-sticky"><div data-testid="toolBar"><input type="file" data-testid="fileInput" hidden><button aria-label="Media">${icon}</button><button aria-label="Poll">${icon}</button></div></div></div>`;

  function page() {
    const p = location.pathname;
    if (p === '/home' || p.startsWith('/compose')) return `<div class="x-tabs"><a>For you</a><a>Following</a></div>${flag('nobox') ? '' : composer()}${list([...mine().filter((m) => m.fresh).reverse().map((m) => tweet(ME, m)), ...others(12, 'home')])}`;
    if (p === `/${ME}`) return `<h2>${ME}</h2>${list([...mine().slice().reverse().map((m) => tweet(ME, m)), '<h2>Who to follow</h2>', '<div data-testid="UserCell">@stranger</div>'])}`;
    if (p.startsWith(`/${ME}/status/`)) { const m = mine().find((q) => p.endsWith(q.id)) || mine()[0]; return list([tweet(ME, m), tweet('friend', { id: '7001', text: 'Lovely reply', at: Date.now() }), '<h2>Discover more</h2>', ...others(4, 'more')]); }
    if (p === '/notifications/mentions') return `<div class="x-tabs"><a href="/notifications">All</a><a href="/notifications/mentions">Mentions</a></div>${list([tweet('friend', { id: '7001', text: '@maker lovely reply', at: Date.now() })])}`;
    return `<h2>${esc(p)}</h2>${list(others(12, 'page'))}`;
  }

  function renderPhone() {
    const p = location.pathname;
    if (p === '/compose/post') { root.innerHTML = `<main role="main">${flag('nobox') ? '' : postPage()}</main><div id="layers"></div>`; return; }
    const tabs = [['/home', 'AppTabBar_Home_Link'], ['/explore', 'AppTabBar_Explore_Link'], ['/notifications', 'AppTabBar_Notifications_Link']];
    const body = p === '/home' ? list(others(12, 'home')) : p.startsWith('/compose') ? '<h2>Drafts</h2><a href="/compose/post">A saved draft</a>' : page();
    root.innerHTML = `<main role="main"><div data-testid="TopNavBar" class="p-top"><button data-testid="DashButton_ProfileIcon_Link"><div class="x-avatar" data-testid="UserAvatar-Container-unknown"></div></button></div><div data-testid="primaryColumn">${body}</div></main><div id="layers"><a class="p-fab" data-testid="FloatingActionButtons_Tweet_Button" href="/compose/post">+</a><nav class="p-tabs" data-testid="BottomBar">${tabs.map(([h, id]) => `<a href="${h}" data-testid="${id}">o</a>`).join('')}</nav></div>`;
  }

  function render() {
    if (PHONE && !flag('signedout')) return renderPhone();
    if (flag('signedout')) { root.innerHTML = `<div class="x-app"><a href="/login">Log in</a><main>${page()}</main></div>`; return; }
    const nav = [['/home', 'Home', 'AppTabBar_Home_Link'], ['/explore', 'Explore', 'AppTabBar_Explore_Link'], ['/notifications', 'Notifications', 'AppTabBar_Notifications_Link'], [`/${ME}`, 'Profile', 'AppTabBar_Profile_Link']];
    const drafts = location.pathname.startsWith('/compose') ? '<div class="x-modal"><div role="dialog"><h2>Drafts</h2><p>A saved draft</p><button id="x-close">Close</button></div></div>' : '';
    root.innerHTML = `<div class="x-app"><header role="banner"><nav>${nav.map(([h, t, id]) => `<a href="${h}" data-testid="${id}">${t}</a>`).join('')}</nav></header><main role="main"><div data-testid="primaryColumn">${page()}</div></main><div data-testid="sidebarColumn">Trending now<br>Who to follow</div></div><div id="layers">${drafts}<div data-testid="GrokDrawer">G</div><div data-testid="chat-drawer-root">M</div></div>`;
  }

  const go = (to) => { history.pushState({}, '', to); render(); };
  root.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (a) { e.preventDefault(); go(a.getAttribute('href')); return; }
    if (e.target.id === 'x-close') { go('/home'); return; }
    if (e.target.closest('[data-testid^="tweetButton"]')) send();
  });
  const box = () => root.querySelector('[data-testid="tweetTextarea_0"] textarea, [data-testid="tweetTextarea_0"]:not(:has(textarea))');
  root.addEventListener('input', () => {
    if (PHONE) { root.querySelector('[data-testid="tweetButton"]').disabled = !box().value.trim(); return; }
    const empty = !box().innerText.trim();
    root.querySelector('.public-DraftEditorPlaceholder-root').hidden = !empty;
    root.querySelector('.public-DraftEditorPlaceholder-root').style.display = empty ? '' : 'none';
    root.querySelector('[data-testid="tweetButtonInline"]').disabled = empty;
  });
  root.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); } });
  function send() {
    const text = (PHONE ? box().value : box().innerText).trim();
    if (!text) return;
    setTimeout(() => {
      const id = String(Date.now());
      localStorage.setItem(K, JSON.stringify([...mine(), { id, text, at: Date.now(), fresh: true }]));
      if (PHONE) history.pushState({}, '', '/home');
      if (flag('quiet') && !PHONE) { box().innerHTML = '<div data-block="true"><span><br></span></div>'; box().dispatchEvent(new Event('input', { bubbles: true })); } else render();
      const t = document.createElement('div');
      t.dataset.testid = 'toast';
      t.innerHTML = `Your post was sent.${flag('quiet') ? '' : `<a href="/${ME}/status/${id}">View</a>`}`;
      document.getElementById('layers').append(t);
      setTimeout(() => t.remove(), 4000);
    }, 500);
  }
  window.addEventListener('popstate', render);
  setTimeout(render, 250); // X takes a moment to draw
})();
