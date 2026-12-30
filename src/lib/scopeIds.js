// Each copy of a poster gets its own ids. The intro splash draws the hero over
// the Home page's copy, and with shared ids the Home copy's clip paths pointed
// at the splash's; once the splash faded to visibility:hidden they clipped to
// nothing and the cliffs went bare until it unmounted.
export const scopeIds = (markup, prefix) => markup
  .replace(/(\s)id="/g, `$1id="${prefix}`)
  .replace(/url\(#/g, `url(#${prefix}`)
  .replace(/href="#/g, `href="#${prefix}`);
