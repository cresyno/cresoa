'use client';
import { useEffect } from 'react';

export default function MobileApiRewrite() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isNative =
      (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function'
        && window.Capacitor.isNativePlatform()) ||
      window.location.protocol === 'capacitor:' ||
      window.location.protocol === 'ionic:';

    if (!isNative) return;

    const base = process.env.NEXT_PUBLIC_APP_URL || 'https://app.cresoa.com.ng';
    if (window.__cresoaFetchPatched) return;
    window.__cresoaFetchPatched = true;

    const originalFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      if (typeof input === 'string' && input.startsWith('/api/')) {
        return originalFetch(`${base}${input}`, init);
      }
      return originalFetch(input, init);
    };
  }, []);

  return null;
}
