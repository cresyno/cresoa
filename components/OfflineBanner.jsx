'use client';
import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function OfflineBanner() {
  const [state, setState] = useState(null); // 'offline' | 'weak' | 'restored' | null

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let wasOffline = false;
    let restoredTimer = null;
    let weakTimer = null;

    const goOffline = () => {
      wasOffline = true;
      if (restoredTimer) { clearTimeout(restoredTimer); restoredTimer = null; }
      setState('offline');
    };

    const goOnline = () => {
      if (!wasOffline) return;
      setState('restored');
      restoredTimer = setTimeout(() => {
        setState(null);
        wasOffline = false;
      }, 2000);
    };

    const onOffline = () => goOffline();
    const onOnline = () => goOnline();
    const onFallback = (e) => {
      const isOff = e && e.detail && e.detail.isOffline;
      if (isOff) { goOffline(); return; }
      if (!wasOffline) {
        setState('weak');
        if (weakTimer) clearTimeout(weakTimer);
        weakTimer = setTimeout(() => setState((s) => (s === 'weak' ? null : s)), 15000);
      }
    };

    // Initial check
    if (typeof navigator !== 'undefined' && navigator.onLine === false) goOffline();

    // Android WebView reliability — poll navigator.onLine
    const poll = setInterval(() => {
      if (typeof navigator === 'undefined') return;
      if (navigator.onLine === false) {
        if (!wasOffline) goOffline();
      } else if (wasOffline) {
        goOnline();
      }
    }, 4000);

    const onVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false && !wasOffline) goOffline();
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('cresoa:cache-fallback', onFallback);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(poll);
      if (restoredTimer) clearTimeout(restoredTimer);
      if (weakTimer) clearTimeout(weakTimer);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('cresoa:cache-fallback', onFallback);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  if (!state) return null;

  const cfg = {
    offline:  { bg: '#FEF3C7', color: '#92400E', Icon: AlertTriangle, text: 'You are offline — showing saved data' },
    weak:     { bg: '#FEF3C7', color: '#92400E', Icon: AlertTriangle, text: 'Weak connection — showing saved data' },
    restored: { bg: '#D1FAE5', color: '#065F46', Icon: CheckCircle2, text: 'Back online' },
  }[state];
  if (!cfg) return null;
  const { bg, color, Icon, text } = cfg;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[60] flex items-center justify-center gap-2 pb-2 px-4 text-xs font-bold animate-fade-in"
      style={{ background: bg, color, paddingTop: 'max(8px, env(safe-area-inset-top, 8px))' }}
    >
      <Icon className="w-4 h-4" />
      <span>{text}</span>
    </div>
  );
}
