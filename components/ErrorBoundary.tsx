import React from 'react';

/** If anything on a screen fails to draw, show a way back instead of an empty page. Nothing is reported anywhere. */
export default class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="min-h-screen bg-paper text-ink grid place-items-center px-5" role="alert">
        <div className="w-full max-w-sm">
          <h1 className="text-section max-md:text-[1.5rem] rise">This screen stopped working</h1>
          <p className="mt-3 text-muted rise-d" style={{ '--d': '70ms' } as React.CSSProperties}>Sorry about that. Your chat was not sent anywhere: it was only ever on this device. Start again and choose the file once more.</p>
          <div className="mt-6 rise-d" style={{ '--d': '140ms' } as React.CSSProperties}><button type="button" onClick={() => location.assign('/')} className="btn-primary">Start again</button></div>
        </div>
      </div>
    );
  }
}
