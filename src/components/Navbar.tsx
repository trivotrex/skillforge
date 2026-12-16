'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { dataService } from '@/lib/supabaseClient';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { glideToTop } from '@/lib/motion';
import { INITIAL_PROFILES } from '@/lib/initialData';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { CampusStamp } from '@/components/ui/CampusStamp';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { useTheme } from '@/components/theme/ThemeProvider';
import { runAnimatedThemeToggle } from '@/components/theme/themeTransition';
import { TierBadge } from '@/components/subscription/TierBadge';
import { ProfileAvatar } from '@/components/profile/ProfileMedia';
import { ModerationGuardBanner } from '@/components/ModerationGuardBanner';
import { SiteAnnouncementBanner } from '@/components/SiteAnnouncementBanner';
import { LaunchPromoBar } from '@/components/LaunchPromoBar';
import { MobileSheet } from '@/components/ui/MobileSheet';
import { useIntroState } from '@/components/IntroSplash';
import { LogoStoryModal, type LogoOriginRect } from '@/components/LogoStoryModal';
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
  Menu,
  Moon,
  Sun,
  Globe,
  Settings,
  Shield,
} from 'lucide-react';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, isAdmin, isLoading, isConfigured, signOut, switchDemoUser, needsOnboarding } = useAuth();
  const { language, setLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const isId = language === 'id';
  const { tier } = useSubscription();
  const { reduced, explicitReduced } = useMotionPreference();
  const { introActive } = useIntroState();
  const [personaOpen, setPersonaOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [unreadDashboard, setUnreadDashboard] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [logoStoryOpen, setLogoStoryOpen] = useState(false);
  const [logoOriginRect, setLogoOriginRect] = useState<LogoOriginRect | null>(null);
  const logoAnchorRef = useRef<HTMLSpanElement>(null);
  const logoClickTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (logoClickTimerRef.current !== null) {
        window.clearTimeout(logoClickTimerRef.current);
      }
    };
  }, []);

  const openLogoStory = useCallback(() => {
    const rect = logoAnchorRef.current?.getBoundingClientRect();
    if (rect) {
      setLogoOriginRect({
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      });
    } else {
      setLogoOriginRect(null);
    }
    setLogoStoryOpen(true);
  }, []);

  const handleLogoClick = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
        return;
      }
      event.preventDefault();
      if (logoClickTimerRef.current !== null) {
        window.clearTimeout(logoClickTimerRef.current);
        logoClickTimerRef.current = null;
        openLogoStory();
        return;
      }
      logoClickTimerRef.current = window.setTimeout(() => {
        logoClickTimerRef.current = null;
        if (pathname === '/') {
          glideToTop({ reduced });
        } else {
          router.push('/');
        }
      }, 240);
    },
    [openLogoStory, pathname, reduced, router]
  );

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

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
          return (
            (app.status === 'Shortlisted' ||
              app.status === 'Interviewing' ||
              app.status === 'Accepted') &&
            ts > lastDashSeen
          );
        }).length;

        if (pathname !== '/dashboard') {
          setUnreadDashboard(pendingIncoming + decidedSubmitted);
        }

        if (pathname !== '/messages') {
          try {
            const { chatClient } = await import('@/lib/chatClient');
            const convs = await chatClient.listConversations();
            if (!active) return;
            const totalUnread = convs.reduce((sum, c) => sum + (c.unread_count || 0), 0);
            setUnreadMessages(totalUnread);
          } catch {
            // Fallback to legacy count if chat API is not yet migrated
            const activeThreads = [...incoming, ...submitted].filter(
              (app) =>
                app.status === 'Shortlisted' ||
                app.status === 'Interviewing' ||
                app.status === 'Accepted'
            );
            const uniqueThreadIds = Array.from(new Set(activeThreads.map((a) => a.id))).slice(0, 12);
            if (uniqueThreadIds.length > 0) {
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
          }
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
      <LaunchPromoBar />
      {/* Onboarding Alert Banner */}
      {!isLoading && needsOnboarding && (
        <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-medium text-[var(--sf-gold)] sm:text-sm">
          <div className="container mx-auto flex items-center justify-center gap-2 text-center">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isId
                ? 'Profil mahasiswa kamu belum lengkap. Atur jurusan dan tag skill agar pemimpin proyek bisa mencocokkanmu.'
                : 'Your student profile is incomplete. Set your major and skill tags so project leaders can match with you.'}
            </span>
            <Link
              href="/onboarding"
              className="ml-2 font-semibold text-[var(--text-primary)] underline underline-offset-4 transition-colors hover:text-[var(--sf-action)]"
            >
              {isId ? 'Lengkapi profil →' : 'Complete profile →'}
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
            <Link
              href="/"
              onClick={handleLogoClick}
              title={isId ? 'Klik dua kali untuk melihat makna logo' : 'Double-click to explore the SkillForge mark'}
              className="group flex shrink-0 items-center gap-2 select-none"
            >
              <span
                ref={logoAnchorRef}
                data-sf-navbar-logo
                className={`inline-flex items-center gap-2 transition-opacity duration-150 ${
                  introActive ? 'opacity-0' : 'opacity-100'
                }`}
              >
                <SkillForgeLogo size={26} />
                <span className="text-base font-semibold leading-tight tracking-[-0.02em] text-[var(--text-primary)]">
                  Skill<span className="text-[var(--sf-action)]">Forge</span>
                </span>
              </span>
              {currentUniv && (
                <CampusStamp code={currentUniv.short_name} className="hidden xl:inline-flex" />
              )}
            </Link>

            {/* Main Nav Links */}
            <nav aria-label={isId ? 'Navigasi utama' : 'Primary'} className="hidden items-center gap-0.5 whitespace-nowrap text-[13px] font-medium text-[var(--text-secondary)] lg:flex">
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
                {isId ? 'Cari Rekan' : 'Find Teammates'}
              </Link>

              {user && (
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
              )}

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
                <span>{isId ? 'Harga' : 'Pricing'}</span>
                {tier !== 'pro' && !isAdmin && (
                  <span className="rounded-full bg-[var(--sf-action)]/12 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[var(--sf-action)]">
                    {isId ? 'Promo' : 'Promo'}
                  </span>
                )}
              </Link>
            </nav>
          </div>

          {/* Right Action Tools & Auth */}
          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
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
                    title={isId ? 'Buka Panel Admin' : 'Open Admin Panel'}
                  >
                    Admin
                  </Link>
                )}
                <Link
                  href="/pricing"
                  aria-label={isId ? `Paket saat ini: ${tier}. Kelola langganan` : `Current plan: ${tier}. Manage subscription`}
                  className="hidden rounded-full transition-transform active:scale-[0.97] sm:inline-flex"
                  title={isId ? 'Paket SkillForge kamu' : 'Your SkillForge plan'}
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
                        {currentUniv?.short_name || (isId ? 'Mahasiswa terverifikasi' : 'Verified student')}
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
                      title={isId ? 'Beralih antar akun mahasiswa uji lintas universitas' : 'Switch between test student accounts across universities'}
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
                          {isId ? 'Ganti persona mahasiswa' : 'Switch student persona'}
                        </div>
                        {INITIAL_PROFILES.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => switchDemoUser(p.id)}
                            className={`flex w-full flex-col px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--bg-elevated)] ${
                              profile?.id === p.id
                                ? 'bg-[var(--sf-action)]/10 font-semibold text-[var(--text-primary)]'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[var(--text-primary)]">{p.full_name}</span>
                              <CampusStamp code={p.university?.short_name || (isId ? 'Kampus' : 'Campus')} />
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
                  className="hidden rounded-xl p-2 text-[var(--text-muted)] transition-colors hover:bg-rose-500/10 hover:text-rose-500 lg:inline-flex"
                  title={isId ? 'Keluar' : 'Sign out'}
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href={loginHref}
                  className="pointer-events-auto relative z-20 hidden px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] sm:inline-flex sm:text-sm"
                >
                  {isId ? 'Masuk' : 'Log in'}
                </Link>
                <Link
                  href="/login?mode=signup"
                  className="sf-btn-primary pointer-events-auto relative z-20 h-10 rounded-lg px-3.5 text-xs sm:h-9"
                >
                  {isId ? 'Daftar' : 'Sign up'}
                </Link>
              </div>
            )}

            {/* Mobile Drawer Trigger (< lg) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={isId ? 'Buka menu navigasi' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] active:scale-[0.97] lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
              {unreadDashboard + unreadMessages > 0 && (
                <span
                  aria-label={
                    isId
                      ? `${unreadDashboard + unreadMessages} belum dibaca`
                      : `${unreadDashboard + unreadMessages} unread`
                  }
                  className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--sf-action)]"
                />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <MobileSheet
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        variant="right"
        title="SkillForge"
        subtitle={currentUniv ? currentUniv.short_name : isId ? 'Papan kolaborasi kampus' : 'Campus squad board'}
        ariaLabel={isId ? 'Menu navigasi' : 'Navigation menu'}
        footer={
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {/* Theme Switcher */}
              <button
                type="button"
                onClick={(event) =>
                  runAnimatedThemeToggle({
                    event,
                    currentTheme: theme,
                    toggleTheme,
                    reduced: explicitReduced,
                  })
                }
                aria-label={
                  theme === 'light'
                    ? isId
                      ? 'Ubah ke mode gelap'
                      : 'Switch to dark mode'
                    : isId
                      ? 'Ubah ke mode terang'
                      : 'Switch to light mode'
                }
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] active:scale-[0.98]"
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                    <span>{isId ? 'Mode Gelap' : 'Dark mode'}</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-4 w-4 text-[var(--sf-gold)]" aria-hidden="true" />
                    <span>{isId ? 'Mode Terang' : 'Light mode'}</span>
                  </>
                )}
              </button>

              {/* Language Switcher */}
              <div
                role="group"
                aria-label={isId ? 'Bahasa' : 'Language'}
                className="flex min-h-[44px] items-center justify-between gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-1 text-xs font-semibold"
              >
                <Globe className="ml-1.5 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`flex-1 rounded-lg py-2 text-center transition-colors ${
                    language === 'en'
                      ? 'bg-[var(--sf-action)] text-white'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('id')}
                  className={`flex-1 rounded-lg py-2 text-center transition-colors ${
                    language === 'id'
                      ? 'bg-[var(--sf-action)] text-white'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  ID
                </button>
              </div>
            </div>

            {user && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void signOut();
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 text-xs font-semibold text-rose-500 transition-colors hover:bg-rose-500/15 active:scale-[0.98]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{isId ? 'Keluar' : 'Sign out'}</span>
              </button>
            )}
          </div>
        }
      >
        <div className="space-y-5">
          {/* Account Card / Auth CTAs */}
          {user && profile ? (
            <Link
              href="/profile"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 transition-colors hover:border-[var(--border-strong)]"
            >
              <ProfileAvatar
                url={profile.avatar_url}
                name={profile.full_name}
                size={40}
                className="shrink-0 rounded-xl"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {profile.full_name}
                  </p>
                  <TierBadge tier={tier} showFree variant="pill" />
                </div>
                <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                  {currentUniv?.short_name || (isId ? 'Mahasiswa terverifikasi' : 'Verified student')}
                  {profile.college_email ? ` · ${profile.college_email}` : ''}
                </p>
              </div>
            </Link>
          ) : !user ? (
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href={loginHref}
                onClick={() => setMobileMenuOpen(false)}
                className="sf-btn-secondary w-full text-xs"
              >
                {isId ? 'Masuk' : 'Log in'}
              </Link>
              <Link
                href="/login?mode=signup"
                onClick={() => setMobileMenuOpen(false)}
                className="sf-btn-primary w-full text-xs"
              >
                {isId ? 'Daftar' : 'Sign up'}
              </Link>
            </div>
          ) : null}

          {/* Primary Routes */}
          <nav aria-label={isId ? 'Navigasi seluler' : 'Mobile navigation'} className="space-y-1.5">
            <Link
              href="/opportunities"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
                isActive('/opportunities')
                  ? 'bg-[var(--sf-action)]/12 font-semibold text-[var(--sf-action)]'
                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-inset)]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                {isId ? 'Peluang' : 'Opportunities'}
              </span>
            </Link>

            <Link
              href="/talent"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
                isActive('/talent')
                  ? 'bg-[var(--sf-action)]/12 font-semibold text-[var(--sf-action)]'
                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-inset)]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                {isId ? 'Cari Rekan' : 'Find Teammates'}
              </span>
            </Link>

            <Link
              href="/projects/create"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
                isActive('/projects/create')
                  ? 'bg-[var(--sf-action)]/12 font-semibold text-[var(--sf-action)]'
                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-inset)]'
              }`}
            >
              <span className="flex items-center gap-3">
                <PlusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {isId ? 'Buat Proyek' : 'Post a project'}
              </span>
            </Link>

            {user && (
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
                  isActive('/dashboard')
                    ? 'bg-[var(--sf-action)]/12 font-semibold text-[var(--sf-action)]'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-inset)]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {isId ? 'Dasbor' : 'Dashboard'}
                </span>
                {unreadDashboard > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--sf-action)] px-1.5 text-[11px] font-semibold tabular-nums text-white">
                    {unreadDashboard > 9 ? '9+' : unreadDashboard}
                  </span>
                )}
              </Link>
            )}

            {user && (
              <Link
                href="/messages"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
                  isActive('/messages')
                    ? 'bg-[var(--sf-action)]/12 font-semibold text-[var(--sf-action)]'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-inset)]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {isId ? 'Pesan' : 'Messages'}
                </span>
                {unreadMessages > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--sf-action)] px-1.5 text-[11px] font-semibold tabular-nums text-white">
                    {unreadMessages > 9 ? '9+' : unreadMessages}
                  </span>
                )}
              </Link>
            )}

            <Link
              href="/pricing"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
                isActive('/pricing')
                  ? 'bg-[var(--sf-action)]/12 font-semibold text-[var(--sf-action)]'
                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-inset)]'
              }`}
            >
              <span className="flex items-center gap-3">
                <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
                {isId ? 'Harga' : 'Pricing'}
              </span>
              {tier !== 'pro' && !isAdmin && (
                <span className="rounded-full bg-[var(--sf-action)]/12 px-2 py-0.5 text-[10px] font-semibold text-[var(--sf-action)]">
                  {isId ? 'Promo -68%' : 'Promo -68%'}
                </span>
              )}
            </Link>

            {user && (
              <Link
                href="/settings"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
                  isActive('/settings')
                    ? 'bg-[var(--sf-action)]/12 font-semibold text-[var(--sf-action)]'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-inset)]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {isId ? 'Pengaturan' : 'Settings'}
                </span>
              </Link>
            )}

            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
                  isActive('/admin')
                    ? 'bg-[var(--sf-action)]/12 font-semibold text-[var(--sf-action)]'
                    : 'text-[var(--sf-action)] hover:bg-[var(--sf-action)]/10'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {isId ? 'Panel Admin' : 'Admin Panel'}
                </span>
              </Link>
            )}
          </nav>
        </div>
      </MobileSheet>
      {/* Mobile Bottom Navigation Bar — core features (< lg) */}
      <nav
        aria-label={isId ? 'Navigasi bawah' : 'Bottom navigation'}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-glass)] pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        <div
          className={`mx-auto grid h-[60px] max-w-lg items-center px-2 ${
            user ? 'grid-cols-4' : 'grid-cols-3'
          }`}
        >
          {[
            {
              href: '/opportunities',
              label: isId ? 'Peluang' : 'Opportunities',
              icon: Compass,
              active: isActive('/opportunities'),
              badge: 0,
            },
            {
              href: '/talent',
              label: isId ? 'Rekan' : 'Teammates',
              icon: Users,
              active: isActive('/talent'),
              badge: 0,
            },
            {
              href: '/projects/create',
              label: isId ? 'Posting' : 'Post',
              icon: PlusCircle,
              active: isActive('/projects/create'),
              badge: 0,
            },
            ...(user
              ? [
                  {
                    href: '/dashboard',
                    label: isId ? 'Dasbor' : 'Dashboard',
                    icon: LayoutDashboard,
                    active: isActive('/dashboard'),
                    badge: unreadDashboard,
                  },
                ]
              : []),
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.active ? 'page' : undefined}
                className={`relative flex h-full min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] leading-none transition-colors active:scale-[0.96] ${
                  item.active
                    ? 'font-semibold text-[var(--sf-action)]'
                    : 'font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-[2px] w-7 rounded-full bg-[var(--sf-action)]"
                  />
                )}
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
                  {item.badge > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--sf-action)] px-1 text-[9px] font-bold tabular-nums text-white">
                      {item.badge > 9 ? '9+' : item.badge}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <LogoStoryModal
        open={logoStoryOpen}
        originRect={logoOriginRect}
        onClose={() => setLogoStoryOpen(false)}
      />
    </>
  );
}
