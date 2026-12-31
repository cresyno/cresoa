'use client';
import { useEffect } from 'react';

export default function OtaUpdater() {
  useEffect(() => {
    (async () => {
      try {
        const { Capacitor } = await import('@capacitor/core');
        if (!Capacitor.isNativePlatform()) return;
        const { CapacitorUpdater } = await import('@capgo/capacitor-updater');
        await CapacitorUpdater.notifyAppReady();

        const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
        if (!base) return;
        const res = await fetch(`${base}/storage/v1/object/public/ota/manifest.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const m = await res.json();
        if (!m?.version || !m?.url || !m?.checksum) return;
        if (m.version === process.env.NEXT_PUBLIC_OTA_VERSION) return;

        const bundle = await CapacitorUpdater.download({ url: m.url, version: m.version, checksum: m.checksum });
        await CapacitorUpdater.next({ id: bundle.id });
      } catch (err) {
        console.warn('OTA check failed:', err);
      }
    })();
  }, []);
  return null;
}
