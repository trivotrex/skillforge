'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/ToastProvider';
import { supabase, isSupabaseConfigured, dataService } from '@/lib/supabaseClient';
import { ScrollReveal } from '@/components/ScrollReveal';
import { AuthTeaserGate } from '@/components/ui/AuthTeaserGate';
import { DashboardListSkeleton, ProfileHeaderSkeleton } from '@/components/ui/skeletons';
import { TierBadge } from '@/components/subscription/TierBadge';
import { useSubscription } from '@/hooks/useSubscription';
import { PLAN_ORDER, TIER_META } from '@/lib/subscription';
import { ProfileAvatar, ProfileMediaEditor } from '@/components/profile/ProfileMedia';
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
  Sparkles,
  ArrowRight,
} from 'lucide-react';

export default function SettingsPage() {
  const router = useRouter();
  const { user, profile, signOut, isLoading: isAuthLoading, refreshProfile } = useAuth();
  const { notify } = useToast();
  const { tier, upgradeTier, openUpgradeModal } = useSubscription();
  const demoEnabled = process.env.NEXT_PUBLIC_ENABLE_DEMO_TIER_SWITCH === 'true';
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelConfirm, setCancelConfirm] = useState(false);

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

  // Email Notification Preferences
  const [notifyApplications, setNotifyApplications] = useState(true);
  const [notifyStatusUpdates, setNotifyStatusUpdates] = useState(true);
  const [notifyInvites, setNotifyInvites] = useState(true);
  const [prefsSaved, setPrefsSaved] = useState(false);

  // Account deletion modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (isAuthLoading) {
    return (
      <div className="flex-1 pb-16 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
        <main className="container mx-auto px-4 max-w-3xl py-12 space-y-6">
          <ProfileHeaderSkeleton />
          <DashboardListSkeleton rows={3} />
        </main>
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
      setPasswordStatus({ success: 'Password successfully updated!' });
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

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    setPrefsSaved(true);
    notify({ title: 'Preferences saved', tone: 'success' });
    setTimeout(() => setPrefsSaved(false), 3000);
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
        await upgradeTier('free');
      } else {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.access_token) throw new Error('Sesi login tidak ditemukan.');
        const response = await fetch('/api/subscription/cancel', {
          method: 'POST',
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(payload?.error || 'Gagal membatalkan membership.');
        await refreshProfile();
        setTransactions(await dataService.getPaymentTransactions(user.id));
      }
      setCancelConfirm(false);
      notify({
        title: 'Membership dibatalkan',
        description: 'Akun kembali ke Campus Explorer. Riwayat transaksi tetap tersimpan.',
        tone: 'success',
      });
    } catch (err) {
      notify({
        title: 'Gagal membatalkan membership',
        description: err instanceof Error ? err.message : 'Silakan coba lagi.',
        tone: 'error',
      });
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="flex-1 pb-16 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
      <main className="container mx-auto px-4 max-w-3xl py-10 space-y-6">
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
        <div className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <ProfileAvatar
              url={profile?.avatar_url}
              name={profile?.full_name}
              size={48}
              className="rounded-xl"
            />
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
          <Link
            href="/onboarding"
            className="sf-btn-secondary h-9 rounded-lg text-xs"
          >
            Edit Profile
          </Link>
        </div>

        {/* 2. Billing & Membership */}
        <div className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-[var(--sf-action)]" />
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                  Billing &amp; Membership
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Membership software digital 30 hari. Aktivasi langsung setelah pembayaran terverifikasi.
                </p>
              </div>
            </div>
            <TierBadge tier={tier} showFree />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                Paket aktif
              </p>
              <p className="mt-1 text-lg font-bold text-[var(--text-primary)]">{TIER_META[tier].name}</p>
              <p className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                {tier === 'free'
                  ? 'Rp 0 / bulan · Selamanya gratis'
                  : `${TIER_META[tier].priceLabel} / bulan · ${TIER_META[tier].priceUsdLabel}`}
              </p>
              {tier !== 'free' && (
                <p className="mt-2 text-[11px] text-sf-quiet">
                  Aktif sampai:{' '}
                  {profile?.subscription_expires_at
                    ? new Date(profile.subscription_expires_at).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })
                    : '30 hari sejak pembayaran'}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-sf-border bg-sf-inset p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sf-quiet">
                Tingkatkan paket
              </p>
              <div className="mt-2 flex flex-col gap-2">
                {tier === 'free' && (
                  <button
                    type="button"
                    onClick={() =>
                      openUpgradeModal({
                        feature: 'Plus membership',
                        title: 'Unlock unlimited applications',
                        description:
                          'Plus Rp 15.000 per 30 hari: unlimited applications, 5 projects, skill-gap breakdown, and direct talent invites.',
                        recommendedTier: 'plus',
                      })
                    }
                    className="sf-btn-primary h-9 text-xs"
                  >
                     Plus · {TIER_META.plus.priceLabel} / bulan
                  </button>
                )}
                {tier !== 'pro' && (
                  <button
                    type="button"
                    onClick={() =>
                      openUpgradeModal({
                        feature: 'Pro membership',
                        title: 'Get maximum campus reach',
                        description:
                          'Pro Rp 25.000 per 30 hari: everything in Plus, highlighted projects, priority applications, and Pro Builder boost.',
                        recommendedTier: 'pro',
                      })
                    }
                    className="sf-btn-secondary h-9 text-xs"
                  >
                     Pro · {TIER_META.pro.priceLabel} / bulan
                  </button>
                )}
                {tier === 'pro' && (
                  <p className="text-xs text-sf-muted">Paket tertinggi sudah aktif.</p>
                )}
                <p className="text-[10px] leading-relaxed text-sf-quiet">
                  Pembayaran QRIS diproses oleh BAYAR GG. Harga sudah termasuk PPN dan tidak ada biaya tambahan di checkout.
                </p>
              </div>
            </div>
          </div>

          {demoEnabled && (
            <div className="rounded-2xl border border-sf-border bg-sf-inset p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sf-quiet">
                Instant demo switch · QA only
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PLAN_ORDER.map((plan) => {
                  const isCurrent = plan === tier;
                  return (
                    <button
                      key={plan}
                      type="button"
                      disabled={isCurrent}
                      onClick={async () => {
                        await upgradeTier(plan);
                        notify({
                          title:
                            plan === 'free'
                              ? 'Switched to Campus Explorer'
                              : `${plan === 'pro' ? 'Pro' : 'Plus'} activated`,
                          description: `${TIER_META[plan].name} is now your active plan.`,
                          tone: 'success',
                        });
                      }}
                      className={`rounded-xl border px-2.5 py-1.5 text-[10px] font-bold ${
                        isCurrent
                          ? 'border-sf-emerald/40 bg-sf-emerald/10 text-sf-emerald-soft'
                          : 'border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
                      }`}
                    >
                      {plan === 'free'
                        ? 'Free'
                        : plan === 'plus'
                          ? `Plus ${TIER_META.plus.priceLabel}`
                          : `Pro ${TIER_META.pro.priceLabel}`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tier !== 'free' && (
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3">
              {cancelConfirm ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-sf-muted">
                    Batalkan membership sekarang? Akses Plus/Pro berakhir segera. Riwayat transaksi tetap tersimpan.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setCancelConfirm(false)}
                      className="h-8 rounded-lg border border-sf-border bg-sf-surface px-3 text-[11px] font-semibold text-sf-muted"
                    >
                      Tidak
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCancelMembership()}
                      disabled={isCancelling}
                      className="h-8 rounded-lg bg-rose-600 px-3 text-[11px] font-bold text-white disabled:opacity-60"
                    >
                      {isCancelling ? 'Membatalkan…' : 'Ya, batalkan'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-sf-muted">
                    Membership tidak diperpanjang otomatis. Anda dapat membatalkan kapan saja.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCancelConfirm(true)}
                    className="h-8 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 text-[11px] font-bold text-rose-300"
                  >
                    Batalkan membership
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

        <ProfileMediaEditor />

        {/* 2. Password Change Section */}
        <div className="p-5 rounded-2xl bg-[#0f172a] border border-[#1e2d4a] shadow-lg space-y-5">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-sky-400" />
            <h2 className="text-base sm:text-lg font-bold text-white">
              Change Password
            </h2>
          </div>

          <form onSubmit={handleUpdatePassword} className="space-y-4 max-w-md">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                New Password
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="w-full text-xs p-3 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full text-xs p-3 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all"
              />
            </div>

            {passwordStatus?.error && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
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
              className="sf-button-primary px-4 py-2 rounded-xl text-white text-xs font-bold disabled:opacity-50 transition-all cursor-pointer shadow-md"
            >
              {isUpdatingPassword ? 'Updating...' : 'Save New Password'}
            </button>
          </form>
        </div>

        {/* 3. Notification Preferences */}
        <div className="p-5 rounded-2xl bg-[#0f172a] border border-[#1e2d4a] shadow-lg space-y-5">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base sm:text-lg font-bold text-white">
              Email Notification Preferences
            </h2>
          </div>

          <form onSubmit={handleSavePreferences} className="space-y-4">
            <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#0c1427] border border-[#1e2d4a] cursor-pointer hover:bg-[#111c38] transition-colors">
              <input
                type="checkbox"
                checked={notifyApplications}
                onChange={(e) => setNotifyApplications(e.target.checked)}
                className="mt-0.5 rounded text-sky-500 focus:ring-sky-500 w-4 h-4"
              />
              <div className="text-xs">
                <span className="font-bold text-white block">Incoming Applicant Alerts</span>
                <span className="text-slate-400">
                  Receive verified email notices when a student submits an application pitch to your project.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#0c1427] border border-[#1e2d4a] cursor-pointer hover:bg-[#111c38] transition-colors">
              <input
                type="checkbox"
                checked={notifyStatusUpdates}
                onChange={(e) => setNotifyStatusUpdates(e.target.checked)}
                className="mt-0.5 rounded text-sky-500 focus:ring-sky-500 w-4 h-4"
              />
              <div className="text-xs">
                <span className="font-bold text-white block">Application Decision Updates</span>
                <span className="text-slate-400">
                  Receive instant notices when project leads Shortlist, Accept, or update your submitted applications.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#0c1427] border border-[#1e2d4a] cursor-pointer hover:bg-[#111c38] transition-colors">
              <input
                type="checkbox"
                checked={notifyInvites}
                onChange={(e) => setNotifyInvites(e.target.checked)}
                className="mt-0.5 rounded text-sky-500 focus:ring-sky-500 w-4 h-4"
              />
              <div className="text-xs">
                <span className="font-bold text-white block">Workmate Invitations</span>
                <span className="text-slate-400">
                  Receive email alerts when campus leaders invite your profile directly to their team.
                </span>
              </div>
            </label>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md transition-all cursor-pointer"
              >
                Save Preferences
              </button>
              {prefsSaved && (
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Preferences saved!
                </span>
              )}
            </div>
          </form>
        </div>

        {/* 4. Danger Zone: Delete Account */}
        <div className="p-5 rounded-2xl bg-rose-950/20 border border-rose-900/50 space-y-4">
          <div className="flex items-center gap-2.5 text-rose-400 font-bold">
            <Trash2 className="w-5 h-5" />
            <h2 className="text-base sm:text-lg text-white">Danger Zone</h2>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed max-w-xl">
            Deleting your account will permanently remove your student profile, skills portfolio, applications, and any project roles you have created. This action cannot be reversed.
          </p>
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="px-4 py-2 rounded-xl bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800/80 text-xs font-bold transition-all cursor-pointer"
          >
            Delete Account Permanently
          </button>
        </div>
      </main>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#0f172a] rounded-3xl max-w-md w-full border border-rose-900/60 p-6 shadow-2xl space-y-4 text-slate-100">
            <div className="w-12 h-12 rounded-2xl bg-rose-950 text-rose-400 border border-rose-800/80 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Delete Account?</h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Are you sure you want to delete your SkillForge student profile? All your data and open project applications will be wiped.
              </p>
            </div>
            {deleteError && (
              <div className="p-2.5 rounded-xl bg-rose-950/60 text-rose-300 text-xs">
                {deleteError}
              </div>
            )}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={handleDeleteAccount}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-950/50 transition-all cursor-pointer"
              >
                {isDeletingAccount ? 'Deleting...' : 'Confirm Account Deletion'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
