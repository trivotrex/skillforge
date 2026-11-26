'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { dataService } from '@/lib/supabaseClient';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { INITIAL_PROFILES } from '@/lib/initialData';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { CampusStamp } from '@/components/ui/CampusStamp';
import { ExploreMenuButton } from '@/components/menu/ExploreMenu';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { TierBadge } from '@/components/subscription/TierBadge';
import { ProfileAvatar } from '@/components/profile/ProfileMedia';
import { ModerationGuardBanner } from '@/components/ModerationGuardBanner';
import { SiteAnnouncementBanner } from '@/components/SiteAnnouncementBanner';
import { useSubscription } from '@/hooks/useSubscription';
import {
  Compass,
  PlusCircle,
  Users,
  LogOut,
  ChevronDown,
  AlertTriangle,
  CreditCard,
  LayoutDashboard,
  MessageSquare,
} from 'lucide-react';

export function Navbar() {
  const pathname = usePathname();
  const { user, profile, isAdmin, isLoading, isConfigured, signOut, switchDemoUser, needsOnboarding } = useAuth();
  const { language } = useLanguage();
  const isId = language === 'id';
  const { tier } = useSubscription();
  const { reduced } = useMotionPreference();
  const [personaOpen, setPersonaOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [unreadDashboard, setUnreadDashboard] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnreadDashboard(0);
      setUnreadMessages(0);
      return;
    }

    const dashKey = `skillforge_last_seen_dashboard:${user.id}`;
    const msgKey = `skillforge_last_seen_messages:${user.id}`;

    if (pathname === '/dashboard') {
      try {
        window.localStorage.setItem(dashKey, String(Date.now()));
      } catch {}
      setUnreadDashboard(0);
    }
    if (pathname === '/messages') {
      try {
        window.localStorage.setItem(msgKey, String(Date.now()));
      } catch {}
      setUnreadMessages(0);
    }

    let active = true;
    const refreshUnread = async () => {
      try {
        const [incoming, submitted] = await Promise.all([
          dataService.getApplicationsForCreator(user.id),
          dataService.getUserApplications(user.id),
        ]);
        if (!active) return;

        const lastDashSeen = Number(window.localStorage.getItem(dashKey) || '0');
        const lastMsgSeen = Number(window.localStorage.getItem(msgKey) || '0');

        const pendingIncoming = incoming.filter((app) => {
          const ts = new Date(app.updated_at || app.created_at).getTime();
          return app.status === 'Pending' && ts > lastDashSeen;
        }).length;
        const decidedSubmitted = submitted.filter((app) => {
          const ts = new Date(app.updated_at || app.created_at).getTime();
          return (app.status === 'Shortlisted' || app.status === 'Accepted') && ts > lastDashSeen;
        }).length;

        if (pathname !== '/dashboard') {
          setUnreadDashboard(pendingIncoming + decidedSubmitted);
        }

        const activeThreads = [...incoming, ...submitted].filter(
          (app) => app.status === 'Shortlisted' || app.status === 'Accepted'
        );
        const uniqueThreadIds = Array.from(new Set(activeThreads.map((a) => a.id))).slice(0, 12);
        if (uniqueThreadIds.length > 0 && pathname !== '/messages') {
          const threadMessages = await Promise.all(
            uniqueThreadIds.map((id) => dataService.getApplicationMessages(id).catch(() => []))
          );
          if (!active) return;
          const unreadCount = threadMessages.reduce((total, msgs) => {
            const unseen = msgs.filter(
              (m) => m.sender_id !== user.id && new Date(m.created_at).getTime() > lastMsgSeen
            ).length;
            return total + unseen;
          }, 0);
          setUnreadMessages(unreadCount);
        }
      } catch {
        // Unread badges are best-effort.
      }
    };

    void refreshUnread();
    return () => {
      active = false;
    };
  }, [user, pathname]);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 12;
      setIsScrolled((prev) => (prev === next ? prev : next));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (path: string) => pathname === path;
  const loginHref =
    pathname && !['/', '/login'].includes(pathname)
      ? `/login?redirect=${encodeURIComponent(pathname)}`
      : '/login';
  const currentUniv =
    profile?.university ||
    (profile?.university_id
      ? PRESEEDED_UNIVERSITIES.find((u) => u.id === profile.university_id)
      : undefined);

  return (
    <>
      <ModerationGuardBanner />
      <SiteAnnouncementBanner />
      {/* Onboarding Alert Banner */}
      {!isLoading && needsOnboarding && (
        <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-medium text-[var(--sf-gold)] sm:text-sm">
          <div className="container mx-auto flex items-center justify-center gap-2 text-center">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Your student profile is incomplete. Set your major and skill tags so project leaders can match with you.
            </span>
            <Link
              href="/onboarding"
              className="ml-2 font-semibold text-[var(--text-primary)] underline underline-offset-4 transition-colors hover:text-[var(--sf-action)]"
            >
              Complete profile &rarr;
            </Link>
          </div>
        </div>
      )}

      {/* Main Navbar */}
      <header
        className={`sticky top-0 z-40 w-full border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-md ${
          reduced
            ? ''
            : 'transition-[background-color,box-shadow,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]'
        } ${isScrolled ? 'shadow-[0_1px_2px_rgba(31,27,22,0.06)]' : ''}`}
      >
        <div className="container mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Logo & Campus Tag */}
          <div className="flex shrink-0 items-center gap-3">
            <Link href="/" className="group flex shrink-0 items-center gap-2">
              <SkillForgeLogo size={26} />
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold leading-tight tracking-[-0.02em] text-[var(--text-primary)]">
                  Skill<span className="text-[var(--sf-action)]">Forge</span>
                </span>
                {currentUniv && (
                  <CampusStamp code={currentUniv.short_name} className="hidden xl:inline-flex" />
                )}
              </div>
            </Link>

            {/* Main Nav Links */}
            <nav aria-label="Primary" className="hidden items-center gap-0.5 whitespace-nowrap text-[13px] font-medium text-[var(--text-secondary)] lg:flex">
              <Link
                href="/opportunities"
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors ${
                  isActive('/opportunities')
                    ? 'bg-[var(--sf-action)]/10 font-semibold text-[var(--sf-action)]'
                    : 'hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                {isId ? 'Peluang' : 'Opportunities'}
              </Link>

              <Link
                href="/talent"
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors ${
                  isActive('/talent')
                    ? 'bg-[var(--sf-action)]/10 font-semibold text-[var(--sf-action)]'
                    : 'hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                {isId ? 'Cari Rekan' : 'Find Workmates'}
              </Link>

              <Link
                href="/dashboard"
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors ${
                  isActive('/dashboard')
                    ? 'bg-[var(--sf-action)]/10 font-semibold text-[var(--sf-action)]'
                    : 'hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span>{isId ? 'Dasbor' : 'Dashboard'}</span>
                {unreadDashboard > 0 && (
                  <span className="ml-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--sf-action)] px-1 text-[10px] font-semibold tabular-nums text-white">
                    {unreadDashboard > 9 ? '9+' : unreadDashboard}
                  </span>
                )}
              </Link>

              {user && (
                <Link
                  href="/messages"
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors ${
                    isActive('/messages')
                      ? 'bg-[var(--sf-action)]/10 font-semibold text-[var(--sf-action)]'
                      : 'hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <MessageSquare className="h-4 w-4" aria-hidden="true" />
                  <span>{isId ? 'Pesan' : 'Messages'}</span>
                  {unreadMessages > 0 && (
                    <span className="ml-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--sf-action)] px-1 text-[10px] font-semibold tabular-nums text-white">
                      {unreadMessages > 9 ? '9+' : unreadMessages}
                    </span>
                  )}
                </Link>
              )}

              <Link
                href="/pricing"
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors ${
                  isActive('/pricing')
                    ? 'bg-[var(--sf-action)]/10 font-semibold text-[var(--sf-action)]'
                    : 'hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                {isId ? 'Harga' : 'Pricing'}
              </Link>
            </nav>
          </div>

          {/* Right Action Tools & Auth */}
          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
            <div className="hidden md:block">
              <ExploreMenuButton />
            </div>
            <div className="hidden md:block">
              <ThemeToggle />
            </div>

            {/* User Profile or Auth Button */}
            {user ? (
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <Link
                    href="/admin"
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                      isActive('/admin')
                        ? 'border-[var(--sf-action)] bg-[var(--sf-action)] text-white'
                        : 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/12 text-[var(--sf-action)] hover:bg-[var(--sf-action)]/20'
                    }`}
                    title="Open Admin Panel"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  href="/pricing"
                  aria-label={`Current plan: ${tier}. Manage subscription`}
                  className="hidden rounded-full transition-transform active:scale-[0.97] sm:inline-flex"
                  title="Your SkillForge plan"
                >
                  <TierBadge tier={tier} showFree variant="pill" />
                </Link>
                {!profile ? (
                  <div
                    aria-hidden="true"
                    className="h-8 w-24 rounded-full bg-sf-raised"
                  />
                ) : (
                  <Link
                    href="/profile"
                    className="flex h-9 shrink-0 items-center gap-2 rounded-xl border border-sf-border bg-sf-inset px-2 py-1 text-xs transition-[background-color,border-color] hover:border-sf-border-strong hover:bg-sf-raised sm:px-2.5"
                  >
                    <ProfileAvatar
                      url={profile?.avatar_url}
                      name={profile?.full_name}
                      size={24}
                      className={`shrink-0 rounded-md ${
                        tier === 'pro'
                          ? 'ring-2 ring-amber-400'
                          : tier === 'plus'
                            ? 'ring-1 ring-[#FF5E3A]/60'
                            : ''
                      }`}
                    />
                    <div className="hidden min-w-0 flex-col justify-center gap-0.5 text-left lg:flex">
                      <span className="max-w-[132px] truncate whitespace-nowrap text-xs font-semibold leading-none text-sf-foreground">
                        {profile.full_name}
                      </span>
                      <span className="max-w-[132px] truncate whitespace-nowrap text-[10px] leading-none text-[var(--text-muted)]">
                        {currentUniv?.short_name || 'Verified student'}
                      </span>
                    </div>
                  </Link>
                )}

                {/* Demo Sandbox Persona Switcher (small pill to the right of profile) */}
                {!isConfigured && profile && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setPersonaOpen(!personaOpen)}
                      className="flex items-center gap-1 rounded-lg border border-amber-700/40 bg-amber-500/10 px-2 py-1 text-[11px] font-medium text-[var(--sf-gold)] transition-colors hover:bg-amber-500/15"
                      title="Switch between test student accounts across universities"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--sf-gold)]" />
                      <span>Demo</span>
                      <ChevronDown className="h-3 w-3" aria-hidden="true" />
                    </button>

                    {personaOpen && (
                      <div
                        className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-sf-border bg-sf-surface py-2 text-xs shadow-xl"
                        onClick={() => setPersonaOpen(false)}
                      >
                        <div className="border-b border-sf-border px-3.5 py-2 font-semibold text-[var(--text-secondary)]">
                          Switch student persona
                        </div>
                        {INITIAL_PROFILES.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => switchDemoUser(p.id)}
                            className={`flex w-full flex-col px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--bg-elevated)] ${
                              profile?.id === p.id
                                ? 'border-l-2 border-[var(--sf-action)] bg-[var(--sf-action)]/10 font-semibold text-[var(--text-primary)]'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[var(--text-primary)]">{p.full_name}</span>
                              <CampusStamp code={p.university?.short_name || 'Campus'} />
                            </div>
                            <span className="text-[11px] text-[var(--text-muted)]">{p.college_email}</span>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {p.skill_tags.slice(0, 3).map((st) => (
                                <span
                                  key={st}
                                  className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]"
                                >
                                  {st}
                                </span>
                              ))}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => signOut()}
                  className="rounded-xl p-2 text-[var(--text-muted)] transition-colors hover:bg-rose-500/10 hover:text-rose-500"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href={loginHref}
                  className="pointer-events-auto relative z-20 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] sm:text-sm"
                >
                  Log in
                </Link>
                <Link
                  href="/login?mode=signup"
                  className="sf-btn-primary pointer-events-auto relative z-20 h-9 rounded-lg text-xs"
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Sub-Navigation Bar */}
        <div className="flex items-center justify-around border-t border-sf-border bg-sf-inset py-2 text-xs font-medium text-[var(--text-muted)] md:hidden">
          <Link
            href="/opportunities"
            className={`flex flex-col items-center gap-1 ${
              isActive('/opportunities') ? 'font-semibold text-[var(--sf-action)]' : 'hover:text-[var(--text-primary)]'
            }`}
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Opportunities</span>
          </Link>
          <Link
            href="/talent"
            className={`flex flex-col items-center gap-1 ${
              isActive('/talent') ? 'font-semibold text-[var(--sf-action)]' : 'hover:text-[var(--text-primary)]'
            }`}
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            <span>Workmates</span>
          </Link>
          <Link
            href="/projects/create"
            className={`flex flex-col items-center gap-1 ${
              isActive('/projects/create') ? 'font-semibold text-[var(--sf-action)]' : 'hover:text-[var(--text-primary)]'
            }`}
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>Post</span>
          </Link>
          <Link
            href="/dashboard"
            className={`relative flex flex-col items-center gap-1 ${
              isActive('/dashboard') ? 'font-semibold text-[var(--sf-action)]' : 'hover:text-[var(--text-primary)]'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
            <span>Dashboard</span>
            {unreadDashboard > 0 && (
              <span className="absolute -right-2 -top-1 inline-flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-[var(--sf-action)] px-1 text-[9px] font-semibold tabular-nums text-white">
                {unreadDashboard > 9 ? '9+' : unreadDashboard}
              </span>
            )}
          </Link>
          {user && (
            <Link
              href="/messages"
              className={`relative flex flex-col items-center gap-1 ${
                isActive('/messages') ? 'font-semibold text-[var(--sf-action)]' : 'hover:text-[var(--text-primary)]'
              }`}
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              <span>Messages</span>
              {unreadMessages > 0 && (
                <span className="absolute -right-2 -top-1 inline-flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-[var(--sf-action)] px-1 text-[9px] font-semibold tabular-nums text-white">
                  {unreadMessages > 9 ? '9+' : unreadMessages}
                </span>
              )}
            </Link>
          )}
          <Link
            href="/pricing"
            className={`flex flex-col items-center gap-1 ${
              isActive('/pricing') ? 'font-semibold text-[var(--sf-action)]' : 'hover:text-[var(--text-primary)]'
            }`}
          >
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            <span>Pricing</span>
          </Link>
          <ExploreMenuButton variant="mobile" />
          <ThemeToggle variant="mobile" />
        </div>
      </header>
    </>
  );
}
