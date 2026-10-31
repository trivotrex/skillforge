'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Compass,
  HelpCircle,
  LayoutDashboard,
  Mail,
  MessageSquare,
  PlusCircle,
  Rocket,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { ScrollReveal } from '@/components/ui/ScrollReveal';

interface FooterFeature {
  icon: LucideIcon;
  label: string;
  description: string;
  href: string;
  signedInOnly?: boolean;
}

const FEATURES: FooterFeature[] = [
  {
    icon: Compass,
    label: 'Opportunities Board',
    description: 'Browse open campus projects and roles by skill, campus, or category.',
    href: '/#opportunities-board',
  },
  {
    icon: Users,
    label: 'Talent Directory',
    description: 'Find verified student builders, designers, and organizers by skill.',
    href: '/talent',
  },
  {
    icon: Sparkles,
    label: 'Match Quiz',
    description: 'Get a real fit score on every role in about 30 seconds.',
    href: '/#match-quiz',
  },
  {
    icon: Building2,
    label: 'Campus Spotlight',
    description: 'See which campuses are recruiting most actively right now.',
    href: '/#campus-carousel',
  },
  {
    icon: Briefcase,
    label: 'Featured Roles',
    description: 'Hand-picked openings from verified student teams.',
    href: '/#featured-roles',
  },
  {
    icon: Rocket,
    label: 'How It Works',
    description: 'From verified profile to shortlist, acceptance, and messaging.',
    href: '/#how-it-works',
  },
  {
    icon: PlusCircle,
    label: 'Post Project',
    description: 'Publish a role, define its skills, and start reviewing applicants.',
    href: '/projects/create',
  },
  {
    icon: LayoutDashboard,
    label: 'Dashboard',
    description: 'Track applicants, decisions, and the projects you lead.',
    href: '/dashboard',
    signedInOnly: true,
  },
  {
    icon: MessageSquare,
    label: 'Messages',
    description: 'Coordinate with your team once an application is shortlisted or accepted.',
    href: '/messages',
    signedInOnly: true,
  },
  {
    icon: Settings,
    label: 'Settings',
    description: 'Manage your profile, availability, and account.',
    href: '/settings',
    signedInOnly: true,
  },
  {
    icon: HelpCircle,
    label: 'Help & FAQ',
    description: 'Answers on verification, matching, privacy, and account deletion.',
    href: '/help',
  },
];

const LEGAL_LINKS = [
  { label: 'About Us', href: '/about' },
  { label: 'Contact Support', href: '/contact' },
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms of Service', href: '/terms' },
];

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent';

export function Footer() {
  const { user } = useAuth();
  const visibleFeatures = FEATURES.filter((feature) => !feature.signedInOnly || user);

  return (
    <footer id="site-footer" className="border-t border-sf-border bg-sf-rail">
      <ScrollReveal className="container mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.5fr)]">
          {/* Brand & mission */}
          <div className="lg:pr-8">
            <SkillForgeLogo size={30} withWordmark wordmarkClassName="text-lg" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
              Where university builders find their squad for hackathons, startups, and campus projects.
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 rounded-lg border border-emerald-800/50 bg-emerald-950/40 px-3 py-1.5 text-xs font-medium text-emerald-300">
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
              <p className="mt-1 text-[11px] text-slate-400">
                Or use the{' '}
                <Link
                  href="/contact"
                  className={`underline underline-offset-2 transition-colors hover:text-white ${focusRing}`}
                >
                  contact page
                </Link>
                .
              </p>
            </div>
          </div>

          {/* One list of feature rows */}
          <nav aria-labelledby="footer-features">
            <h2
              id="footer-features"
              className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400"
            >
              Everything on SkillForge
            </h2>
            <ul className="mt-4 space-y-2.5">
              {visibleFeatures.map(({ icon: Icon, label, description, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className={`group flex items-center gap-3 rounded-xl border border-sf-border bg-sf-surface/60 px-4 py-3 transition-colors duration-200 hover:border-sky-500/40 hover:bg-sf-raised ${focusRing}`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.04] text-sky-300">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-white">{label}</span>
                      <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-400">
                        {description}
                      </span>
                    </span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-sky-300"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-12 border-t border-sf-border pt-6">
          <nav
            aria-label="Legal and support"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400"
          >
            {LEGAL_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`transition-colors hover:text-white ${focusRing}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-col items-center justify-between gap-2 text-xs text-slate-400 sm:flex-row">
            <p>&copy; {new Date().getFullYear()} SkillForge Campus Network. All rights reserved.</p>
            <p>Built for campuses around the globe.</p>
          </div>
        </div>
      </ScrollReveal>
    </footer>
  );
}
