import { useCallback, useEffect, useState } from 'react';

export interface ArcadePreferences {
  soundEnabled: boolean;
  animationMode: 'full' | 'lightweight';
}

const PREFS_KEY = 'cyberquest_arcade_prefs_v1';
const PREFS_EVENT = 'cyberquest:prefs-changed';

export function loadArcadePreferences(): ArcadePreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { soundEnabled: true, animationMode: 'full' };
    const parsed = JSON.parse(raw) as Partial<ArcadePreferences>;
    return {
      soundEnabled: parsed.soundEnabled !== false,
      animationMode: parsed.animationMode === 'lightweight' ? 'lightweight' : 'full',
    };
  } catch {
    return { soundEnabled: true, animationMode: 'full' };
  }
}

export function saveArcadePreferences(next: ArcadePreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(PREFS_EVENT));
  } catch {
    // Ignore storage quota failures
  }
}

export function useArcadePreferences() {
  const [prefs, setPrefs] = useState<ArcadePreferences>(() => loadArcadePreferences());

  useEffect(() => {
    const onChange = () => setPrefs(loadArcadePreferences());
    window.addEventListener(PREFS_EVENT, onChange);
    return () => window.removeEventListener(PREFS_EVENT, onChange);
  }, []);

  const toggleSound = useCallback(() => {
    const current = loadArcadePreferences();
    saveArcadePreferences({ ...current, soundEnabled: !current.soundEnabled });
  }, []);

  const setAnimationMode = useCallback((mode: 'full' | 'lightweight') => {
    const current = loadArcadePreferences();
    saveArcadePreferences({ ...current, animationMode: mode });
  }, []);

  return { prefs, toggleSound, setAnimationMode };
}
