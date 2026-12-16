'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUp, Globe, Heart, Mail } from 'lucide-react';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { DonateModal } from '@/components/DonateModal';
import { useLanguage } from '@/context/LanguageContext';
import { useDictionary } from '@/lib/i18n/useDictionary';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { glideToTop } from '@/lib/motion';

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent';

export function Footer() {
  const { reduced } = useMotionPreference();
  const { language, setLanguage } = useLanguage();
  const d = useDictionary();
  const [donateOpen, setDonateOpen] = useState(false);

  const footerLinks = [
    { label: d.nav.opportunities, href: '/opportunities' },
    { label: d.nav.talent, href: '/talent' },
    { label: d.nav.postProject, href: '/projects/create' },
    { label: d.nav.howItWorks, href: '/#how-it-works' },
    { label: d.nav.pricing, href: '/pricing' },
    { label: d.nav.help, href: '/help' },
    { label: d.nav.about, href: '/about' },
    { label: d.nav.contact, href: '/contact' },
  ];

  return (
    <footer id="site-footer" className="border-t border-[var(--border-subtle)] bg-[var(--sf-rail)]">
      <div className="container mx-auto max-w-7xl px-4 pt-8 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:px-6 lg:pb-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5">
            <SkillForgeLogo size={24} withWordmark wordmarkClassName="text-base" />
            <p className="text-xs text-[var(--text-secondary)]">
              {d.nav.tagline}
            </p>
          </div>

          <nav
            aria-label={d.nav.footerLabel}
            className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-[var(--text-secondary)] md:justify-end"
          >
            {footerLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`transition-colors hover:text-[var(--text-primary)] ${focusRing}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <p>&copy; {new Date().getFullYear()} SkillForge</p>
            <a
              href="mailto:na.bonafena@gmail.com"
              className={`inline-flex items-center gap-1.5 transition-colors hover:text-[var(--text-primary)] ${focusRing}`}
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              na.bonafena@gmail.com
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            <div
              role="group"
              aria-label={d.common.language}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5 text-xs font-semibold"
            >
              <Globe className="ml-1.5 h-3 w-3 text-[var(--text-muted)]" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`rounded-md px-2 py-0.5 transition-colors ${
                  language === 'en'
                    ? 'bg-[var(--sf-action-bg)] text-[var(--sf-foreground)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('id')}
                className={`rounded-md px-2 py-0.5 transition-colors ${
                  language === 'id'
                    ? 'bg-[var(--sf-action-bg)] text-[var(--sf-foreground)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                ID
              </button>
            </div>
            <button
              type="button"
              onClick={() => setDonateOpen(true)}
              className={`inline-flex items-center gap-1.5 font-semibold text-[var(--sf-action)] transition-opacity hover:opacity-85 ${focusRing}`}
            >
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{d.common.donate}</span>
            </button>
            <Link href="/privacy" className={`transition-colors hover:text-[var(--text-primary)] ${focusRing}`}>
              {d.common.privacy}
            </Link>
            <Link href="/terms" className={`transition-colors hover:text-[var(--text-primary)] ${focusRing}`}>
              {d.common.terms}
            </Link>
            <button
              type="button"
              onClick={() => glideToTop({ reduced })}
              className={`inline-flex items-center gap-1 transition-colors hover:text-[var(--text-primary)] ${focusRing}`}
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{d.common.backToTop}</span>
            </button>
          </div>
        </div>
      </div>
      <DonateModal open={donateOpen} onClose={() => setDonateOpen(false)} />
    </footer>
  );
}
