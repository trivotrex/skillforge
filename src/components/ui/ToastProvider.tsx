'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import SwipeToast from './SwipeToast';
import { useTheme } from '@/components/theme/ThemeProvider';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
  duration?: number;
}

interface ToastItem extends ToastInput {
  id: string;
}

interface ToastContextValue {
  notify: (toast: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);
let nextToastId = 0;

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return context;
}

const TONES = {
  success: {
    lightFuse: '#1f6f4a',
    darkFuse: '#34d399',
    lightIcon: 'text-emerald-600',
    darkIcon: 'text-[var(--sf-emerald-soft)]',
    Icon: CheckCircle2,
  },
  error: {
    lightFuse: '#7f3b3b',
    darkFuse: '#fb7185',
    lightIcon: 'text-rose-600',
    darkIcon: 'text-[var(--sf-maroon)]',
    Icon: AlertCircle,
  },
  info: {
    lightFuse: '#1d4f91',
    darkFuse: '#38bdf8',
    lightIcon: 'text-blue-700',
    darkIcon: 'text-[var(--sf-accent-soft)]',
    Icon: Info,
  },
} as const;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((input: ToastInput) => {
    const id = `toast-${(nextToastId += 1)}`;
    setToasts((current) => [
      ...current.slice(-2),
      { tone: 'info', ...input, id },
    ]);
  }, []);

  const remove = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-4 z-[120] flex w-[min(356px,calc(100vw-2rem))] flex-col gap-0 sm:bottom-7 sm:right-6">
        {toasts.map((toast) => {
          const tone = TONES[toast.tone ?? 'info'];
          const Icon = tone.Icon;
          const fuseColor = isDark ? tone.darkFuse : tone.lightFuse;
          const iconClass = isDark ? tone.darkIcon : tone.lightIcon;
          return (
            <div key={toast.id} className="pointer-events-auto">
              <SwipeToast
                inline
                open
                title={toast.title}
                description={toast.description}
                icon={<Icon className={`h-4 w-4 ${iconClass}`} aria-hidden="true" />}
                duration={
                  toast.duration ?? (toast.tone === 'error' ? 6000 : toast.tone === 'success' ? 4200 : 4000)
                }
                background={isDark ? '#131624' : '#f3f0ea'}
                color={isDark ? '#f8fafc' : '#1f2a24'}
                fuseColor={fuseColor}
                width={356}
                radius={14}
                closeButton
                pauseOnHover
                onClose={() => remove(toast.id)}
              />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
