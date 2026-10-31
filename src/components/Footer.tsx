'use client';

import React from 'react';
import Link from 'next/link';
import { Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { ScrollReveal } from '@/components/ui/ScrollReveal';

const exploreLinks = [
  { label: 'Opportunities Board', href: '/#opportunities-board' },
  { label: 'Talent Directory', href: '/talent' },
  { label: 'Campus Spotlight', href: '/#campus-carousel' },
  { label: 'Featured Roles', href: '/#featured-roles' },
];

const studentBaseLinks = [
  { label: 'Take 30s Match Quiz', href: '/#match-quiz' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Post Project', href: '/projects/create' },
  { label: 'Verification Guide', href: '/help' },
];

const signedInLinks = [
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'Messages', href: '/messages' },
  { label: 'Settings', href: '/settings' },
];

const legalLinks = [
  { label: 'About Us', href: '/about' },
  { label: 'Help & FAQ', href: '/help' },
  { label: 'Contact Support', href: '/contact' },
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms of Service', href: '/terms' },
];

function FooterLink({ href, label }: { href: string; label: string }) {
  return (
    <li>
      <Link
        href={href}
        className="text-sm text-slate-400 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent"
      >
        {label}
      </Link>
    </li>
  );
}

export function Footer() {
  const { user } = useAuth();
  const studentLinks = user ? [...studentBaseLinks, ...signedInLinks] : studentBaseLinks;

  return (
    <footer id="site-footer" className="border-t border-sf-border bg-sf-rail">
      <ScrollReveal className="container mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Col 1 — Brand & Mission */}
          <div className="lg:pr-6">
            <SkillForgeLogo size={30} withWordmark wordmarkClassName="text-lg" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
              Where Indonesian university builders find their squad for hackathons, startups, and campus projects.
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 rounded-lg border border-emerald-800/50 bg-emerald-950/40 px-3 py-1.5 text-xs font-medium text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified .ac.id &amp; .edu Campus Network
            </span>
            <div className="mt-4">
              <a
                href="mailto:support@skillforge.my.id"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                support@skillforge.my.id
              </a>
              <p className="mt-1 text-[11px] text-slate-400">
                Or use the{' '}
                <Link href="/contact" className="underline underline-offset-2 hover:text-white">
                  contact page
                </Link>
                .
              </p>
            </div>
          </div>

          {/* Col 2 — Explore */}
          <nav aria-labelledby="footer-explore">
            <h2 id="footer-explore" className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
              Explore
            </h2>
            <ul className="mt-4 space-y-3">
              {exploreLinks.map((link) => (
                <FooterLink key={link.href} {...link} />
              ))}
            </ul>
          </nav>

          {/* Col 3 — For Students & Organizers */}
          <nav aria-labelledby="footer-students">
            <h2 id="footer-students" className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
              For Students &amp; Organizers
            </h2>
            <ul className="mt-4 space-y-3">
              {studentLinks.map((link) => (
                <FooterLink key={link.href} {...link} />
              ))}
            </ul>
          </nav>

          {/* Col 4 — Community & Legal */}
          <nav aria-labelledby="footer-legal">
            <h2 id="footer-legal" className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
              Community &amp; Legal
            </h2>
            <ul className="mt-4 space-y-3">
              {legalLinks.map((link) => (
                <FooterLink key={link.href} {...link} />
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-2 border-t border-sf-border pt-6 text-xs text-slate-400 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} SkillForge Campus Network. All rights reserved.</p>
          <p>Built for Indonesian campuses.</p>
        </div>
      </ScrollReveal>
    </footer>
  );
}
