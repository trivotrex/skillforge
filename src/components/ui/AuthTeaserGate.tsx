'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';
import { ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export interface GateBenefit {
  icon: LucideIcon;
  title: string;
  body: string;
}

type PreviewKind = 'dashboard' | 'messages' | 'post-project' | 'settings';

interface AuthTeaserGateProps {
  title: string;
  subtitle: string;
  benefits: GateBenefit[];
  preview: PreviewKind;
  signInHref?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}

const GLASS =
  'border border-sf-border bg-sf-surface shadow-[0_18px_40px_-34px_rgba(31,42,36,0.26)]';

export function AuthTeaserGate({
  title,
  subtitle,
  benefits,
  preview,
  signInHref = '/login',
  secondaryHref = '/',
  secondaryLabel,
}: AuthTeaserGateProps) {
  const { isId } = useLanguage();
  const pathname = usePathname();
  const resolvedSecondaryLabel =
    secondaryLabel ?? (isId ? 'Jelajahi Proyek Terbuka' : 'Explore Open Projects');
  const resolvedSignInHref =
    signInHref === '/login'
      ? `/login?redirect=${encodeURIComponent(pathname || '/dashboard')}`
      : signInHref;

  return (
    <div className="relative isolate flex-1 overflow-hidden bg-sf-canvas min-h-screen text-sf-foreground">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-sf-border bg-sf-surface px-3 py-1.5 text-xs font-medium tracking-tight text-sf-foreground">
            <Lock className="h-3.5 w-3.5 text-sf-action" aria-hidden="true" />
            {isId ? 'Fitur Anggota Kampus Terverifikasi' : 'Verified Campus Member Feature'}
          </span>
          <h1 className="mt-4 text-3xl font-medium leading-[1.05] tracking-[-0.03em] text-[var(--text-primary)] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--sf-text-muted)] sm:text-base">
            {subtitle}
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {benefits.map(({ icon: Icon, title: benefitTitle, body }) => (
            <div
              key={benefitTitle}
              className={`rounded-2xl p-5 ${GLASS} transition-transform duration-200 hover:-translate-y-1`}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--sf-border)]/[0.12] bg-[var(--sf-foreground)]/5 text-[var(--sf-accent-soft)]">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="mt-3 text-sm font-bold text-[var(--sf-foreground)]">{benefitTitle}</h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--sf-text-subtle)]">{body}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href={resolvedSignInHref}
            className="relative z-20 pointer-events-auto sf-btn-primary text-sm"
          >
            {isId ? 'Masuk dengan Akun Kampus' : 'Sign In with Campus Account'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href={secondaryHref} className="sf-btn-secondary text-sm">
            {resolvedSecondaryLabel}
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--sf-text-quiet)]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {isId ? 'Khusus terverifikasi .ac.id & .edu' : '.ac.id & .edu verified only'}
          </span>
        </div>

        {/* Blurred, non-interactive preview of the unlocked experience */}
        <div className="relative mt-10 overflow-hidden rounded-[28px] border border-[var(--sf-border)]/[0.12] bg-[var(--sf-canvas)]/40 p-2.5">
          <div aria-hidden="true" className="pointer-events-none select-none opacity-75 blur-[1.5px] backdrop-blur-md">
            <Preview kind={preview} />
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black/35" />
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
            <span className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[var(--sf-foreground)] ${GLASS}`}>
              <Lock className="h-3.5 w-3.5 text-[var(--sf-accent-soft)]" aria-hidden="true" />
              {isId ? 'Terbuka setelah kamu masuk' : 'Unlocks after you sign in'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Preview({ kind }: { kind: PreviewKind }) {
  const { isId } = useLanguage();
  const shell = 'rounded-[18px] border border-[var(--sf-border)]/[0.1] bg-[var(--sf-surface)]/[0.75] p-4';

  if (kind === 'dashboard') {
    return (
      <div className={shell}>
        <div className="mb-4 flex items-center justify-between">
          <span className="h-3 w-40 rounded-full bg-[var(--sf-foreground)]/15" />
          <span className="h-7 w-24 rounded-lg bg-sky-500/25" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          {(isId ? ['Menunggu', 'Terpilih', 'Diterima'] : ['Pending', 'Shortlisted', 'Accepted']).map((column) => (
            <div key={column} className="space-y-2 rounded-xl bg-[var(--sf-canvas)]/50 p-2.5">
              <span className="text-xs font-medium text-[var(--text-muted)]">{column}</span>
              {[0, 1].map((card) => (
                <div key={card} className="space-y-1.5 rounded-lg border border-[var(--sf-border)]/10 bg-[var(--sf-surface)]/80 p-2.5">
                  <span className="block h-2.5 w-3/4 rounded-full bg-[var(--sf-foreground)]/20" />
                  <span className="block h-2 w-1/2 rounded-full bg-[var(--sf-foreground)]/10" />
                  <div className="flex gap-1 pt-1">
                    <span className="h-4 w-10 rounded bg-sky-500/20" />
                    <span className="h-4 w-8 rounded bg-[var(--sf-foreground)]/10" />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (kind === 'messages') {
    return (
      <div className={`${shell} mx-auto max-w-xl`}>
        <div className="mb-3 flex items-center gap-2 border-b border-[var(--sf-border)]/10 pb-3">
          <span className="h-8 w-8 rounded-full bg-sky-500/25" />
          <div className="space-y-1">
            <span className="block h-2.5 w-28 rounded-full bg-[var(--sf-foreground)]/20" />
            <span className="block h-2 w-20 rounded-full bg-[var(--sf-foreground)]/10" />
          </div>
        </div>
        <div className="space-y-2">
          <span className="ml-auto block h-8 w-2/3 rounded-2xl rounded-tr-sm bg-sky-500/25" />
          <span className="block h-8 w-3/5 rounded-2xl rounded-tl-sm bg-[var(--sf-foreground)]/10" />
          <span className="ml-auto block h-8 w-1/2 rounded-2xl rounded-tr-sm bg-sky-500/25" />
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-[var(--sf-border)]/10 bg-[var(--sf-canvas)]/60 p-2">
          <span className="h-3 flex-1 rounded-full bg-[var(--sf-foreground)]/10" />
          <span className="h-7 w-7 rounded-lg bg-sky-500/30" />
        </div>
      </div>
    );
  }

  if (kind === 'post-project') {
    return (
      <div className={`${shell} mx-auto max-w-xl`}>
        <div className="space-y-2.5">
          <span className="block h-3 w-32 rounded-full bg-[var(--sf-foreground)]/15" />
          <span className="block h-9 w-full rounded-xl border border-[var(--sf-border)]/10 bg-[var(--sf-canvas)]/60" />
          <div className="flex gap-2">
            <span className="h-7 w-24 rounded-lg bg-sky-500/25" />
            <span className="h-7 w-20 rounded-lg bg-[var(--sf-foreground)]/10" />
            <span className="h-7 w-16 rounded-lg bg-[var(--sf-foreground)]/10" />
          </div>
          <span className="block h-16 w-full rounded-xl border border-[var(--sf-border)]/10 bg-[var(--sf-canvas)]/60" />
          <div className="flex gap-1.5">
            <span className="h-5 w-16 rounded-md bg-sky-500/20" />
            <span className="h-5 w-14 rounded-md bg-sky-500/20" />
            <span className="h-5 w-10 rounded-md bg-[var(--sf-foreground)]/10" />
          </div>
          <span className="block h-9 w-36 rounded-xl bg-sky-500/30" />
        </div>
      </div>
    );
  }

  return (
    <div className={`${shell} mx-auto max-w-md`}>
      <div className="flex items-center gap-3 border-b border-[var(--sf-border)]/10 pb-3">
        <span className="h-10 w-10 rounded-xl bg-sky-500/25" />
        <div className="space-y-1">
          <span className="block h-2.5 w-28 rounded-full bg-[var(--sf-foreground)]/20" />
          <span className="block h-2 w-20 rounded-full bg-[var(--sf-foreground)]/10" />
        </div>
      </div>
      <div className="mt-3 space-y-2">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex items-center justify-between rounded-xl border border-[var(--sf-border)]/10 bg-[var(--sf-canvas)]/50 px-3 py-2.5">
            <span className="h-2.5 w-32 rounded-full bg-[var(--sf-foreground)]/15" />
            <span className="h-5 w-9 rounded-full bg-sky-500/25" />
          </div>
        ))}
      </div>
    </div>
  );
}
