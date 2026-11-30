'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/ToastProvider';
import { supabase, isSupabaseConfigured, dataService } from '@/lib/supabaseClient';
import { MEDIA_SPECS, prepareImageForCrop, uploadProfileMedia } from '@/lib/mediaUpload';
import { ImageCropper } from '@/components/profile/ImageCropper';
import { ScrollReveal } from '@/components/ScrollReveal';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { AuthTeaserGate } from '@/components/ui/AuthTeaserGate';
import { DashboardListSkeleton, ProfileHeaderSkeleton } from '@/components/ui/skeletons';
import { TierBadge } from '@/components/subscription/TierBadge';
import { useSubscription } from '@/hooks/useSubscription';
import { TIER_META } from '@/lib/subscription';
import { PRICING_CATALOG } from '@/lib/pricing';
import { ProfileAvatar, ProfileBanner, ProfileMediaEditor } from '@/components/profile/ProfileMedia';
import { CommitteeAdmissionCard } from '@/components/CommitteeAdmissionCard';
import { BillingReceipts } from '@/components/BillingReceipts';
import type { PaymentTransaction } from '@/types/database';
import {
  KeyRound,
  Bell,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ChevronLeft,
  Mail,
  CreditCard,
  ArrowRight,
  ImagePlus,
  Loader2,
} from 'lucide-react';

