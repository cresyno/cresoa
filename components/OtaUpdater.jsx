'use client';
import { useEffect, useState } from 'react';

export default function OtaUpdater() {
  const [status, setStatus] = useState('starting');

  useEffect(() => {
    (async () => {
      try {
        const { Capacitor } = await import('@capacitor/core');
        if (!Capacitor.isNativePlatform()) return setStatus('');
        const { CapacitorUpdater } = await import('@capgo/capacitor-updater');
        await CapacitorUpdater.notifyAppReady();

        const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
        if (!base) return setStatus('no Supabase URL');
        setStatus('checking');
        const res = await fetch(`${base}/storage/v1/object/public/ota/manifest.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return setStatus(`manifest HTTP ${res.status}`);
        const m = await res.json();
        if (m.version === process.env.NEXT_PUBLIC_OTA_VERSION) return setStatus('up to date');

        setStatus(`downloading ${m.version}`);
        const bundle = await CapacitorUpdater.download({ url: m.url, version: m.version, checksum: m.checksum });
        await CapacitorUpdater.next({ id: bundle.id });
        setStatus(`${m.version} ready, press Home then reopen`);
      } catch (err) {
        setStatus(`error: ${err?.message || err}`);
      }
    })();
  }, []);

  if (!status) return null;
  return (
    <div style={{ position: 'fixed', left: 8, right: 8, bottom: 100, zIndex: 9999, fontSize: 11, padding: 6, background: '#000', color: '#fff' }}>
      v{process.env.NEXT_PUBLIC_OTA_VERSION || '?'} | {status}
    </div>
  );
}
