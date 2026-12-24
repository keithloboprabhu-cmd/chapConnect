import { useId } from 'react';

// The ChapConnect mark: two nested Cs (Chap + Connect). The outer C is the
// roadrunner: its top end grows a crest, eye and beak. Colours come from the
// --logo-* tokens so the mark follows the scheme and theme. On the navy field
// the bird turns light and the inner C takes the red, since red detail on navy
// is too low-contrast to read. onPaper is for the poster panels, which stay
// light in both themes: there the inner C stays navy even in dark mode.
export default function ChapLogo({ onNavy = false, onPaper = false, className = 'h-8 w-auto', title = 'ChapConnect' }) {
  const maskId = `chap-eye-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const bird = onNavy ? 'var(--logo-a-on-navy)' : 'var(--logo-b)';
  const inner = onNavy ? 'var(--logo-b-on-navy)' : onPaper ? '#102047' : 'var(--logo-a)';
  return (
    <svg viewBox="12 -14 226 227" className={className} role="img" aria-label={title || undefined} aria-hidden={title ? undefined : true}>
      <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="-20" width="250" height="240">
        <rect x="0" y="-20" width="250" height="240" fill="#fff" />
        <circle cx="179.7" cy="42.1" r="5" fill="#000" />
      </mask>
      <path d="M146.7 76 A50 50 0 1 0 146.7 148" fill="none" stroke={inner} strokeWidth="22" />
      <g fill={bird} mask={`url(#${maskId})`}>
        <path d="M171.7 50.1 A86 86 0 1 0 171.7 173.9" fill="none" stroke={bird} strokeWidth="26" />
        <circle cx="175.7" cy="46.1" r="19" />
        <path d="M183.7 34.1 L233.7 48.1 L185.7 56.1 Z" stroke={bird} strokeWidth="3" strokeLinejoin="round" />
        <path d="M175.7 29.1 Q167.7 2.1 147.7 -11.9 Q153.7 6.1 155.7 18.1 Q143.7 -1.9 125.7 -5.9 Q137.7 8.1 143.7 20.1 Q125.7 6.1 105.7 6.1 Q127.7 20.1 141.7 36.1 Z" />
      </g>
    </svg>
  );
}
