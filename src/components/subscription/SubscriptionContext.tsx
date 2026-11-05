'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { SubscriptionTier } from '@/types/database';
import { UpgradeModal } from '@/components/UpgradeModal';

export interface UpgradePrompt {
  feature: string;
  title: string;
  description: string;
  recommendedTier?: Exclude<SubscriptionTier, 'free'>;
}

interface SubscriptionPromptContextValue {
  openUpgradeModal: (prompt: UpgradePrompt) => void;
  closeUpgradeModal: () => void;
}

const SubscriptionPromptContext = createContext<SubscriptionPromptContextValue | null>(null);

export function useSubscriptionPrompt() {
  const context = useContext(SubscriptionPromptContext);
  if (!context) {
    throw new Error('useSubscriptionPrompt must be used inside SubscriptionProvider');
  }
  return context;
}

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const [prompt, setPrompt] = useState<UpgradePrompt | null>(null);

  const openUpgradeModal = useCallback((next: UpgradePrompt) => {
    setPrompt(next);
  }, []);

  const closeUpgradeModal = useCallback(() => {
    setPrompt(null);
  }, []);

  const value = useMemo(
    () => ({ openUpgradeModal, closeUpgradeModal }),
    [openUpgradeModal, closeUpgradeModal]
  );

  return (
    <SubscriptionPromptContext.Provider value={value}>
      {children}
      <UpgradeModal prompt={prompt} onClose={closeUpgradeModal} />
    </SubscriptionPromptContext.Provider>
  );
}
