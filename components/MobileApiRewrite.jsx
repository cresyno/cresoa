'use client';
import { useEffect } from 'react';
import { installOfflineFetch } from '@/lib/offlineCache';

export default function MobileApiRewrite() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isNative =
      (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) ||
      window.location.protocol === 'capacitor:' ||
      window.location.protocol === 'ionic:';
    const base = isNative ? (process.env.NEXT_PUBLIC_APP_URL || 'https://app.cresoa.com.ng') : null;
    installOfflineFetch(base);
  }, []);
  return null;
}
