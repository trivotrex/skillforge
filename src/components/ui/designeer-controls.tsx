'use client';

import React, { useEffect, useId, useRef } from 'react';
import { Check, Search, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '@/context/LanguageContext';

const MotionSpan = motion.span as any;

export interface SegmentedOption<T extends string> {
  id: T;
  label: React.ReactNode;
}

export function SegmentedSwitcher<T extends string>({
  options,
  value,
  onChange,
  className = '',
  ariaLabel,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  className?: string;
  ariaLabel?: string;
}) {
  const { isId } = useLanguage();
  const layoutId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const reduced = useReducedMotion();
  const resolvedAriaLabel = ariaLabel ?? (isId ? 'Pengalih tampilan' : 'View switcher');

  return (
    <div
      role="group"
      aria-label={resolvedAriaLabel}
      className={`inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 ${className}`}
    >
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            aria-pressed={active}
            className={`relative inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[11px] font-semibold transition-colors ${
              active
                ? 'text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {active && (
              <MotionSpan
                layoutId={layoutId}
                className="absolute inset-0 rounded-lg bg-[var(--bg-elevated)]"
                transition={{ duration: reduced ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
            <span className="relative z-10">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function CommandSearchBar({
  value,
  onChange,
  placeholder,
  onClear,
  activeFilterCount = 0,
  children,
  className = '',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onClear?: () => void;
  activeFilterCount?: number;
  children?: React.ReactNode;
  className?: string;
}) {
  const { isId } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const resolvedPlaceholder =
    placeholder ?? (isId ? 'Cari proyek, peran, atau keahlian' : 'Search projects, roles, or skills');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (event.key === '/' && tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <div className="relative min-w-[190px] flex-1">
        <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          ref={inputRef}
          id={id}
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={resolvedPlaceholder}
          className="h-9 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-9 pr-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--sf-action)] focus:outline-none"
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              onClear?.();
              inputRef.current?.focus();
            }}
            aria-label={isId ? 'Hapus pencarian' : 'Clear search'}
            className="absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>
      {activeFilterCount > 0 && (
        <span className="inline-flex h-7 items-center gap-1 rounded-full border border-[var(--sf-action)]/30 bg-[var(--sf-action)]/10 px-2 text-[10px] font-bold text-[var(--text-primary)]">
          <Check className="h-2.5 w-2.5 text-[var(--sf-action)]" />
          {activeFilterCount}
        </span>
      )}
      {children}
    </div>
  );
}
