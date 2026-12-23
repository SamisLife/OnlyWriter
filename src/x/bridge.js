// The only file that knows how X's page is put together. If X changes, fix it here.
(() => {
  const OW = (window.OnlyWriter = window.OnlyWriter || {});
  const S = {
    textbox: '[data-testid^="tweetTextarea_"][contenteditable="true"], [data-testid^="tweetTextarea_"] [contenteditable="true"], textarea[data-testid^="tweetTextarea_"], [data-testid^="tweetTextarea_"] textarea',
    editable: '[contenteditable="true"], textarea',
    anyTextbox: 'main [role="textbox"][contenteditable="true"]',
    send: '[data-testid="tweetButtonInline"], [data-testid="tweetButton"]',
    file: 'input[type="file"]',
    profile: 'a[data-testid="AppTabBar_Profile_Link"]',
    tweet: 'article[data-testid="tweet"]',
    toast: '[data-testid="toast"]',
    dialog: '[role="dialog"]',
    // Only on phones: the round button that opens the post page, and the bar along the bottom.
    opener: 'a[data-testid="FloatingActionButtons_Tweet_Button"]',
    phone: '[data-testid="FloatingActionButtons_Tweet_Button"], #layers nav [data-testid^="AppTabBar_"]',
    me: '[data-ow-composer] [data-testid^="UserAvatar-Container-"]:not([data-testid$="-unknown"])',
  };

  // Text of an element even while it's hidden, with emoji images turned back into emoji.
  function textOf(el) {
    if (el.tagName === 'TEXTAREA') return el.value.trim();
    let out = '';
    const walk = (n) => {
      if (n.nodeType === 3) out += n.nodeValue;
      else if (n.nodeType === 1) {
        if (n.tagName === 'IMG') out += n.alt || '';
        else if (n.tagName === 'BR') out += '\n';
        else {
          if (n !== el && n.matches('[data-block="true"], p') && out && !out.endsWith('\n')) out += '\n';
          n.childNodes.forEach(walk);
        }
      }
    };
    walk(el);
    return out.replace(/\u200b|\ufeff/g, '').trim();
  }

  OW.x = {
    S, textOf,

    handle() {
      const a = document.querySelector(S.profile);
      const m = a && (a.getAttribute('href') || '').match(/^\/([A-Za-z0-9_]{1,20})$/);
      if (m) return m[1];
      // Phones have no profile link, but your picture beside the post box carries your name.
      // The one in the top bar only ever says "unknown".
      const pic = document.querySelector(S.me);
      return pic ? pic.dataset.testid.replace('UserAvatar-Container-', '') : '';
    },

    phone: () => !!document.querySelector(S.phone),

    // The post box on the home page, or on phones the post page: { root, textbox }. Never one inside a pop-up.
    composer() {
      const textbox = [...document.querySelectorAll(S.textbox), ...document.querySelectorAll(S.anyTextbox)].find((el) => !el.closest(S.dialog));
      if (!textbox) return null;
      // The smallest box that holds both the text and the controls for sending it.
      const around = (control) => {
        let root = textbox;
        while (root && root !== document.body && !root.querySelector(control)) root = root.parentElement;
        return root && root !== document.body && !root.querySelector(S.tweet) ? root : null;
      };
      const root = around(S.send) || around(S.file);
      return root && { root, textbox };
    },

    // Marks the composer so page.css can lift it onto the desk.
    lift({ root, textbox }) {
      if (root.hasAttribute('data-ow-composer') && root.parentElement && root.parentElement.hasAttribute('data-ow-path')) return;
      this.drop();
      root.setAttribute('data-ow-composer', '');
      for (let p = root.parentElement; p && p !== document.body; p = p.parentElement) p.setAttribute('data-ow-path', '');
      // On phones the post box fills the page. These are the layers to shrink to fit.
      for (let p = textbox; p && p !== root; p = p.parentElement) if (p.querySelector(S.file)) p.setAttribute('data-ow-fit', '');
    },
    drop() {
      document.querySelectorAll('[data-ow-composer]').forEach((e) => e.removeAttribute('data-ow-composer'));
      document.querySelectorAll('[data-ow-path]').forEach((e) => e.removeAttribute('data-ow-path'));
      document.querySelectorAll('[data-ow-fit]').forEach((e) => e.removeAttribute('data-ow-fit'));
    },

    // Whether X has drawn the button that opens the post page without a reload.
    canOpen: () => !!document.querySelector(S.opener),

    // Moves around X without reloading when X has a link for it.
    go(path) {
      const link = [...document.querySelectorAll(`header a[href], nav a[href], ${S.opener}`)].find((a) => a.getAttribute('href').toLowerCase() === path.toLowerCase());
      if (link) link.click();
      else location.assign(path);
    },

    // What the page is made of, without any of its content. Safe to paste in a bug report.
    report() {
      const ids = {};
      document.querySelectorAll('[data-testid]').forEach((e) => { const k = e.dataset.testid.replace(/\d{4,}/g, '#').replace(/^(UserAvatar-Container|UserCell).*/, '$1'); ids[k] = (ids[k] || 0) + 1; });
      const boxes = [...document.querySelectorAll('[role="textbox"], textarea')].map((e) => {
        const trail = [];
        for (let p = e; p && p !== document.body && trail.length < 14; p = p.parentElement) trail.push(p.tagName.toLowerCase() + (p.dataset.testid ? `[${p.dataset.testid}]` : p.getAttribute('role') ? `(${p.getAttribute('role')})` : ''));
        return trail.join(' < ');
      });
      return JSON.stringify({ version: OW.version || '', page: location.pathname.split('/')[1] || '/', signedIn: !!this.handle(), phone: this.phone(), layers: !!document.getElementById('layers'), textboxes: boxes, testids: ids }, null, 1);
    },
  };
})();
