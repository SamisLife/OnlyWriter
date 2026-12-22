// Just enough of Chrome's extension storage, kept in localStorage.
(() => {
  const KEY = 'only-writer-preview';
  const all = () => JSON.parse(localStorage.getItem(KEY) || '{}');
  const listeners = [];
  window.chrome = {
    runtime: { getManifest: () => ({ version: 'preview' }) },
    storage: {
      local: {
        async get(keys) { const v = all(); return Object.fromEntries([].concat(keys).filter((k) => k in v).map((k) => [k, v[k]])); },
        async set(values) {
          const before = all();
          localStorage.setItem(KEY, JSON.stringify({ ...before, ...values }));
          const changes = Object.fromEntries(Object.entries(values).map(([k, newValue]) => [k, { oldValue: before[k], newValue }]));
          setTimeout(() => listeners.forEach((fn) => fn(changes, 'local')));
        },
      },
      onChanged: { addListener: (fn) => listeners.push(fn) },
    },
  };
})();
