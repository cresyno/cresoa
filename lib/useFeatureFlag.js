'use client';
import { useEffect, useState } from 'react';

const CACHE_KEY = 'cresoa_flags_v1';
const DEFAULT_FLAGS = {
  tessa_ai: true,
  homepage_banner: true,
};

let memoryFlags = null;
let inflight = null;

function readStoredFlags() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch { return null; }
}

function writeStoredFlags(flags) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(flags));
  } catch {}
}

function getInitialFlags() {
  if (memoryFlags) return memoryFlags;
  const stored = readStoredFlags();
  if (stored) {
    memoryFlags = { ...DEFAULT_FLAGS, ...stored };
    return memoryFlags;
  }
  return { ...DEFAULT_FLAGS };
}

async function fetchFlags() {
  if (inflight) return inflight;
  inflight = fetch('/api/config')
    .then(r => r.ok ? r.json() : null)
    .then(data => {
      if (data && data.flags && typeof data.flags === 'object') {
        const merged = { ...DEFAULT_FLAGS, ...data.flags };
        memoryFlags = merged;
        writeStoredFlags(merged);
        return merged;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => { inflight = null; });
  return inflight;
}

export function useFeatureFlags() {
  const [flags, setFlags] = useState(getInitialFlags);

  useEffect(() => {
    let active = true;
    fetchFlags().then(next => {
      if (active && next) setFlags(next);
    });
    return () => { active = false; };
  }, []);

  return flags;
}

export function useFeatureFlag(name, fallback = true) {
  const flags = useFeatureFlags();
  if (typeof flags?.[name] === 'boolean') return flags[name];
  return fallback;
}

export function getFeatureFlagSync(name, fallback = true) {
  const flags = getInitialFlags();
  return typeof flags?.[name] === 'boolean' ? flags[name] : fallback;
}
