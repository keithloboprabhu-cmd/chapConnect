// Shared by every prototype. ?data=full|empty  ?theme=dark  ?as=junior|chicago|alum1989|twelfth
(() => {
  const q = new URLSearchParams(location.search);
  const theme = q.get('theme') === 'dark'; document.documentElement.classList.toggle('dark', theme);
  const TINT = ['#34476E', '#3F6272', '#4E6650', '#7A4E3E', '#5F4C72', '#625A3E'];
  const initials = n => n.split(' ').map(w => w[0]).filter((_, i, a) => i === 0 || i === a.length - 1).join('');
  const tint = n => TINT[[...n].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0) % TINT.length];
  const ALL = ['Home', 'Find', 'Groups', 'Ask', 'News', 'You'];
  const ICONS = ['M4 11 12 4l8 7v9h-5v-6H9v6H4z', 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4', 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3.200 2.700 3.500 5.500', 'M12 21a9 9 0 1 0-8-5l-1 5 5-1a9 9 0 0 0 4 1zM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.3-1 .8-1 1.700M12 16.500v.1', 'M5 4h14v16H5zM8.500 8.500h7M8.500 12h7M8.500 15.500h4', 'M12 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c.7-4.200 3.500-6 7.500-6s6.800 1.800 7.500 6'];
  window.Kit = {
    data: q.get('data') === 'empty' ? 'empty' : 'full', dark: theme, as: q.get('as') || 'chicago',
    calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
    face: (name, size = 56, you) => `<span class="face" aria-hidden="true" style="width:${size}px;height:${size}px;font-size:${Math.round(size * .36)}px;background:${you ? '#C8102E' : tint(name)}">${you ? 'You' : initials(name)}</span>`,
    year: y => `<span class="year">’${String(y).slice(-2)}</span>`, initials, tint,
    // The app header and phone nav. Call first thing in <body>.
    shell(active = 'Home', tabs = ALL) { document.body.classList.add('has-shell'); document.documentElement.style.setProperty('--tabs', tabs.length);
      const bird = window.BIRD ? `<svg class="shell-bird" viewBox="4 0 246 137" aria-hidden="true"><path d="${BIRD.frames[0].legs}" fill="none" stroke="#F4EEE1" stroke-width="9" stroke-linecap="round"/><path d="${BIRD.body}" fill="#C8102E" stroke="#F4EEE1" stroke-width="7" paint-order="stroke"/></svg>` : '';
      document.body.insertAdjacentHTML('afterbegin', `<header class="shell-top"><div class="shell-in"><div class="shell-row"><span class="shell-word">ChapConnect</span></div><div class="shell-tabs">${tabs.map(t => `<span class="${t === active ? 'on' : ''}">${t}</span>`).join('')}${bird}</div></div><div class="stripe"></div></header><nav class="shell-bottom" aria-label="Sections">${tabs.map(t => `<span class="${t === active ? 'on' : ''}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;margin:0 auto 3px"><path d="${ICONS[ALL.indexOf(t)]}"/></svg>${t}</span>`).join('')}</nav>`);
      const on = document.querySelector('.shell-tabs .on'), b = document.querySelector('.shell-bird'); if (on && b) b.style.left = on.offsetLeft + on.offsetWidth / 2 - 18 + 'px'; },
  };
})();
