(() => {
  const { store, BREAK_MINUTES } = OnlyWriter;
  const $ = (id) => document.getElementById(id);
  let sure = null;

  async function show() {
    const s = await store.read();
    const posts = s.handle ? await store.posts(s.handle) : [];
    const left = Math.ceil((s.breakUntil - Date.now()) / 60e3);
    $('on').checked = s.on;
    $('messages').checked = s.messages;
    $('still').checked = s.still;
    $('messages').disabled = $('still').disabled = $('break').disabled = !s.on;
    $('break').textContent = left > 0 ? `End break (${left} min left)` : `Take a ${BREAK_MINUTES}-minute break`;
    $('break').onclick = () => store.write({ breakUntil: left > 0 ? 0 : Date.now() + BREAK_MINUTES * 60e3 });
    $('count').textContent = posts.length === 1 ? '1 post on the shelf' : `${posts.length} posts on the shelf`;
    $('clear').disabled = !posts.length;
    $('clear').onclick = async () => {
      if (!sure) { // ask once more, in place
        $('clear').textContent = 'Clear all?';
        sure = setTimeout(() => { sure = null; $('clear').textContent = 'Clear shelf'; }, 4000);
        return;
      }
      clearTimeout(sure);
      sure = null;
      $('clear').textContent = 'Clear shelf';
      await store.write({ [store.key(s.handle)]: [] });
    };
  }
  $('on').onchange = () => store.write({ on: $('on').checked, breakUntil: 0 });
  $('messages').onchange = () => store.write({ messages: $('messages').checked });
  $('still').onchange = () => store.write({ still: $('still').checked });
  store.watch(show);
  show();
})();
