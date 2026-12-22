// Say what your room is, in a line.
OnlyWriter.room({
  id: 'ROOM_ID',
  name: 'ROOM_NAME',
  by: 'YOUR_NAME',

  paint(art, L) {
    const { W, u, facing } = art;
    art.wall('#46505a');

    // Cut a window you can see out of. Whatever you draw inside() stays within it.
    const x0 = W * 0.03;
    const x1 = W * 0.97;
    const glass = art.box(x0, L.winTop, x1 - x0, L.winBottom - L.winTop, 20 * u);
    art.cut(glass, () => {
      for (const k of [0.33, 0.67]) {
        const x = x0 + (x1 - x0) * k;
        art.line((c) => { c.moveTo(x, L.winTop); c.lineTo(x, L.winBottom); }, 8 * u, '#2a3036', facing(0.4, 0));
      }
    });
    art.line(glass, 14 * u, '#8b949c', facing(0, -0.3));

    // Every room has these two. Pass colors to make them yours.
    art.desk({ top: '#8f6f4c', front: '#a0805a' });
    art.shelf();

    // Things on the desk. L.on(across, depth) picks the spot.
    art.plant(L.on(0.085, 0.45));
    art.cat(L.on(0.28, 0.66), { fur: '#1f1c25' });
    art.mug(L.on(0.75, 0.6));

    // Last, so its light falls on everything.
    art.lamp({ shade: '#8a4f7d', rim: '#d3a5c8' });
  },

  // What's outside, one sheet at a time, furthest first.
  view(view) {
    view.layer().hills({ depth: 1, low: 0.2, high: 0.45 });
    view.layer().buildings({ depth: 3, min: 0.06, max: 0.2 });
  },
});
