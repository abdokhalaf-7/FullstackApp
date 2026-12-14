import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { apiRequest } from '../lib/apiClient';
import {
  DEFAULT_SITE_SETTINGS,
  SiteSettingsContext,
  type PublicContactSettings,
} from './siteSettingsStore';

export const SETTINGS_REVALIDATE_COOLDOWN_MS = 15_000;

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<PublicContactSettings>(
    DEFAULT_SITE_SETTINGS,
  );
  const [isLoading, setIsLoading] = useState(true);
  const lastFetchedAtRef = useRef<number>(0);
  const inFlightRef = useRef<Promise<void> | null>(null);
  const mountedRef = useRef(true);

  const fetchSettings = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force) {
      if (inFlightRef.current) return inFlightRef.current;
      if (
        lastFetchedAtRef.current > 0 &&
        now - lastFetchedAtRef.current < SETTINGS_REVALIDATE_COOLDOWN_MS
      ) {
        return;
      }
    }

    const requestPromise = apiRequest<{ settings: PublicContactSettings }>(
      '/settings/public',
    )
      .then((data) => {
        lastFetchedAtRef.current = Date.now();
        if (mountedRef.current) {
          setSettings(data.settings);
        }
      })
      .catch(() => {
        // Keep current/empty safe defaults without inventing fake phone numbers
      })
      .finally(() => {
        if (inFlightRef.current === requestPromise) {
          inFlightRef.current = null;
        }
        if (mountedRef.current) {
          setIsLoading(false);
        }
      });

    inFlightRef.current = requestPromise;
    return requestPromise;
  }, []);

  const refreshSettings = useCallback(async () => {
    await fetchSettings(true);
  }, [fetchSettings]);

  useEffect(() => {
    mountedRef.current = true;
    void fetchSettings(true);

    const handleFocus = () => {
      void fetchSettings(false);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void fetchSettings(false);
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      mountedRef.current = false;
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchSettings]);

  return (
    <SiteSettingsContext.Provider
      value={{ settings, isLoading, refreshSettings }}
    >
      {children}
    </SiteSettingsContext.Provider>
  );
}
