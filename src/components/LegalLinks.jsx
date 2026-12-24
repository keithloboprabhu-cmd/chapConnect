// Privacy Policy and Terms links for screens without the page footer
// (HillsFooter has its own). Every screen must show one or the other. Plain
// links in a new tab: nobody loses a half-filled form, and it works outside
// the router.
export default function LegalLinks({ className = '' }) {
  return (
    <nav aria-label="Legal" className={`flex flex-wrap items-center justify-center gap-x-5 text-sm text-ink-muted ${className}`}>
      <a href="/privacy" target="_blank" rel="noreferrer" className="py-1.5 underline underline-offset-2 hover:text-ink">Privacy Policy<span className="sr-only"> (opens in a new tab)</span></a>
      <a href="/terms" target="_blank" rel="noreferrer" className="py-1.5 underline underline-offset-2 hover:text-ink">Terms of Service<span className="sr-only"> (opens in a new tab)</span></a>
    </nav>
  );
}
