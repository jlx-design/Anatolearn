import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import {
  DEFAULT_THEME, THEME_PRESETS, applyTheme, normalizeTheme, readStoredTheme, resolveMode, writeStoredTheme,
} from '@/lib/themes';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const { user } = useAuth();
  const [theme, setThemeState] = useState(() => readStoredTheme() || DEFAULT_THEME);
  const [preview, setPreview] = useState(null);
  const themeRef = useRef(theme);
  const hadStoredRef = useRef(undefined);
  if (hadStoredRef.current === undefined) hadStoredRef.current = Boolean(readStoredTheme());
  const profileRef = useRef(null);
  const saveTimer = useRef(null);

  const effective = preview || theme;

  useLayoutEffect(() => {
    applyTheme(effective);
  }, [effective]);

  useEffect(() => {
    if (!preview) writeStoredTheme(theme);
  }, [theme, preview]);

  // Follow the operating system when the student chooses "system".
  useEffect(() => {
    if (theme.mode !== 'system') return undefined;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => applyTheme(themeRef.current);
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, [theme.mode]);

  // Load the saved preference from the student's profile, so a new device picks it up.
  useEffect(() => {
    if (!user?.id) {
      profileRef.current = null;
      return undefined;
    }
    let active = true;
    base44.entities.StudentProfile.filter({ created_by_id: user.id }, { limit: 1 })
      .then((page) => {
        if (!active) return;
        const profile = (page.items || [])[0] || null;
        profileRef.current = profile;
        if (profile?.theme_prefs && !hadStoredRef.current) {
          const next = normalizeTheme(profile.theme_prefs);
          themeRef.current = next;
          setThemeState(next);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id]);

  const persist = useCallback((next) => {
    if (!profileRef.current?.id) return;
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      base44.entities.StudentProfile.update(profileRef.current.id, { theme_prefs: next }).catch(() => {});
    }, 700);
  }, []);

  const setTheme = useCallback((patch) => {
    const next = normalizeTheme(
      typeof patch === 'function' ? patch(themeRef.current) : { ...themeRef.current, ...patch },
    );
    themeRef.current = next;
    setThemeState(next);
    persist(next);
  }, [persist]);

  const value = useMemo(() => {
    const mode = resolveMode(effective.mode);
    return {
      theme,
      effective,
      setTheme,
      presets: THEME_PRESETS,
      mode,
      previewState: preview,
      previewTheme: (partial) => setPreview(partial ? normalizeTheme({ ...themeRef.current, ...partial }) : null),
      discardPreview: () => setPreview(null),
      toggleMode: () => setTheme({ mode: mode === 'dark' ? 'light' : 'dark' }),
      reset: () => {
        setPreview(null);
        setTheme(DEFAULT_THEME);
      },
    };
  }, [theme, effective, setTheme, preview]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
}
