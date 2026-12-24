import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ChapLogo from '../components/ChapLogo';
import { HillsFooter } from '../components/hills';
import { LEGAL } from '../legal/legalConfig';
import { privacySections } from '../legal/privacy';
import { termsSections } from '../legal/terms';

const DOCS = {
  privacy: { title: 'Privacy Policy', other: { to: '/terms', label: 'Terms of Service' }, sections: privacySections },
  terms: { title: 'Terms of Service', other: { to: '/privacy', label: 'Privacy Policy' }, sections: termsSections },
};

// /privacy and /terms: one readable column with a contents list beside it on
// wide screens. Readable without signing in.
export default function LegalPage({ doc }) {
  const d = DOCS[doc];
  const { hash } = useLocation();
  const sections = d.sections();
  useEffect(() => {
    document.title = `${d.title} · ChapConnect`;
    // Land on the section a link points to (/terms#member-info), else the top.
    const target = hash && document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [d.title, hash]);

  return (
    <div className="min-h-[100dvh] bg-canvas flex flex-col">
      <header className="border-b border-rule">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" /> ChapConnect
          </Link>
          <ChapLogo onPaper className="h-9 w-auto" />
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Contents" className="hidden lg:block">
          <div className="sticky top-8">
            <p className="mb-2 text-sm font-semibold text-ink">Contents</p>
            <ol className="space-y-1.5 text-sm">
              {sections.map((s) => (
                <li key={s.id}><a href={`#${s.id}`} className="text-ink-muted hover:text-ink hover:underline underline-offset-4">{s.title}</a></li>
              ))}
            </ol>
            <p className="mt-6 text-sm"><Link to={d.other.to} className="font-medium text-action-text underline underline-offset-4">{d.other.label}</Link></p>
          </div>
        </nav>

        <article className="legal-doc min-w-0 max-w-[68ch]">
          <h1 className="font-heading text-4xl leading-tight text-ink">{d.title}</h1>
          <p className="mt-2 text-sm text-ink-muted">Effective {LEGAL.effectiveDate}</p>
          <details className="mt-6 border border-rule bg-surface px-4 py-3 lg:hidden">
            <summary className="cursor-pointer text-sm font-semibold text-ink">Contents</summary>
            <ol className="text-sm">
              {sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}
            </ol>
          </details>
          {sections.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-6">
              <h2 id={`${s.id}-h`}>{s.title}</h2>
              {s.body}
            </section>
          ))}
          <p className="mt-10 border-t border-rule pt-5 text-sm text-ink-muted">
            See also our <Link to={d.other.to} className="font-medium text-action-text underline underline-offset-4">{d.other.label}</Link>.
          </p>
        </article>
      </main>

      <HillsFooter inner="max-w-5xl px-4 sm:px-6" />
    </div>
  );
}
