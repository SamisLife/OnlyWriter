// Loads the extension's files in the order Chrome would.
fetch('/manifest.json').then((r) => r.json()).then((manifest) => {
  const files = manifest.content_scripts[0].js.map((f) => `/${f}`);
  files.splice(-1, 0, '/preview/hour.js');
  for (const src of files) document.head.append(Object.assign(document.createElement('script'), { src, async: false }));
});
