// A person's initials in a muted circle, for cards and lists where the cartoon
// Chap would look out of place. The colour comes from their id, so it stays the
// same everywhere. All six tints keep white text above 4.5:1 contrast.
const TINTS = ['#34476E', '#3F6272', '#4E6650', '#7A4E3E', '#5F4C72', '#625A3E'];

function initialsOf(name = '') {
  const words = String(name).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  return ((words[0][0] || '') + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
}

function tintOf(seed = '') {
  let h = 0;
  for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length];
}

export default function InitialsAvatar({ name, seed, size = 44, className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-grid shrink-0 select-none place-items-center rounded-full font-sans font-semibold text-white ${className}`}
      style={{ width: size, height: size, background: tintOf(seed || name), fontSize: Math.round(size * 0.38), letterSpacing: '0.01em' }}
    >
      {initialsOf(name)}
    </span>
  );
}
