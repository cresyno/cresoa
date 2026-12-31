'use client';
import { useEffect } from 'react';

export default function OtaUpdater() {
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { Capacitor } = await import('@capacitor/core');
        if (!Capacitor.isNativePlatform()) return;
        const { CapacitorUpdater } = await import('@capgo/capacitor-updater');

        try { await CapacitorUpdater.notifyAppReady(); } catch {}

        const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
        if (!base) return;
        const builtVersion = process.env.NEXT_PUBLIC_OTA_VERSION || '';
        const manifestUrl = `${base}/storage/v1/object/public/ota/manifest.json?t=${Date.now()}`;
        const res = await fetch(manifestUrl, { cache: 'no-store' });
        if (!res.ok) return;
        const manifest = await res.json();
        if (!manifest || !manifest.version || !manifest.url) return;
        if (manifest.version === builtVersion) return;

        const lastKey = 'cresoa_ota_last_attempt';
        try {
          const last = JSON.parse(localStorage.getItem(lastKey) || 'null');
          if (last && last.version === manifest.version && Date.now() - last.ts < 30 * 60 * 1000) return;
          localStorage.setItem(lastKey, JSON.stringify({ version: manifest.version, ts: Date.now() }));
        } catch {}

        const bundle = await CapacitorUpdater.download({
          url: manifest.url,
          version: manifest.version,
        });
        if (cancelled) return;
        await CapacitorUpdater.next({ id: bundle.id });
      } catch (err) {
        console.warn('OTA check failed:', err);
      }
    })();
    return () => { cancelled = true; };
  }, []);
  const v = process.env.NEXT_PUBLIC_OTA_VERSION;
  return v ? <div style={{ position: "fixed", right: 8, bottom: 80, zIndex: 9999, fontSize: 11, opacity: 0.6, pointerEvents: "none" }}>v{v}</div> : null;
}
