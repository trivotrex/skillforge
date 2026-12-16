'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Megaphone, Pin, X } from 'lucide-react';
import type { AnnouncementTone, SiteAnnouncement } from '@/types/database';
import { useLanguage } from '@/context/LanguageContext';
import { sanitizeExternalHref } from '@/lib/safeUrl';
import { useTopBannerSlot } from '@/components/banners/TopBannerGate';

const TONE_STYLES: Record<AnnouncementTone, string> = {
  info: 'border-sky-500/25 bg-sky-500/10 text-[var(--text-primary)]',
  success: 'border-emerald-500/25 bg-emerald-500/10 text-[var(--text-primary)]',
  warning: 'border-amber-500/30 bg-amber-500/10 text-[var(--text-primary)]',
  urgent: 'border-rose-500/35 bg-rose-500/12 text-[var(--text-primary)]',
};

const TONE_ICON_COLORS: Record<AnnouncementTone, string> = {
  info: 'text-[var(--sf-accent-soft)]',
  success: 'text-[var(--sf-emerald-soft)]',
  warning: 'text-[var(--sf-gold)]',
  urgent: 'text-[var(--sf-maroon)]',
};

export function SiteAnnouncementBanner() {
  const { isId } = useLanguage();
  const [announcements, setAnnouncements] = useState<SiteAnnouncement[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem('sf_dismissed_announcements');
      if (raw) setDismissedIds(JSON.parse(raw));
    } catch {
      // Ignore storage failures
    }

    let active = true;
    fetch('/api/announcements', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.announcements)) {
          setAnnouncements(data.announcements as SiteAnnouncement[]);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  const dismiss = (id: string) => {
    const next = Array.from(new Set([...dismissedIds, id]));
    setDismissedIds(next);
    try {
      window.sessionStorage.setItem('sf_dismissed_announcements', JSON.stringify(next));
    } catch {
      // Ignore storage failures
    }
  };

  const visible = announcements.filter(
    (item) => item.is_pinned || !dismissedIds.includes(item.id)
  );

  const ownsSlot = useTopBannerSlot('announcement', visible.length > 0);

  if (visible.length === 0 || !ownsSlot) return null;

  return (
    <div className="w-full">
      {visible.map((item) => {
        const tone: AnnouncementTone = item.tone || 'info';
        const isInternal = item.link_href?.startsWith('/');

        return (
          <div
            key={item.id}
            role="status"
            className={`border-b px-4 py-2 text-xs ${TONE_STYLES[tone]}`}
          >
            <div className="container mx-auto flex max-w-7xl items-center justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                {item.is_pinned ? (
                  <Pin className={`h-3.5 w-3.5 shrink-0 ${TONE_ICON_COLORS[tone]}`} aria-hidden="true" />
                ) : (
                  <Megaphone className={`h-3.5 w-3.5 shrink-0 ${TONE_ICON_COLORS[tone]}`} aria-hidden="true" />
                )}
                <strong className="font-semibold text-[var(--text-primary)]">{item.title}</strong>
                <span className="text-[var(--text-secondary)]">{item.body}</span>
                {(() => {
                  const safeLinkHref = sanitizeExternalHref(item.link_href);
                  if (!safeLinkHref || !item.link_label) return null;
                  return isInternal ? (
                    <Link
                      href={safeLinkHref}
                      className="inline-flex items-center gap-1 font-semibold text-[var(--sf-action)] hover:underline"
                    >
                      {item.link_label}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  ) : (
                    <a
                      href={safeLinkHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[var(--sf-action)] hover:underline"
                    >
                      {item.link_label}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  );
                })()}
              </div>

              {!item.is_pinned && (
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label={isId ? 'Tutup pengumuman' : 'Dismiss announcement'}
                  className="shrink-0 rounded-md p-1 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
