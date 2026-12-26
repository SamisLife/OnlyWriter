# Contributing

Rooms, fixes and ideas are all welcome. For anything big, open an issue first so nobody's time is wasted.

## Add a room

A room is one file that draws a place to write in. You need Python 3 and Node 20 or newer, and there's nothing to install.

1. Fork the repo and get your copy:
   ```bash
   git clone https://github.com/YOUR-NAME/OnlyWriter.git
   ```
2. In that folder, start your room. This makes a working one for you to change:
   ```bash
   node tools/new-room.js "Tree house" your-github-name
   ```
3. Start the preview, then open the link that step 2 printed:
   ```bash
   python3 preview/serve.py
   ```
4. Change `src/rooms/tree-house.js` and refresh to see it. Type to bring up the lamp. Add `&hour=8` to the link for the morning.
5. Check it:
   ```bash
   node --test tests/*.test.js
   ```
6. Open a pull request with a screenshot. Once it's merged, your room is in the extension with your name on it, and has its own link to share.

### What makes a good room

- **It's quiet until you write.** At rest a room is dim and grey. The lamp and the lights outside bring the color, and the engine does that for you.
- **It has a cat.** Every room so far has one somewhere. It can be asleep, made of china or floating past.
- **It leaves the middle alone.** The post box covers it, and the sidebar covers the left when nobody's typing. The desk, the lower part of the window and the right side are what people see most.
- **It's your own.** No logos, brands or copied artwork.
- **It only draws.** Rooms run on X's page, so they can't load anything, link anywhere or touch the page. The tests check for this, and so does whoever reviews it.

Ideas nobody has made yet: a lighthouse, a tree house, a submarine, a cabin in the snow, a library after closing, a diner at 3 am, a greenhouse.

### How a room works

```js
OnlyWriter.room({
  id: 'tree-house',        // the same as the file name
  name: 'Tree house',
  by: 'your-github-name',
  paint(art, L) { },       // everything indoors
  view(view, L) { },       // everything outside
});
```

You paint in ordinary colors, as if the lights were on. The engine turns it into characters and lights it.

**Indoors.** `L` has the positions in pixels: `W`, `H`, `winTop`, `winBottom`, `sill`, `deskBack`, `deskFront`, `shelfTop` and `shelfBottom`. `L.on(across, depth)` is a spot on the desk. Multiply sizes by `art.u`, so the room fits any window.

| Tool | What it does |
|---|---|
| `art.shape(path, color, facing)` | Fills a shape |
| `art.line(path, width, color, facing)` | Draws a line |
| `art.rect(x, y, w, h)`, `art.box(x, y, w, h, corner)`, `art.oval(x, y, rx, ry)` | Ready-made paths. You can also write your own: `(c) => { c.moveTo(…); c.lineTo(…); }` |
| `art.facing(x, y)` | Which way a surface points, so the light lands properly. `(0, -1)` is up, `(-1, 0)` is left |
| `art.round(x0, x1)` | Use in place of `facing` for something curved, like a cup |
| `art.cut(path, inside)` | Cuts a window |
| `art.wall(color)`, `art.desk({…})`, `art.shelf({…})`, `art.lamp({…})` | The furniture. Every room needs the last three |
| `art.cat(spot, {…})`, `art.mug(spot)`, `art.books(spot)`, `art.plant(spot)`, `art.pencils(spot)` | Things for the desk |
| `art.steam(x, y)` | Steam rising from a point |
| `art.rand()` | A random number that's the same every time |

**Outside.** The view is drawn straight onto the grid of characters, in columns and rows. `view.cols` is the width, `view.base` is the lowest row you can see, and `view.tall` is the height of the window in rows. Make a sheet with `view.layer()`, furthest first, and draw on it:

| Tool | What it does |
|---|---|
| `layer.put(column, row, {…})` | Fills one character. `depth` is 1 (far) to 3 (near). `light` from 0 to 0.5 makes it a light that writing switches on, and lower ones wake first |
| `layer.block(column, row, w, h, {…})` | Fills a rectangle |
| `layer.buildings({…})`, `layer.hills({…})`, `layer.stars()` | Ready-made scenery |
| `layer.sign(column, row, 'RAMEN', { color: 'pink' })` | A sign that lights up. Colors are amber, cream, pink, blue, green and red |
| `layer.beacon(column, row)` | A slow red blink |

`glow` in `layer.put` is brightness that's always there. Add `flow: { along, lane, speed, heat }` to make it move, like the gas in [black-hole.js](src/rooms/black-hole.js): bright patches travel along it, and `heat` is how much writing warms it.

`view.layer({ speed: 2 })` makes a sheet that slides past, like the hills in [night-train.js](src/rooms/night-train.js).

**Extras.** All optional:

- `layout(W, H, u)` moves the window, desk or lamp. Return only what you change.
- `sway(time)` returns 0 to 1 and moves one thing. Read it in `paint` as `art.sway`, and say which part moves with `art.moves(left, top, right, bottom)`. The cat does this for you.
- `sound: { rain: 1, air: 0.5 }` is what it sounds like: `rain`, `air`, `train` and `hum`, each from 0 to 1. Rain is only heard while it's raining. That's also what you get if you leave it out.
- `sky(sky)` changes the weather and sky, and `hour: 23` stops the clock. See [space-station.js](src/rooms/space-station.js) for both.

The rooms that are already there are the best examples. Borrow anything from them.

## Fix something

If X changed and something broke, start with `src/x/bridge.js`, the only file that knows how X's page is put together. The README explains [how to run it all](README.md#working-on-it). Please run the tests before you open a pull request.

By contributing, you agree that your work is shared under the [MIT license](LICENSE).
