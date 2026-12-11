'use client';

import React, { useState } from 'react';
import {
  BadgeCheck,
  CalendarClock,
  ExternalLink,
  GraduationCap,
  MapPin,
  ShieldAlert,
  Ticket,
  Trophy,
  Users,
} from 'lucide-react';
import type { CompetitionMajorDivision, CompetitionMeta } from '@/types/database';
import { ExternalLinkConfirmModal } from '@/components/ui/ExternalLinkConfirmModal';
import { sanitizeExternalUrl } from '@/lib/posterQr';
import { useLanguage } from '@/context/LanguageContext';

export const MAJOR_DIVISIONS: readonly CompetitionMajorDivision[] = [
  'Business & Management (IBM)',
  'Design & Creative (VCD)',
  'Communication & Media',
  'Research & Academic',
  'IT & Tech',
] as const;

export function translateMajorDivision(
  division: CompetitionMajorDivision,
  isId: boolean
): string {
  if (!isId) return division;
  switch (division) {
    case 'IT & Tech':
      return 'IT & Teknologi';
    case 'Business & Management (IBM)':
      return 'Bisnis & Manajemen (IBM)';
    case 'Design & Creative (VCD)':
      return 'Desain & Kreatif (VCD)';
    case 'Communication & Media':
      return 'Komunikasi & Media';
    case 'Research & Academic':
      return 'Riset & Akademik';
  }
}

interface CompetitionMetaPanelProps {
  meta: CompetitionMeta;
  variant: 'compact' | 'full';
}

