// How much to draw in each picture, so that motion keeps time with the screen.
// Browsers hand drawing to the graphics chip and return at once, so timing the drawing calls says nothing about
// the real work. The cost is measured by waiting for the chip, which only happens while nothing on screen moves.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), middle = l => [...l].sort((a, b) => a - b)[l.length >> 1];

export class Pace {
  constructor() { this.beat = 1000 / 60; this.cost = 16; this.load = 1; this.rests = []; this.gaps = []; this.last = this.drawn = 0; this.quiet = 0; this.stale = true; this.changed = 0; }
  // Something was changed, so the cost has to be measured again once it stops.
  touch() { this.stale = true; this.changed = performance.now(); }
  // Called on every tick. While the page rests, the time between ticks is the screen's own beat: 8 ms at 120 Hz, 17 ms at 60 Hz.
  tick(now, resting) {
    const gap = now - this.last; this.last = now; this.quiet = resting ? this.quiet + 1 : 0; if (this.quiet < 4 || gap < 3 || gap > 40) return;
    this.rests.push(gap); if (this.rests.length < 9) return; const beat = middle(this.rests); this.rests.shift();
    if (Math.abs(beat - this.beat) > this.beat * .15) { this.load = 1; this.gaps = []; } this.beat = beat;
  }
  // every: how many beats each picture stays up. n: how many renders go into it. Every beat gets a new picture if at least
  // want renders fit in it. Otherwise pictures come at an even 60 a second, or slower only when a single render needs longer.
  plan(want = 2) {
    const c = this.cost * this.load, room = this.beat * .8, most = Math.max(1, Math.round(1000 / 60 / this.beat)); let every = 1;
    while (every < most && room * every < c * want) every++; every = Math.max(every, Math.min(8, Math.ceil(c / room - .05)));
    return { every, n: clamp(Math.floor(room * every / c), 1, 10) };
  }
  // Whether it is time for the next picture.
  due(now, { every }) { return now - this.drawn > (every - .5) * this.beat; }
  // Called for every picture. If they keep coming late, the scene is heavier than measured, so later ones do less.
  drew(now, { every }, moving) {
    const gap = now - this.drawn, on = every * this.beat; this.drawn = now; if (!moving || gap > 400) { this.gaps = []; return; }
    this.gaps.push(gap / on); if (this.gaps.length < 16) return;
    // A single hiccup says nothing about the scene, so the two longest gaps don't count.
    const l = this.gaps.sort((a, b) => a - b).slice(0, 14), late = l.reduce((a, b) => a + b) / 14 > 1.1; this.gaps = []; if (late) this.load = Math.min(4, this.load * 1.3);
  }
  // Times n renders. draw does them, done waits until the graphics chip has finished.
  measure(n, draw, done) { done(); const t = performance.now(); draw(n); done(); this.cost = clamp((performance.now() - t) / n, .3, 400); this.load = 1; this.stale = false; this.gaps = []; }
  get ready() { return this.stale && performance.now() - this.changed > 250; }
}
