'use client';

import React from 'react';
import Link from 'next/link';
import { Mail } from 'lucide-react';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { ScrollReveal } from '@/components/ui/ScrollReveal';

const FOOTER_LINKS = [
  { label: 'Opportunities', href: '/opportunities' },
  { label: 'Talent', href: '/talent' },
  { label: 'Post Project', href: '/projects/create' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Help', href: '/help' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent';

export function Footer() {
  return (
    <footer id="site-footer" className="border-t border-[var(--border-subtle)] bg-[var(--sf-rail)]">
      <ScrollReveal className="container mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5">
            <SkillForgeLogo size={26} withWordmark wordmarkClassName="text-base" />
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

        <div className="mt-6 flex flex-col gap-3 pt-4 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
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
            <Link href="/privacy" className={`transition-colors hover:text-[var(--text-primary)] ${focusRing}`}>
              Privacy
            </Link>
            <Link href="/terms" className={`transition-colors hover:text-[var(--text-primary)] ${focusRing}`}>
              Terms
            </Link>
          </div>
        </div>
      </ScrollReveal>
    </footer>
  );
}
