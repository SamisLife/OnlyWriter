// Starts a new room: node tools/new-room.js "Tree house" your-github-name
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const [name, by] = process.argv.slice(2);
const stop = (why) => { console.error(why); process.exit(1); };
if (!name || !by) stop('Say what it\'s called and who made it:\n  node tools/new-room.js "Tree house" your-github-name');

const id = name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
if (!id) stop('The name needs at least one letter or number.');
const file = `src/rooms/${id}.js`;
const full = path.join(root, file);
if (fs.existsSync(full)) stop(`${file} already exists. Pick another name.`);

const quoted = (s) => s.replace(/[\\']/g, '\\$&');
const starter = fs.readFileSync(path.join(__dirname, 'room-template.js'), 'utf8')
  .replace('ROOM_ID', () => id).replace('ROOM_NAME', () => quoted(name)).replace('YOUR_NAME', () => quoted(by.replace(/^@/, '')));

// The original room stays first, because the first one is the default. The rest are in order.
const manifestPath = path.join(root, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const js = manifest.content_scripts[0].js;
const start = js.findIndex((f) => f.startsWith('src/rooms/'));
const rooms = js.filter((f) => f.startsWith('src/rooms/'));
js.splice(start, rooms.length, rooms[0], ...[...rooms.slice(1), file].sort());

fs.writeFileSync(full, starter);
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Made ${file} and added it to manifest.json.

See it:    python3 preview/serve.py
           then open http://localhost:4173/index.html#${id}
Check it:  node --test tests/*.test.js`);
