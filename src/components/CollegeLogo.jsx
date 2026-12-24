import { useState } from 'react';
import { collegeLogoUrl } from '../utils/collegeDomains';

// Small words left out of a college's initials.
const SKIP = new Set(['of', 'the', 'at', 'and', '&', 'in', 'de', 'la', 'for']);

// "Louisiana State University" → "LSU"; "University of Chicago" → "UC".
function collegeInitials(name = '') {
  const words = String(name).replace(/[:,.()–-]/g, ' ').split(/\s+/).filter(w => w && !SKIP.has(w.toLowerCase()));
  return words.map(w => w[0]).join('').toUpperCase().slice(0, 3) || '?';
}

// A college's logo on a small white tile, like company logos on a résumé
// site. The logo is the college's own site icon, asked for at 128px. Many
// colleges only publish a 16–48px icon, which looks blurry scaled up, so an
// icon that comes back too small for a sharp picture (or doesn't load) is
// replaced by the college's initials.
export default function CollegeLogo({ name, size = 22, className = '' }) {
  const src = name ? collegeLogoUrl(name, 128) : null;
  const [status, setStatus] = useState({});
  const state = src ? status[src] || 'loading' : 'none';
  const tile = `inline-grid shrink-0 place-items-center overflow-hidden rounded-[5px] border ${className}`;

  if (state === 'none' || state === 'low') {
    const initials = collegeInitials(name);
    return (
      <span aria-hidden="true" className={`${tile} border-rule bg-sunken font-sans font-semibold tracking-tight text-ink-muted`}
        style={{ width: size, height: size, fontSize: Math.round(size * (initials.length > 2 ? 0.34 : 0.42)) }}>
        {initials}
      </span>
    );
  }
  const inner = Math.round(size * 0.78);
  // Sharp on a 2× screen needs twice the drawn size; 48px is fine at any size we use.
  const enough = Math.min(48, inner * 2);
  return (
    <span aria-hidden="true" className={`${tile} border-black/10 bg-white`} style={{ width: size, height: size }}>
      <img
        src={src}
        alt=""
        width={inner}
        height={inner}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={(e) => { const ok = e.currentTarget.naturalWidth >= enough; setStatus(s => ({ ...s, [src]: ok ? 'ok' : 'low' })); }}
        onError={() => setStatus(s => ({ ...s, [src]: 'low' }))}
        className="object-contain"
        style={{ width: inner, height: inner, opacity: state === 'ok' ? 1 : 0 }}
      />
    </span>
  );
}
