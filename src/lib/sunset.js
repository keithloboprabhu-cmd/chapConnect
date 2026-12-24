// Dark mode as a sunset. Going dark, the sun drops behind the hills and dusk
// comes down the page behind it; going light, it rises and brings the day up.
// The page is really changing theme underneath: this uses a view transition,
// so the old and new page are both on screen and the line between them moves.
// Browsers without view transitions, and anyone who asked for less motion,
// just get the new theme. The keyframes are in index.css under "Sunset".

const HILLS = 'M0 60 C120 20 240 18 380 50 S660 84 820 46 S1080 8 1200 40 V160 H0Z';
const NEAR = 'M0 104 C180 66 330 72 520 100 S900 124 1200 84 V160 H0Z';

export function sunset(toDark, apply) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm || document.hidden || !document.startViewTransition || document.documentElement.dataset.sunset) {
    apply();
    return;
  }
  const scene = document.createElement('div');
  scene.className = 'sunset-scene';
  scene.setAttribute('aria-hidden', 'true');
  scene.innerHTML = `<i class="sunset-bands"></i><i class="sunset-sun"></i>
    <svg class="sunset-hills" viewBox="0 0 1200 160" preserveAspectRatio="none"><path d="${HILLS}" fill="#2B3A6B"/><path d="${NEAR}" fill="#102047"/></svg>`;
  document.documentElement.dataset.sunset = toDark ? 'down' : 'up';
  document.body.append(scene);
  const done = () => { scene.remove(); delete document.documentElement.dataset.sunset; };
  document.startViewTransition(apply).finished.then(done, done);
}
