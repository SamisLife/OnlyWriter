// Loads the room and desk from the extension's own list, so a new room only has to be added there.
fetch('manifest.json').then((r) => r.json()).then((manifest) => {
  const wanted = manifest.content_scripts[0].js.filter((f) => /^src\/rooms?\/|store\.js$|desk\.js$/.test(f));
  for (const src of [...wanted, 'demo/demo.js']) document.body.append(Object.assign(document.createElement('script'), { src, async: false }));
});
