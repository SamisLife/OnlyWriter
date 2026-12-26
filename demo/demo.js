// The room without X, for anyone who wants to try it before installing.
// It uses the extension's own room and desk. Posts only go on the shelf, and are gone when you leave.
(() => {
  const OW = window.OnlyWriter;
  const REPO = 'https://github.com/SamisLife/OnlyWriter';
  const form = document.querySelector('form');
  const box = form.querySelector('textarea');
  const send = form.querySelector('button');
  const get = ['Get the extension', () => { location.href = `${REPO}#install`; }];

  const day = 864e5;
  const posts = [
    ['Every post becomes a record on this shelf', 12],
    ['Rain all day. Good.', 9],
    ['Every tool I keep is one that does less', 6],
    ['Slow is fine', 4],
    ['A lamp is a very small sun, and that is enough for tonight', 2],
  ].map(([text, ago], i) => ({ id: `sample-${i}`, text, date: Date.now() - ago * day }));

  const about = {
    drafts: 'In the extension, this opens your drafts on X.',
    replies: 'In the extension, this opens replies and mentions.',
    profile: 'In the extension, this opens your profile on X.',
    break: `In the extension, this opens the rest of X for ${OW.BREAK_MINUTES} minutes.`,
  };
  const desk = new OW.Desk({
    go(where) { if (where === 'new') box.focus(); else desk.say(about[where], [get]); },
    room(id) { history.replaceState(null, '', `#${id}`); desk.setRoom(id); },
    still(yes) { desk.setStill(yes); },
    dark(yes) { desk.setDark(yes); },
    sound(yes) { desk.setSound(yes); },
    welcomed() {},
    openPost() { desk.say('In the extension, this opens the post on X.', [get]); },
  });
  desk.setPosts(posts);

  // A link can open a room directly: #night-train, or #night-train&hour=8 for another time of day.
  function fromLink() {
    const [id, ...rest] = location.hash.slice(1).split('&');
    const hour = new URLSearchParams(rest.join('&')).get('hour');
    desk.setRoom(id);
    desk.setHour(hour ? +hour || 0 : 22.5); // otherwise evening, when the lamp shows best
  }
  fromLink();
  desk.show('desk');
  window.addEventListener('hashchange', fromLink);
  desk.ready(true);

  function changed() {
    const empty = !box.value.trim();
    send.disabled = empty;
    desk.writing(!empty);
    box.style.height = 'auto';
    box.style.height = `${box.scrollHeight}px`;
  }
  box.addEventListener('beforeinput', () => desk.typed());
  box.addEventListener('input', changed);
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); form.requestSubmit(); } });

  let sent = 0;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = box.value.trim();
    if (!text) return;
    const post = { id: `demo-${++sent}`, text, date: Date.now() };
    posts.push(post);
    desk.setPosts(posts.slice(), post);
    box.value = '';
    changed();
    const picture = ['Make a picture', () => desk.picture(post)];
    if (sent === 1) desk.say("That's your post on the shelf. With the extension, it goes out on X too.", [picture, get], 15000);
    else desk.say("It's on your shelf.", [picture]);
  });

  document.querySelector('.change').onclick = () => desk.showRooms();

  changed(); // the browser may have kept what was typed before a reload
  box.focus();
})();