export default function SettingsPage() {
  const router = useRouter();
  const { user, profile, signOut, isLoading: isAuthLoading, refreshProfile } = useAuth();
  const { notify } = useToast();
  const { tier, openUpgradeModal } = useSubscription();
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelConfirm, setCancelConfirm] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState<'avatar' | 'banner' | null>(null);
  const [quickCrop, setQuickCrop] = useState<{ kind: 'avatar' | 'banner'; src: string } | null>(null);
  const quickAvatarInputRef = useRef<HTMLInputElement>(null);
  const quickBannerInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const loadTransactions = () => {
      dataService.getPaymentTransactions(user.id).then((rows) => {
        if (active) setTransactions(rows);
      });
    };

    loadTransactions();
    window.addEventListener('skillforge:payment-updated', loadTransactions);
    return () => {
      active = false;
      window.removeEventListener('skillforge:payment-updated', loadTransactions);
    };
  }, [user]);

  // Password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<{ success?: string; error?: string } | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Email Notification Preferences (persisted to Supabase profiles.notification_preferences)
  const [notifyShortlist, setNotifyShortlist] = useState(true);
  const [notifyMessages, setNotifyMessages] = useState(true);
  const [notifyInvites, setNotifyInvites] = useState(true);
  const [notifyDigest, setNotifyDigest] = useState(false);
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);
  const [prefsSaved, setPrefsSaved] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    dataService
      .getNotificationPreferences(user.id)
      .then((prefs) => {
        if (!active) return;
        setNotifyShortlist(prefs.email_shortlist);
        setNotifyMessages(prefs.email_messages);
        setNotifyInvites(prefs.email_invites);
        setNotifyDigest(prefs.email_weekly_digest);
      })
      .catch(() => {
        // Defaults remain active if fetch fails.
      });
    return () => {
      active = false;
    };
  }, [user]);

  // Account deletion modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (isAuthLoading) {
    return (
      <div className="flex-1 pb-16 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
        <div className="container mx-auto px-4 max-w-3xl py-12 space-y-6">
          <ProfileHeaderSkeleton />
          <DashboardListSkeleton rows={3} />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthTeaserGate
        title="Own your campus identity"
        subtitle="Settings is where verified students manage their academic badge, matching skills, and account security."
        preview="settings"
        benefits={[
          { icon: ShieldCheck, title: 'Verify your .ac.id campus badge', body: 'Keep a verified institutional badge on your profile and applications.' },
          { icon: KeyRound, title: 'Customize match skill tags', body: 'Tune the skills that drive every match score across the board.' },
          { icon: Bell, title: 'Manage notification alerts', body: 'Choose which application and invitation emails reach your inbox.' },
        ]}
      />
    );
  }

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);

    if (newPassword.length < 6) {
      setPasswordStatus({ error: 'Password must be at least 6 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ error: 'Passwords do not match.' });
      return;
    }

    try {
      setIsUpdatingPassword(true);
      if (isSupabaseConfigured()) {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) throw error;
      }
      setPasswordStatus({ success: 'Password updated' });
      notify({ title: 'Password updated', tone: 'success' });
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      const message = err?.message || 'Failed to update password.';
      setPasswordStatus({ error: message });
      notify({ title: 'Could not update password', description: message, tone: 'error' });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      setIsSavingPrefs(true);
      await dataService.saveNotificationPreferences(user.id, {
        email_shortlist: notifyShortlist,
        email_messages: notifyMessages,
        email_invites: notifyInvites,
        email_weekly_digest: notifyDigest,
      });
      setPrefsSaved(true);
      notify({ title: 'Notification preferences saved', tone: 'success' });
      window.setTimeout(() => setPrefsSaved(false), 3000);
    } catch (err) {
      notify({
        title: 'Could not save preferences',
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setIsSavingPrefs(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    try {
      setIsDeletingAccount(true);
      setDeleteError(null);

      if (isSupabaseConfigured()) {
        await supabase.from('profiles').delete().eq('id', user.id);
      }
      notify({
        title: 'Account deleted',
        description: 'Your profile and application history were removed.',
        tone: 'success',
      });
      await signOut();
      router.push('/');
    } catch (err: any) {
      const message = err?.message || 'Failed to delete account.';
      setDeleteError(message);
      notify({ title: 'Could not delete account', description: message, tone: 'error' });
      setIsDeletingAccount(false);
    }
  };

  const handleCancelMembership = async () => {
    if (!user) return;
    try {
      setIsCancelling(true);
      if (!isSupabaseConfigured()) {
        await dataService.upsertProfile({
          id: user.id,
          subscription_tier: 'free',
          subscription_expires_at: null,
        });
      } else {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.access_token) throw new Error('Please sign in again to cancel your membership.');
        const response = await fetch('/api/subscription/cancel', {
          method: 'POST',
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(payload?.error || 'Could not cancel membership.');
      }
      await refreshProfile();
      setTransactions(await dataService.getPaymentTransactions(user.id));
      setCancelConfirm(false);
      notify({
        title: 'Membership cancelled',
        description: 'Your account returned to Campus Explorer. Past billing receipts remain archived.',
        tone: 'success',
      });
    } catch (err) {
      notify({
        title: 'Could not cancel membership',
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setIsCancelling(false);
    }
  };

  const uploadPreparedQuickMedia = async (
    kind: 'avatar' | 'banner',
    fileOrDataUrl: File | string
  ) => {
    if (!user) return;
    try {
      setUploadingMedia(kind);
      await uploadProfileMedia(user.id, fileOrDataUrl, kind);
      await refreshProfile();
      notify({
        title: kind === 'avatar' ? 'Profile avatar updated' : 'Profile banner updated',
        tone: 'success',
      });
    } catch (err) {
      notify({
        title: `Could not upload ${kind}`,
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setUploadingMedia(null);
    }
  };

  const handleQuickMediaUpload = async (kind: 'avatar' | 'banner', file?: File) => {
    if (!file || !user) return;
    setUploadingMedia(kind);
    const prepared = await prepareImageForCrop(file, kind);
    setUploadingMedia(null);

    if (!prepared.ok) {
      notify({
        title: 'Upload blocked',
        description: prepared.error,
        tone: 'error',
      });
      return;
    }

    if (prepared.mode === 'gif') {
      await uploadPreparedQuickMedia(kind, prepared.file);
      return;
    }

    setQuickCrop({ kind, src: prepared.dataUrl });
  };

  return (
    <div className="flex-1 pb-16 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
      <div className="container mx-auto px-4 max-w-3xl py-10 space-y-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--sf-action)] transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        <ScrollReveal>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              Settings
            </h1>
          </div>
        </ScrollReveal>

        {/* 1. Account Summary Card */}
        <div className="overflow-hidden rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
          <div className="relative aspect-[16/5] w-full border-b border-[var(--border-subtle)] bg-[var(--bg-inset)]">
            <ProfileBanner url={profile?.banner_url} className="h-full w-full" />
            {uploadingMedia === 'banner' && (
              <div className="absolute inset-0 flex items-center justify-center gap-2 bg-[var(--bg-canvas)]/75 text-xs font-medium text-[var(--text-primary)] backdrop-blur-sm">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Uploading banner...
              </div>
            )}
          </div>
          <div className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="relative">
                <ProfileAvatar
                  url={profile?.avatar_url}
                  name={profile?.full_name}
                  size={48}
                  className="rounded-xl"
                />
                {uploadingMedia === 'avatar' && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-[var(--bg-canvas)]/75 backdrop-blur-sm">
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--text-primary)]" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div>
                <h3 className="font-bold text-[var(--text-primary)] text-base">
                  {profile?.full_name || 'My Profile'}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5 mt-0.5">
                  <Mail className="w-3.5 h-3.5 text-[var(--sf-action)]" />
                  {profile?.college_email || user?.email}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={quickAvatarInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="sr-only"
                onChange={(event) => {
                  void handleQuickMediaUpload('avatar', event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
              <input
                ref={quickBannerInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="sr-only"
                onChange={(event) => {
                  void handleQuickMediaUpload('banner', event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={uploadingMedia !== null}
                onClick={() => quickAvatarInputRef.current?.click()}
                className="sf-btn-secondary h-9 rounded-lg text-xs disabled:opacity-60"
              >
                {uploadingMedia === 'avatar' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {uploadingMedia === 'avatar' ? 'Uploading...' : 'Avatar'}
              </button>
              <button
                type="button"
                disabled={uploadingMedia !== null}
                onClick={() => quickBannerInputRef.current?.click()}
                className="sf-btn-secondary h-9 rounded-lg text-xs disabled:opacity-60"
              >
                {uploadingMedia === 'banner' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {uploadingMedia === 'banner' ? 'Uploading...' : 'Banner'}
              </button>
              <Link
                href="/onboarding"
                className="sf-btn-secondary h-9 rounded-lg text-xs"
              >
                Edit Profile
              </Link>
            </div>
          </div>
        </div>

        {/* 2. Billing & Membership */}
        <div className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CreditCard className="w-5 h-5 text-[var(--sf-action)]" />
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                  Billing &amp; Membership
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  30-day digital software membership. Activates automatically once QRIS payment is verified.
                </p>
              </div>
            </div>
            <TierBadge tier={tier} showFree />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                Active plan
              </p>
              <p className="mt-1 text-lg font-bold text-[var(--text-primary)]">{TIER_META[tier].name}</p>
              <p className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                {tier === 'free'
                  ? 'Rp 0 / mo · Free forever'
                  : `${TIER_META[tier].priceLabel} / mo · ${TIER_META[tier].priceUsdLabel}`}
              </p>
              {tier !== 'free' && (
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  Active until:{' '}
                  {profile?.subscription_expires_at
                    ? new Date(profile.subscription_expires_at).toLocaleDateString('en-US', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })
                    : '30 days from payment'}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                Upgrade plan
              </p>
              <div className="mt-2 flex flex-col gap-2.5">
                {tier === 'free' && (
                  <div className="flex flex-col gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {PRICING_CATALOG.plus.shortLabel} · {PRICING_CATALOG.plus.priceLabel}
                        </span>
                        <span className="line-through text-[var(--text-muted)] tabular-nums text-xs">
                          {PRICING_CATALOG.plus.originalPriceLabel}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {PRICING_CATALOG.plus.periodLabel}
                        </span>
                      </div>
                      <span className="rounded-full border border-[var(--sf-action)]/35 bg-[#FF5E3A]/12 px-2 py-0.5 text-[10px] font-semibold text-[var(--sf-action)]">
                        {PRICING_CATALOG.plus.discountBadge}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openUpgradeModal({
                          feature: 'Plus membership',
                          title: 'Unlock unlimited applications',
                          description:
                            `Plus ${PRICING_CATALOG.plus.priceLabel} per 30 days: unlimited applications, 5 projects, skill-gap breakdown, and direct talent invites.`,
                          recommendedTier: 'plus',
                        })
                      }
                      className="sf-btn-primary h-9 w-full rounded-lg text-xs tabular-nums"
                    >
                      {`${PRICING_CATALOG.plus.shortLabel} · ${PRICING_CATALOG.plus.priceLabel} ${PRICING_CATALOG.plus.periodLabel}`}
                    </button>
                  </div>
                )}
                {tier !== 'pro' && (
                  <div className="flex flex-col gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {tier === 'plus'
                            ? `${PRICING_CATALOG.plusToProUpgrade.shortLabel} · ${PRICING_CATALOG.plusToProUpgrade.priceLabel}`
                            : `${PRICING_CATALOG.pro.shortLabel} · ${PRICING_CATALOG.pro.priceLabel}`}
                        </span>
                        <span className="line-through text-[var(--text-muted)] tabular-nums text-xs">
                          {tier === 'plus'
                            ? PRICING_CATALOG.plusToProUpgrade.originalPriceLabel
                            : PRICING_CATALOG.pro.originalPriceLabel}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {PRICING_CATALOG.pro.periodLabel}
                        </span>
                      </div>
                      <span className="rounded-full border border-[var(--sf-gold)]/40 bg-[var(--sf-gold)]/12 px-2 py-0.5 text-[10px] font-semibold text-[var(--sf-gold)]">
                        {tier === 'plus'
                          ? PRICING_CATALOG.plusToProUpgrade.discountBadge
                          : PRICING_CATALOG.pro.discountBadge}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openUpgradeModal({
                          feature: 'Pro membership',
                          title:
                            tier === 'plus'
                              ? `Upgrade from Plus to Pro for ${PRICING_CATALOG.plusToProUpgrade.priceLabel}`
                              : 'Get maximum campus reach',
                          description:
                            tier === 'plus'
                              ? `Upgrade your Plus membership to Pro for ${PRICING_CATALOG.plusToProUpgrade.priceLabel} (all fees included): highlighted projects, priority applications, and Pro Builder boost.`
                              : `Pro ${PRICING_CATALOG.pro.priceLabel} per 30 days: everything in Plus, highlighted projects, priority applications, and Pro Builder boost.`,
                          recommendedTier: 'pro',
                        })
                      }
                      className="sf-btn-secondary h-9 w-full rounded-lg text-xs tabular-nums"
                    >
                      {tier === 'plus'
                        ? `Upgrade to Pro · ${PRICING_CATALOG.plusToProUpgrade.priceLabel}`
                        : `${PRICING_CATALOG.pro.shortLabel} · ${PRICING_CATALOG.pro.priceLabel} ${PRICING_CATALOG.pro.periodLabel}`}
                    </button>
                  </div>
                )}
                {tier === 'pro' && (
                  <p className="text-xs text-[var(--text-secondary)]">You are on the highest tier.</p>
                )}
                <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                  QRIS payments are processed securely. Prices include VAT with zero checkout surcharges.
                </p>
              </div>
            </div>
          </div>

          {tier !== 'free' && (
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3">
              {cancelConfirm ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-[var(--text-secondary)]">
                    Cancel membership now? Plus/Pro access ends immediately. Billing receipts remain saved.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setCancelConfirm(false)}
                      className="sf-btn-secondary h-8 rounded-lg px-3 text-xs"
                    >
                      Keep plan
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCancelMembership()}
                      disabled={isCancelling}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white disabled:opacity-60"
                    >
                      {isCancelling ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          Cancelling…
                        </>
                      ) : (
                        'Yes, cancel'
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-[var(--text-secondary)]">
                    Memberships do not auto-renew. You can cancel anytime.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCancelConfirm(true)}
                    className="h-8 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-semibold text-rose-300"
                  >
                    Cancel membership
                  </button>
                </div>
              )}
            </div>
          )}

          <Link href="/pricing" className="sf-link-inline text-xs">
            Compare all plans on Pricing
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <BillingReceipts transactions={transactions} />

        <CommitteeAdmissionCard />

        <ProfileMediaEditor />

        {/* 2. Password Change Section */}
        <div className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-5">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-[var(--sf-action)]" />
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              Change Password
            </h2>
          </div>

          <form onSubmit={handleUpdatePassword} className="space-y-4 max-w-md">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                New Password
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="w-full text-xs p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full text-xs p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)]"
              />
            </div>

            {passwordStatus?.error && (
              <div className="sf-shake p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{passwordStatus.error}</span>
              </div>
            )}

            {passwordStatus?.success && (
              <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{passwordStatus.success}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isUpdatingPassword || !newPassword}
              className="sf-btn-primary h-9 rounded-lg text-xs"
            >
              {isUpdatingPassword ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Updating password...
                </>
              ) : (
                'Save New Password'
              )}
            </button>
          </form>
        </div>

        {/* 3. Notification Preferences */}
        <div className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-5">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-[var(--sf-action)]" />
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              Email Notification Preferences
            </h2>
          </div>

          <form onSubmit={handleSavePreferences} className="space-y-3">
            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] cursor-pointer hover:bg-[var(--bg-elevated)] transition-colors">
              <input
                type="checkbox"
                checked={notifyShortlist}
                onChange={(e) => setNotifyShortlist(e.target.checked)}
                className="mt-0.5 rounded w-4 h-4 accent-[var(--sf-action)]"
              />
              <div className="text-xs">
                <span className="font-semibold text-[var(--text-primary)] block">Shortlist &amp; Application Decisions</span>
                <span className="text-[var(--text-secondary)]">
                  Get notified when project leads shortlist, accept, or update your applications.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] cursor-pointer hover:bg-[var(--bg-elevated)] transition-colors">
              <input
                type="checkbox"
                checked={notifyMessages}
                onChange={(e) => setNotifyMessages(e.target.checked)}
                className="mt-0.5 rounded w-4 h-4 accent-[var(--sf-action)]"
              />
              <div className="text-xs">
                <span className="font-semibold text-[var(--text-primary)] block">Squad Message Alerts</span>
                <span className="text-[var(--text-secondary)]">
                  Receive email notices when a teammate or lead replies in an active thread.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] cursor-pointer hover:bg-[var(--bg-elevated)] transition-colors">
              <input
                type="checkbox"
                checked={notifyInvites}
                onChange={(e) => setNotifyInvites(e.target.checked)}
                className="mt-0.5 rounded w-4 h-4 accent-[var(--sf-action)]"
              />
              <div className="text-xs">
                <span className="font-semibold text-[var(--text-primary)] block">Workmate Invitations</span>
                <span className="text-[var(--text-secondary)]">
                  Receive alerts when campus project leads invite your profile directly to a role.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] cursor-pointer hover:bg-[var(--bg-elevated)] transition-colors">
              <input
                type="checkbox"
                checked={notifyDigest}
                onChange={(e) => setNotifyDigest(e.target.checked)}
                className="mt-0.5 rounded w-4 h-4 accent-[var(--sf-action)]"
              />
              <div className="text-xs">
                <span className="font-semibold text-[var(--text-primary)] block">Weekly Campus Digest</span>
                <span className="text-[var(--text-secondary)]">
                  A once-a-week roundup of new open roles matching your skill tags.
                </span>
              </div>
            </label>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={isSavingPrefs}
                className="sf-btn-primary h-9 rounded-lg text-xs"
              >
                {isSavingPrefs ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Saving preferences...
                  </>
                ) : (
                  'Save Preferences'
                )}
              </button>
              {prefsSaved && (
                <span className="sf-check-pop text-xs font-semibold text-[var(--sf-emerald-soft)] flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Saved
                </span>
              )}
            </div>
          </form>
        </div>

        {/* 4. Danger Zone: Delete Account */}
        <div className="p-5 rounded-2xl bg-rose-950/15 border border-rose-500/30 space-y-4">
          <div className="flex items-center gap-2.5 text-rose-400 font-bold">
            <Trash2 className="w-5 h-5" />
            <h2 className="text-base sm:text-lg text-[var(--text-primary)]">Danger Zone</h2>
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-xl">
            Deleting your account permanently removes your student profile, skills portfolio, applications, and any project roles you created. This cannot be undone.
          </p>
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="px-4 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/35 text-xs font-semibold transition-colors cursor-pointer"
          >
            Delete Account Permanently
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <ModalPortal>
        <div className="fixed inset-0 z-[130] flex items-start justify-center overflow-y-auto overscroll-contain p-4 bg-black/75 backdrop-blur-sm sm:p-6" data-lenis-prevent>
          <div className="my-auto bg-[var(--bg-surface)] rounded-3xl max-w-md w-full border border-rose-500/40 p-6 shadow-2xl space-y-4 text-[var(--text-primary)]">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-400 border border-rose-500/30 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[var(--text-primary)]">Delete Account?</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                Are you sure you want to delete your SkillForge student profile? All your data and open project applications will be removed.
              </p>
            </div>
            {deleteError && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 text-rose-300 text-xs">
                {deleteError}
              </div>
            )}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => setShowDeleteModal(false)}
                className="sf-btn-secondary h-9 rounded-lg text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={handleDeleteAccount}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 px-4 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {isDeletingAccount ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Deleting...
                  </>
                ) : (
                  'Confirm Account Deletion'
                )}
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}
      {quickCrop && (
        <ImageCropper
          src={quickCrop.src}
          aspect={MEDIA_SPECS[quickCrop.kind].aspect}
          title={quickCrop.kind === 'avatar' ? 'Crop your profile photo' : 'Crop your profile banner'}
          outputWidth={MEDIA_SPECS[quickCrop.kind].outputWidth}
          minWidth={MEDIA_SPECS[quickCrop.kind].minWidth}
          minHeight={MEDIA_SPECS[quickCrop.kind].minHeight}
          onCancel={() => setQuickCrop(null)}
          onSave={(croppedDataUrl) => {
            const { kind } = quickCrop;
            setQuickCrop(null);
            void uploadPreparedQuickMedia(kind, croppedDataUrl);
          }}
        />
      )}
    </div>
  );
}
