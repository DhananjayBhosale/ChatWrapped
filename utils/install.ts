// Installing ChatWrapped as a web app (no app store, no APK).
// Chrome and Edge fire "beforeinstallprompt" once, early, so it is caught as soon as the page loads
// (this file is imported by index.tsx) and kept until the Install button is pressed.

import { useEffect, useState } from 'react';

interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let saved: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach(f => f());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); saved = e as InstallPrompt; tell(); });
  window.addEventListener('appinstalled', () => { saved = null; tell(); });
}

export type InstallState =
  /** Opened from the home screen: already installed. */
  | 'installed'
  /** The browser can show its own install box. */
  | 'prompt'
  /** iPhone or iPad: Share, then Add to Home Screen. */
  | 'ios'
  /** Other browsers: their own menu has the option. */
  | 'manual';

const isIOS = () => !/Android/.test(navigator.userAgent) && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

const current = (): InstallState => (standalone() ? 'installed' : saved ? 'prompt' : isIOS() ? 'ios' : 'manual');

export const useInstall = () => {
  const [state, setState] = useState<InstallState>(current);
  useEffect(() => {
    const on = () => setState(current());
    listeners.add(on);
    return () => { listeners.delete(on); };
  }, []);
  const install = async () => {
    if (!saved) return;
    const p = saved;
    await p.prompt();
    const { outcome } = await p.userChoice;
    if (outcome === 'accepted') saved = null;
    setState(current());
  };
  return { state, install, android: /Android/.test(navigator.userAgent) };
};
