import { useEffect } from 'react';
import { afterIntro } from '../../lib/intro';

// Bluebonnet breeze. In the generated art each flower is a <use> whose
// transform attribute places it; a CSS rotation on that element would replace
// the placement, so each flower is wrapped in a <g> that keeps the placement
// and the <use> inside is free to sway around its own base (see `.bb` in
// index.css). `data-d` is the flower's position across the art, 0 to 1, so a
// gust can travel left to right.
const FLOWER = /<use href="#([a-z]+lf-(?:bb|pb))" width="12" height="24" transform="translate\((-?[\d.]+) (-?[\d.]+)\)([^"]*)"\/>/g;
const prepared = new Map();

export function breezyMarkup(name, markup, viewBox) {
  if (prepared.has(name)) return prepared.get(name);
  const width = Number(String(viewBox).split(/\s+/)[2]) || 1440;
  const out = markup.replace(
    FLOWER,
    (_, id, x, y, rest) => `<g transform="translate(${x} ${y})${rest}"><use class="bb" data-d="${Math.min(Math.max(Number(x) / width, 0), 1).toFixed(3)}" href="#${id}" width="12" height="24"/></g>`,
  );
  prepared.set(name, out);
  return out;
}

const GUST_TRAVEL = 650; // ms for the gust to cross the whole width
const SWAY = 900; // ms each flower takes to sway and settle

const calm = () => typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOAD_QUERY = '(min-width: 768px)';

/**
 * Whether a breeze in this mode can play on this device. PosterArt only wraps
 * the flowers when it can, so phones (for 'load') and reduced motion keep the
 * plain, lighter markup.
 */
export function breezeWanted(mode) {
  if (!mode || calm()) return false;
  return mode === 'load' ? window.matchMedia(LOAD_QUERY).matches : true;
}

// One gust: every flower leans with the wind, rocks back past upright and
// settles. Web Animations with no fill, so nothing is left behind afterwards.
function gust(svg) {
  const now = performance.now();
  if (Number(svg.dataset.gustUntil || 0) > now) return; // one gust at a time
  const flowers = svg.querySelectorAll('.bb');
  if (!flowers.length || typeof flowers[0].animate !== 'function') return;
  svg.dataset.gustUntil = String(now + GUST_TRAVEL + SWAY);
  flowers.forEach((el, i) => {
    const a = 6 + (i % 3); // a little variety, the same every time
    el.animate(
      [
        { transform: 'rotate(0deg)' },
        { transform: `rotate(${a}deg)`, offset: 0.3 },
        { transform: `rotate(${(-a * 0.45).toFixed(2)}deg)`, offset: 0.62 },
        { transform: `rotate(${(a * 0.15).toFixed(2)}deg)`, offset: 0.85 },
        { transform: 'rotate(0deg)' },
      ],
      { duration: SWAY, delay: Number(el.dataset.d || 0) * GUST_TRAVEL + (i % 5) * 12, easing: 'ease-in-out' },
    );
  });
}

/**
 * Sends a breeze through the flowers in a poster.
 * - 'load': one gust shortly after the poster appears and the intro splash
 *   has lifted (wide screens only, where the flowers are big enough to see
 *   and the device can spare it).
 * - 'view': a gust the first time the poster scrolls into view, and again
 *   whenever a mouse moves onto it.
 * Nothing happens under reduced motion.
 */
export function useBreeze(ref, mode) {
  useEffect(() => {
    const svg = ref.current;
    if (!mode || !svg || calm()) return undefined;

    if (mode === 'load') {
      if (!window.matchMedia(LOAD_QUERY).matches) return undefined;
      // After the intro splash has lifted, so the gust is actually seen.
      let t;
      const cancel = afterIntro(() => { t = window.setTimeout(() => gust(svg), 600); });
      return () => { cancel(); window.clearTimeout(t); };
    }

    const cleanups = [];
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          gust(svg);
          io.disconnect();
        }
      }, { threshold: 0.4 });
      io.observe(svg);
      cleanups.push(() => io.disconnect());
    }
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const onEnter = () => gust(svg);
      svg.addEventListener('pointerenter', onEnter);
      cleanups.push(() => svg.removeEventListener('pointerenter', onEnter));
    }
    return () => cleanups.forEach((fn) => fn());
  }, [ref, mode]);
}
