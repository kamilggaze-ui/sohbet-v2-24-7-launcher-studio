import { useEffect, useRef } from 'react';

/**
 * Polls /version.json and automatically reloads the page when new code
 * is saved in dev mode or deployed in production.
 */
export function useAutoUpdate(intervalMs = 4000): void {
  const versionRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;

    async function checkVersion() {
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (!res.ok || !active) return;
        const data = (await res.json()) as { version?: string };
        if (!data.version || !active) return;

        if (versionRef.current === null) {
          versionRef.current = data.version;
        } else if (versionRef.current !== data.version) {
          window.location.reload();
        }
      } catch {
        // Ignore transient network errors while polling
      }
    }

    checkVersion();
    const timer = window.setInterval(checkVersion, intervalMs);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [intervalMs]);
}
