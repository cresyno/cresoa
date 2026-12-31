'use client';
import { Suspense, useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import TessaFloatingWidget from '@/components/support/TessaFloatingWidget';
import MobileApiRewrite from '@/components/MobileApiRewrite';
import OfflineBanner from '@/components/OfflineBanner';
import OtaUpdater from '@/components/OtaUpdater';
import { clearOfflineCache } from '@/lib/offlineCache';
import { useFeatureFlag } from '@/lib/useFeatureFlag';
import { supabase } from '@/lib/supabaseClient';

const DEFAULT_LOCK_TIMEOUT_MINUTES = 60;
const ACTIVITY_DEBOUNCE_MS = 5000;

export default function ClientLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const isTessaPage = pathname?.startsWith('/dashboard/tessa');
  const [theme, setTheme] = useState('light');
  const [authChecked, setAuthChecked] = useState(false);
  const tessaAiEnabled = useFeatureFlag('tessa_ai', true);

  // Only gate dashboard + setup — marketing pages render instantly
  const needsAuthCheck =
    pathname?.startsWith('/dashboard') || pathname?.startsWith('/setup');

  // ─── Activity tracking — always active, debounced 5s ───
  useEffect(() => {
    let lastWrite = 0;
    const recordActivity = () => {
      const now = Date.now();
      if (now - lastWrite < ACTIVITY_DEBOUNCE_MS) return;
      lastWrite = now;
      localStorage.setItem('cresoa_lastActivity', String(now));
    };
    window.addEventListener('pointerdown', recordActivity);
    window.addEventListener('keydown', recordActivity);
    return () => {
      window.removeEventListener('pointerdown', recordActivity);
      window.removeEventListener('keydown', recordActivity);
    };
  }, []);

  // ─── Session expiry check — on entering auth-protected pages ───
  useEffect(() => {
    if (!needsAuthCheck) {
      setAuthChecked(true);
      return;
    }
    const check = async () => {
      const lastActivity = Number(localStorage.getItem('cresoa_lastActivity') || 0);
      const timeoutMs =
        (Number(localStorage.getItem('cresoa_lock_timeout_minutes')) ||
          DEFAULT_LOCK_TIMEOUT_MINUTES) *
        60 *
        1000;

      if (lastActivity > 0 && Date.now() - lastActivity > timeoutMs) {
        await supabase.auth.signOut();
        router.replace('/login');
        return;
      }
      localStorage.setItem('cresoa_lastActivity', String(Date.now()));
      setAuthChecked(true);
    };
    check();
  }, [pathname, needsAuthCheck, router]);

  // ─── Visibility resume check — return from background ───
  useEffect(() => {
    if (!needsAuthCheck) return;
    const onVisibility = async () => {
      if (document.visibilityState !== 'visible') return;
      const lastActivity = Number(localStorage.getItem('cresoa_lastActivity') || 0);
      const timeoutMs =
        (Number(localStorage.getItem('cresoa_lock_timeout_minutes')) ||
          DEFAULT_LOCK_TIMEOUT_MINUTES) *
        60 *
        1000;

      if (lastActivity > 0 && Date.now() - lastActivity > timeoutMs) {
        await supabase.auth.signOut();
        router.replace('/login');
      } else {
        localStorage.setItem('cresoa_lastActivity', String(Date.now()));
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [needsAuthCheck, router]);

  // ─── Theme (unchanged) ───
  useEffect(() => {
    const savedTheme = localStorage.getItem('cresoa-theme');
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }, []);

  // ─── Gate: brief spinner while checking session on auth-required pages ───
  // ─── Clear offline cache on sign-in/sign-out (multi-tenant safety) ───
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' || event === 'SIGNED_IN') {
        clearOfflineCache();
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  if (needsAuthCheck && !authChecked) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#081B3D] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <>
      <MobileApiRewrite />
      <OfflineBanner />
      <OtaUpdater />
      {children}
      {pathname?.startsWith('/dashboard') && !isTessaPage && tessaAiEnabled && (
        <Suspense fallback={null}>
          <TessaFloatingWidget />
        </Suspense>
      )}
      <style>{`
        /* ...preserve existing CSS block from Step 1 output... */
      `}</style>
    </>
  );
}
