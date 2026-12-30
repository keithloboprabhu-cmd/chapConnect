import { Component } from 'react';

/** If a page breaks, say so and offer a way back, instead of a blank screen. */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="grid min-h-[100dvh] place-items-center bg-canvas p-6">
        <div className="max-w-md" role="alert">
          <h1 className="font-heading text-3xl text-ink">This page stopped working.</h1>
          <p className="mt-2 mb-5 text-ink-muted">It’s our mistake, not yours. Anything you saved is still saved.</p>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload the page</button>
        </div>
      </main>
    );
  }
}
