'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUp, Heart, Mail } from 'lucide-react';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { DonateModal } from '@/components/DonateModal';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { glideToTop } from '@/lib/motion';

const FOOTER_LINKS = [
  { label: 'Opportunities', href: '/opportunities' },
  { label: 'Talent', href: '/talent' },
  { label: 'Post project', href: '/projects/create' },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Help', href: '/help' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent';

export function Footer() {
  const { reduced } = useMotionPreference();
  const [donateOpen, setDonateOpen] = useState(false);

  return (
    <footer id="site-footer" className="border-t border-[var(--border-subtle)] bg-[var(--sf-rail)]">
      <div className="container mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5">
            <SkillForgeLogo size={24} withWordmark wordmarkClassName="text-base" />
            <p className="text-xs text-[var(--text-secondary)]">
              Verified campus teammates for hackathons, capstones, and startups.
            </p>
          </div>

          <nav
            aria-label="Footer"
            className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-[var(--text-secondary)] md:justify-end"
          >
            {FOOTER_LINKS.map((link) => (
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
              href="mailto:support@skillforge.my.id"
              className={`inline-flex items-center gap-1.5 transition-colors hover:text-[var(--text-primary)] ${focusRing}`}
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              support@skillforge.my.id
            </a>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setDonateOpen(true)}
              className={`inline-flex items-center gap-1.5 font-semibold text-[var(--sf-action)] transition-opacity hover:opacity-85 ${focusRing}`}
            >
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Donate</span>
            </button>
            <Link href="/privacy" className={`transition-colors hover:text-[var(--text-primary)] ${focusRing}`}>
              Privacy
            </Link>
            <Link href="/terms" className={`transition-colors hover:text-[var(--text-primary)] ${focusRing}`}>
              Terms
            </Link>
            <button
              type="button"
              onClick={() => glideToTop({ reduced })}
              className={`inline-flex items-center gap-1 transition-colors hover:text-[var(--text-primary)] ${focusRing}`}
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to top</span>
            </button>
          </div>
        </div>
      </div>
      <DonateModal open={donateOpen} onClose={() => setDonateOpen(false)} />
    </footer>
  );
}
