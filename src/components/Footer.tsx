'use client';

import React from 'react';
import Link from 'next/link';
import { Mail, ShieldCheck } from 'lucide-react';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { ScrollReveal } from '@/components/ui/ScrollReveal';

const FOOTER_LINKS = [
  { label: 'Opportunities', href: '/#opportunities-board' },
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
    <footer id="site-footer" className="border-t border-sf-border bg-sf-rail">
      <ScrollReveal className="container mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <SkillForgeLogo size={30} withWordmark wordmarkClassName="text-lg" />
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              Where university builders find their squad for hackathons, startups, and campus projects.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-emerald-800/50 bg-emerald-950/40 px-3 py-1.5 text-xs font-medium text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified campus email network
            </span>
            <div className="mt-4">
              <a
                href="mailto:support@skillforge.my.id"
                className={`inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-white ${focusRing}`}
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                support@skillforge.my.id
              </a>
            </div>
          </div>

          <nav
            aria-label="Footer"
            className="flex max-w-lg flex-wrap gap-x-6 gap-y-3 text-sm text-slate-400 md:justify-end"
          >
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`transition-colors hover:text-white ${focusRing}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-sf-border pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} SkillForge Campus Network. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className={`transition-colors hover:text-white ${focusRing}`}>
              Privacy
            </Link>
            <Link href="/terms" className={`transition-colors hover:text-white ${focusRing}`}>
              Terms
            </Link>
          </div>
          <p>Built for campuses around the globe.</p>
        </div>
      </ScrollReveal>
    </footer>
  );
}
