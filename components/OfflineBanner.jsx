'use client';
import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function OfflineBanner() {
  const [state, setState] = useState(null); // 'offline' | 'weak' | 'restored' | null
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const onOffline = () => { setState('offline'); setWasOffline(true); };
    const onOnline = () => {
      setState(wasOffline ? 'restored' : null);
      if (wasOffline) setTimeout(() => setState(null), 2000);
    };
    const onFallback = (e) => {
      const isOff = e && e.detail && e.detail.isOffline;
      if (isOff) { setState('offline'); setWasOffline(true); }
      else {
        setState('weak');
        clearTimeout(window.__cresoaWeakTimer);
        window.__cresoaWeakTimer = setTimeout(() => setState(null), 15000);
      }
    };

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setState('offline'); setWasOffline(true);
    }

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('cresoa:cache-fallback', onFallback);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('cresoa:cache-fallback', onFallback);
    };
  }, [wasOffline]);

  if (!state) return null;

  const cfg = {
    offline:  { bg: '#FEF3C7', color: '#92400E', Icon: AlertTriangle, text: 'You are offline — showing saved data' },
    weak:     { bg: '#FEF3C7', color: '#92400E', Icon: AlertTriangle, text: 'Weak connection — showing saved data' },
    restored: { bg: '#D1FAE5', color: '#065F46', Icon: CheckCircle2,   text: 'Back online' },
  }[state];
  if (!cfg) return null;
  const { bg, color, Icon, text } = cfg;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[60] flex items-center justify-center gap-2 py-2 px-4 text-xs font-bold animate-fade-in"
      style={{ background: bg, color }}
    >
      <Icon className="w-4 h-4" />
      <span>{text}</span>
    </div>
  );
}
