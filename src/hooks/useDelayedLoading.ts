'use client';

import { useEffect, useState } from 'react';

/**
 * Spinner / Skeleton Delay (300ms default).
 * Prevents jarring loading flashes on fast responses by waiting `delayMs`
 * before exposing a loading indicator.
 */
export function useDelayedLoading(isLoading: boolean, delayMs: number = 300): boolean {
  const [showLoading, setShowLoading] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setShowLoading(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setShowLoading(true);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isLoading, delayMs]);

  return isLoading && showLoading;
}
