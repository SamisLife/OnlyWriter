(() => {
  const real = OnlyWriter.Room.prototype.currentHour;
  OnlyWriter.Room.prototype.currentHour = function currentHour() {
    const m = location.hash.match(/hour=([\d.]+)/);
    return m ? +m[1] : real.call(this);
  };
})();
