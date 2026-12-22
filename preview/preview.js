// Stand-in for x.com while we settle the look. Nothing here talks to X.
(() => {
  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const DAY = 864e5;

  const samples = [
    'Sample post: first one on the shelf', 'Rain all day. Good.', 'Every tool I keep is one that does less', 'Shipped it', 'The best part of a notebook is that nobody replies to it',
    'Reading at the kitchen table until the light goes', 'Small windows, long afternoons', 'Trying to write one true sentence before coffee. It is not going well, but the coffee is excellent and the window is open.',
    'Made soup', 'Drafts are just posts with better manners', 'Walked home the long way', 'You can close the tab now', 'New desk, same chair', 'Ask me about ASCII art', 'A lamp is a very small sun',
    'Finished the thing I said I would finish in March', 'Quiet morning', 'Things I learned building my own bookshelf: measure twice, then measure the wall, because the wall is lying to you.', 'Okay, one more record', 'Goodnight, city',
  ];
  let id = 0;
  const posts = samples.map((text, i) => ({ id: ++id, text, date: Date.now() - (samples.length - i) * DAY * 2.3 }));

  const room = (window.room = new OnlyWriter.Room($('room'), {
    onFrame: (r) => document.documentElement.style.setProperty('--lamp', r.warmth.toFixed(3)),
  }));
  room.setPosts(posts);

  // Sidebar
  const list = () => {
    $('list').replaceChildren(...posts.slice().reverse().map((p) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = p.text;
      b.onmouseenter = b.onfocus = () => room.setHover(p);
      b.onmouseleave = b.onblur = () => room.setHover(null);
      b.onclick = () => say(p.text, 'Opens this post on X');
      li.append(b);
      return li;
    }));
  };
  list();
  const narrow = matchMedia('(max-width: 1080px)');
  let pinned = narrow.matches; // hidden on purpose, so don't bring it back
  let tuckTimer;
  const tuck = (on) => body.classList.toggle('tucked', on);
  tuck(pinned);
  narrow.addEventListener('change', () => { pinned = narrow.matches; tuck(pinned); });
  $('tuck').onclick = () => { pinned = true; tuck(true); };
  $('open').onclick = () => { pinned = false; tuck(false); $('new').focus(); };
  $('new').onclick = () => $('text').focus();
  document.querySelectorAll('[data-later]').forEach((b) => { b.onclick = () => say(b.dataset.later, 'Opens once OnlyWriter is connected to X'); });

  // Composer
  const text = $('text');
  const refresh = () => {
    const n = [...text.value].length;
    body.classList.toggle('writing', n > 0);
    $('count').textContent = n ? 280 - n : '';
    $('count').classList.toggle('over', n > 280);
    $('post').disabled = !text.value.trim() || n > 280;
  };
  text.addEventListener('input', () => {
    refresh();
    room.typed();
    tuck(true);
    clearTimeout(tuckTimer);
    tuckTimer = setTimeout(() => { if (!pinned && !narrow.matches) tuck(false); }, 5000);
  });
  text.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $('composer').requestSubmit(); } });
  $('composer').addEventListener('submit', (e) => {
    e.preventDefault();
    if ($('post').disabled) return;
    const post = { id: ++id, text: text.value.trim(), date: Date.now() };
    posts.push(post);
    room.addPost(post);
    list();
    text.value = '';
    refresh();
    text.focus();
  });

  // Records
  const tip = $('tip');
  let sayTimer;
  const showTip = (a, b, x, y) => {
    tip.querySelector('p').textContent = a;
    tip.querySelector('time').textContent = b;
    tip.style.left = `${Math.min(innerWidth - 146, Math.max(146, x))}px`;
    tip.style.top = `${y}px`;
    tip.hidden = false;
  };
  function say(a, b) {
    showTip(a, b, innerWidth / 2, innerHeight * 0.8);
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => { tip.hidden = true; }, 2600);
  }
  $('room').addEventListener('mousemove', (e) => {
    const hit = room.recordAt(e.clientX, e.clientY);
    room.setHover(hit && hit.post);
    $('room').style.cursor = hit ? 'pointer' : '';
    clearTimeout(sayTimer);
    if (hit) showTip(hit.post.text, new Date(hit.post.date).toLocaleDateString(undefined, { month: 'long', day: 'numeric' }), hit.left + hit.width / 2, hit.top);
    else tip.hidden = true;
  });
  $('room').addEventListener('mouseleave', () => { room.setHover(null); tip.hidden = true; });
  $('room').addEventListener('click', (e) => { const hit = room.recordAt(e.clientX, e.clientY); if (hit) say(hit.post.text, 'Opens this post on X'); });

  // Clock
  const showHour = () => {
    const h = room.currentHour() % 24;
    $('part').textContent = OnlyWriter.partOfDay(h);
    $('when').textContent = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
    if (document.activeElement !== $('hour')) $('hour').value = h;
  };
  $('hour').addEventListener('input', () => { room.setHour(+$('hour').value); showHour(); });
  $('now').onclick = () => { room.setHour(null); $('hour').value = room.currentHour(); showHour(); };
  $('clock').addEventListener('submit', (e) => e.preventDefault());
  showHour();
  setInterval(showHour, 20000);
})();
