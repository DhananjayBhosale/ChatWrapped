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
      <div className="min-h-screen bg-cream text-ink grid place-items-center px-6" role="alert">
        <div className="max-w-md text-center">
          <h1 className="font-bold text-3xl leading-tight">Something went wrong on this screen</h1>
          <p className="text-lg mt-3">Your chat was not sent anywhere: it was only ever on this device. Start again and choose the file once more.</p>
          <button type="button" onClick={() => location.assign('/')} className="mt-6 h-14 px-6 rounded-full bg-ink text-cream font-semibold text-lg">Start again</button>
        </div>
      </div>
    );
  }
}
