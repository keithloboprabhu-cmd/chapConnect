// The intro splash covers the page for its first couple of seconds. A moment
// that should be seen (the hero hiker, the first breeze) waits for it with
// `afterIntro`, which reads the splash's own CSS animation rather than copying
// its timing, so it follows any change to the splash.

/**
 * Calls `cb` once the intro splash has finished lifting, or on the next tick
 * if there is no splash. Returns a cancel function, for effect cleanup.
 */
export function afterIntro(cb) {
  let live = true;
  const run = () => { if (live) cb(); };
  const splash = typeof document !== 'undefined' ? document.querySelector('.intro-splash') : null;
  const anim = splash?.getAnimations?.().find((a) => a.animationName === 'intro-out');
  if (anim && anim.playState !== 'finished') {
    // `finished` rejects if the splash is removed early; go ahead then too.
    anim.finished.then(run, run);
  } else {
    const t = setTimeout(run, 0);
    return () => { live = false; clearTimeout(t); };
  }
  return () => { live = false; };
}
