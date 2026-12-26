// Turns a post into a picture: your words in the room, with the lamp on. It's drawn here, in
// your browser, and goes nowhere unless you save or copy it.
(() => {
  const OW = (window.OnlyWriter = window.OnlyWriter || {});
  const W = 1600;
  const H = 900;
  const SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const MONO = '"SF Mono", ui-monospace, Menlo, Consolas, monospace';

  // Splits text into lines no wider than `width`. measure(text) gives a width.
  OW.wrap = function wrap(text, width, measure) {
    const lines = [];
    for (const part of text.split('\n')) {
      let line = '';
      for (let word of part.split(/[ \t]+/)) {
        const longer = line ? `${line} ${word}` : word;
        if (measure(longer) <= width) { line = longer; continue; }
        if (line) lines.push(line);
        // A word wider than the line, such as a link, or a language without spaces.
        while (measure(word) > width) {
          const chars = Array.from(word);
          let n = 1;
          while (n < chars.length && measure(chars.slice(0, n + 1).join('')) <= width) n++;
          if (n >= chars.length) break;
          lines.push(chars.slice(0, n).join(''));
          word = chars.slice(n).join('');
        }
        line = word;
      }
      lines.push(line);
    }
    return lines;
  };

  function room(x, post, { id, posts, clock }) {
    const canvas = document.createElement('canvas');
    const r = new OW.Room(canvas, { room: id, size: [W, H], cell: [8, 15] });
    r.setHour(22.5); // always evening, when the lamp shows best
    r.setPosts(posts);
    r.clock = clock;
    r.warmth = 1;
    r.view.flatten(clock);
    r.setHover(post);
    for (const s of r.spines) if (s.post.id === post.id) s.lift = 1;
    r.render(0);
    x.drawImage(canvas, 0, 0, W, H);
    r.destroy();
  }

  // Returns a canvas. `room` is a room's id, and `posts` what else is on the shelf.
  OW.picture = function picture(post, { room: id = '', posts = [], clock = 0, handle = '' } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const x = canvas.getContext('2d');
    const plain = id === OW.NO_ROOM;
    x.fillStyle = '#000';
    x.fillRect(0, 0, W, H);
    if (!plain) room(x, post, { id, posts, clock });

    // The words, as large as they fit.
    const wide = 940;
    const tall = 400;
    const text = post.text.trim().replace(/\n{3,}/g, '\n\n');
    let size = 62;
    let lines;
    for (; ; size -= 2) {
      x.font = `500 ${size}px ${SANS}`;
      lines = OW.wrap(text, wide, (t) => x.measureText(t).width);
      if (lines.length * size * 1.32 <= tall || size <= 28) break;
    }
    const gap = size * 1.32;
    const most = Math.floor(tall / gap);
    if (lines.length > most) { lines = lines.slice(0, most); lines[most - 1] = `${lines[most - 1].replace(/[\s.,;:]+$/, '')}…`; }
    const inner = Math.max(420, ...lines.map((l) => x.measureText(l).width));

    const pad = 52;
    const w = inner + pad * 2;
    const h = lines.length * gap + 58 + pad * 1.7;
    const left = plain ? (W - w) / 2 : 110; // clear of the lamp
    const top = (plain ? H * 0.5 : H * 0.375) - h / 2;
    if (!plain) {
      x.save();
      x.shadowColor = 'rgba(255, 160, 74, .32)';
      x.shadowBlur = 90;
      x.fillStyle = 'rgba(14, 14, 15, .86)';
      x.beginPath(); x.roundRect(left, top, w, h, 26); x.fill();
      x.restore();
      x.strokeStyle = 'rgba(255, 186, 110, .6)';
      x.lineWidth = 2;
      x.beginPath(); x.roundRect(left, top, w, h, 26); x.stroke();
    }
    x.textBaseline = 'middle';
    x.fillStyle = '#f3efe9';
    lines.forEach((l, i) => x.fillText(l, left + pad, top + pad * 0.85 + gap * (i + 0.5)));
    const day = new Date(post.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
    x.font = `400 26px ${SANS}`;
    x.fillStyle = '#b3b3b5';
    x.fillText(handle ? `@${handle}  ·  ${day}` : day, left + pad, top + h - pad * 0.85 - 10);

    x.font = `600 26px ${MONO}`;
    x.textAlign = 'right';
    x.fillStyle = plain ? '#77777b' : '#ffcf94';
    if (!plain) { x.shadowColor = '#000'; x.shadowBlur = 14; }
    x.fillText('OnlyWriter', W - 44, H - 46);
    return canvas;
  };
})();