export function CompetitionMetaPanel({ meta, variant }: CompetitionMetaPanelProps) {
  const { isId } = useLanguage();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const isVerified = meta.trust_tier === 'verified';
  const safeRegUrl = sanitizeExternalUrl(meta.registration_url);

  if (variant === 'compact') {
    return (
      <div className="mt-3 space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded border border-[var(--sf-border-strong)] bg-[var(--sf-surface-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--sf-foreground)]">
            <GraduationCap className="h-3 w-3 text-[var(--sf-action)]" aria-hidden="true" />
            {translateMajorDivision(meta.major_division, isId)}
          </span>
          <span className="rounded bg-[var(--sf-surface-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--sf-text-muted)]">
            {meta.sub_track}
          </span>
          {meta.near_uc && (
            <span className="inline-flex items-center gap-1 rounded border border-[var(--sf-action)]/35 bg-[var(--sf-action)]/10 px-1.5 py-0.5 text-[11px] font-medium text-[var(--sf-action)]">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              {isId ? 'Dekat UC · Jatim' : 'Near UC · East Java'}
            </span>
          )}
          {!isVerified && (
            <span
              title={meta.trust_reason}
              className="inline-flex items-center gap-1 rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300"
            >
              <ShieldAlert className="h-3 w-3" aria-hidden="true" />
              {isId ? 'Komunitas' : 'Community'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5 rounded-md border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] p-2 text-[11px]">
          <div className="min-w-0">
            <span className="flex items-center gap-1 text-[10px] font-medium text-[var(--sf-text-muted)]">
              <Trophy className="h-3 w-3 shrink-0 text-[var(--sf-gold)]" aria-hidden="true" />
              {isId ? 'Hadiah' : 'Prize'}
            </span>
            <p className="mt-0.5 truncate font-semibold text-[var(--sf-foreground)]" title={meta.prize_pool}>
              {meta.prize_pool}
            </p>
          </div>
          <div className="min-w-0 border-l border-[var(--sf-border)] pl-2">
            <span className="flex items-center gap-1 text-[10px] font-medium text-[var(--sf-text-muted)]">
              <Ticket className="h-3 w-3 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
              {isId ? 'Biaya' : 'Fee'}
            </span>
            <p className="mt-0.5 truncate font-semibold text-[var(--sf-foreground)]" title={meta.registration_fee}>
              {meta.registration_fee}
            </p>
          </div>
          <div className="min-w-0 border-l border-[var(--sf-border)] pl-2">
            <span className="flex items-center gap-1 text-[10px] font-medium text-[var(--sf-text-muted)]">
              <Users className="h-3 w-3 shrink-0 text-[var(--sf-text-muted)]" aria-hidden="true" />
              {isId ? 'Tim' : 'Team'}
            </span>
            <p className="mt-0.5 truncate font-semibold text-[var(--sf-foreground)]" title={meta.team_capacity}>
              {meta.team_capacity}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface)] p-4 sm:p-5">
      {/* Classification & Trust Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded border border-[var(--sf-border-strong)] bg-[var(--sf-surface-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--sf-foreground)]">
            <GraduationCap className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
            {translateMajorDivision(meta.major_division, isId)}
          </span>
          <span className="rounded bg-[var(--sf-surface-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--sf-text-muted)]">
            {meta.sub_track}
          </span>
          {meta.near_uc && (
            <span className="inline-flex items-center gap-1 rounded border border-[var(--sf-action)]/35 bg-[var(--sf-action)]/10 px-2 py-0.5 text-xs font-medium text-[var(--sf-action)]">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              {isId ? 'Dekat UC · Jawa Timur' : 'Near UC · East Java'}
            </span>
          )}
        </div>

        {isVerified ? (
          <span className="inline-flex items-center gap-1 rounded border border-[var(--sf-emerald)]/40 bg-[var(--sf-emerald)]/10 px-2 py-0.5 text-xs font-semibold text-[var(--sf-emerald-soft)]">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {isId ? 'Resmi Terverifikasi' : 'Verified Official'}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            {isId ? 'Komunitas / Independen' : 'Community / Independent'}
          </span>
        )}
      </div>

      {/* Trust Audit Evidence */}
      <div
        className={`rounded-md border px-3 py-2 text-xs leading-relaxed ${
          isVerified
            ? 'border-[var(--sf-emerald)]/25 bg-[var(--sf-emerald)]/[0.06] text-[var(--sf-foreground)]'
            : 'border-amber-500/25 bg-amber-500/[0.06] text-[var(--sf-foreground)]'
        }`}
      >
        <span className="font-semibold">
          {isVerified
            ? isId
              ? 'Verifikasi Penyelenggara: '
              : 'Organizer Verification: '
            : isId
              ? 'Catatan Kepercayaan: '
              : 'Trust Note: '}
        </span>
        <span className="text-[var(--sf-text-muted)]">{meta.trust_reason}</span>
      </div>

      {/* Structured 4-Fact Grid */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="rounded-md border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--sf-text-muted)]">
            <Trophy className="h-3.5 w-3.5 text-[var(--sf-gold)]" aria-hidden="true" />
            {isId ? 'Total Hadiah / Prize Pool' : 'Prize Pool'}
          </div>
          <p className="mt-1 text-sm font-semibold text-[var(--sf-foreground)]">
            {meta.prize_pool}
          </p>
        </div>

        <div className="rounded-md border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--sf-text-muted)]">
            <Ticket className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
            {isId ? 'Biaya Pendaftaran' : 'Registration Fee'}
          </div>
          <p className="mt-1 text-sm font-semibold text-[var(--sf-foreground)]">
            {meta.registration_fee}
          </p>
        </div>

        <div className="rounded-md border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--sf-text-muted)]">
            <Users className="h-3.5 w-3.5 text-[var(--sf-text-muted)]" aria-hidden="true" />
            {isId ? 'Kapasitas Tim' : 'Team Capacity'}
          </div>
          <p className="mt-1 text-sm font-semibold text-[var(--sf-foreground)]">
            {meta.team_capacity}
          </p>
        </div>

        <div className="rounded-md border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--sf-text-muted)]">
            <MapPin className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
            {isId ? 'Lokasi & Skala' : 'Location & Scope'}
          </div>
          <p className="mt-1 text-sm font-semibold text-[var(--sf-foreground)]">
            {meta.location_label}
          </p>
        </div>
      </div>

      {/* Rundown / Timeline */}
      {meta.rundown.length > 0 && (
        <div className="space-y-2 border-t border-[var(--sf-border)] pt-3.5">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--sf-text-muted)]">
            <CalendarClock className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
            {isId ? 'Rundown & Linimasa' : 'Rundown & Timeline'}
          </h3>
          <ol className="space-y-1.5">
            {meta.rundown.map((item, idx) => (
              <li
                key={`${item.stage}-${idx}`}
                className="flex flex-col justify-between gap-0.5 rounded bg-[var(--sf-surface-subtle)] px-3 py-2 text-xs sm:flex-row sm:items-center sm:gap-3"
              >
                <span className="font-medium text-[var(--sf-foreground)]">{item.stage}</span>
                <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--sf-text-muted)]">
                  {item.date}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Searchable Keywords */}
      {meta.keywords.length > 0 && (
        <div className="flex flex-wrap gap-1.5 border-t border-[var(--sf-border)] pt-3">
          {meta.keywords.slice(0, 12).map((kw) => (
            <span
              key={kw}
              className="rounded bg-[var(--sf-surface-subtle)] px-2 py-0.5 text-[11px] text-[var(--sf-text-muted)]"
            >
              #{kw}
            </span>
          ))}
        </div>
      )}

      {/* Direct Registration CTA + Contact */}
      {(meta.registration_url || meta.contact) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sf-border)] pt-3.5">
          {meta.contact ? (
            <p className="text-xs text-[var(--sf-text-muted)]">{meta.contact}</p>
          ) : (
            <span />
          )}
          {safeRegUrl && (
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="sf-btn-primary inline-flex h-9 items-center gap-1.5 px-4 text-xs font-semibold cursor-pointer"
            >
              {isId ? 'Daftar Sekarang' : 'Register Now'}
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <ExternalLinkConfirmModal
        isOpen={confirmOpen}
        url={safeRegUrl}
        label={isId ? `Daftar · ${meta.organizer_name}` : `Register · ${meta.organizer_name}`}
        twoStep={false}
        source="cta"
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
