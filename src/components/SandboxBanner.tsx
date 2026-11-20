'use client';

import React, { useEffect, useState } from 'react';
import { FlaskConical, LogOut } from 'lucide-react';
import { isSandboxCookieActive } from '@/lib/supabaseClient';

export function SandboxBanner() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    setActive(isSandboxCookieActive());
  }, []);

  if (!active) return null;

  const exitSandbox = () => {
    document.cookie = 'sf_sandbox=; path=/; max-age=0; SameSite=Lax';
    window.location.href = '/';
  };

  return (
    <div className="sticky top-0 z-[120] border-b border-[var(--sf-action)]/30 bg-[var(--sf-rail)]/95 px-4 py-2 text-xs backdrop-blur-md">
      <div className="container mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
          <FlaskConical className="h-3.5 w-3.5 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
          <span>
            <strong>Sandbox Demo Mode</strong> — browsing with pre-seeded campus data (no real account or payment required).
          </span>
        </p>
        <button
          type="button"
          onClick={exitSandbox}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
        >
          <LogOut className="h-3 w-3" aria-hidden="true" />
          Exit Sandbox
        </button>
      </div>
    </div>
  );
}
