'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

interface TopBannerGateValue {
  /** Id of the banner currently occupying the top slot, or null if none. */
  activeId: string | null;
  /** Claim the top slot for a banner. Returns true if this banner owns the slot. */
  claim: (id: string) => boolean;
  release: (id: string) => void;
}

const TopBannerGateContext = createContext<TopBannerGateValue | null>(null);

/**
 * Ensures at most one dismissible banner renders above the sticky navbar.
 * Banners render nothing until `claim(id)` returns true in an effect, so the
 * first visible banner (announcement first in the tree) wins the slot.
 */
export function TopBannerGate({ children }: { children: React.ReactNode }) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const claim = useCallback((id: string) => {
    let won = false;
    setActiveId((current) => {
      if (current === null || current === id) {
        won = true;
        return id;
      }
      return current;
    });
    return won;
  }, []);

  const release = useCallback((id: string) => {
    setActiveId((current) => (current === id ? null : current));
  }, []);

  const value = useMemo(() => ({ activeId, claim, release }), [activeId, claim, release]);
  return <TopBannerGateContext.Provider value={value}>{children}</TopBannerGateContext.Provider>;
}

/** Returns whether the top banner slot is available to the given banner id. */
export function useTopBannerSlot(id: string, wantsSlot: boolean): boolean {
  const gate = useContext(TopBannerGateContext);
  const [owns, setOwns] = useState(false);

  React.useEffect(() => {
    if (!gate) return;
    if (!wantsSlot) {
      if (owns) {
        setOwns(false);
        gate.release(id);
      }
      return;
    }
    if (owns) return;
    if (gate.claim(id)) setOwns(true);
  }, [gate, id, wantsSlot, owns]);

  React.useEffect(() => {
    return () => {
      if (gate && owns) gate.release(id);
    };
  }, [gate, id, owns]);

  return owns;
}
