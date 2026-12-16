'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ApplicationRequirementKey, RoleNeeded, Project, Profile } from '@/types/database';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { dataService } from '@/lib/supabaseClient';
import { SmartMatchBadge } from './SmartMatchBadge';
import { useToast } from '@/components/ui/ToastProvider';
import { AnimatedCheckmark } from '@/components/ui/uiverse-micro';
import { useSubscription } from '@/hooks/useSubscription';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { isActionRestricted } from '@/lib/moderation';
import {
  APPLICATION_REQUIREMENT_META,
  getMissingProfileFields,
  isValidPhoneNumber,
  isValidRequirementUrl,
  normalizeApplicantRequirements,
} from '@/lib/profileRequirements';
import {
  X,
  Send,
  AlertCircle,
  CheckCircle2,
  SlidersHorizontal,
  User,
  GraduationCap,
  Loader2,
  Lock,
  Zap,
  Phone,
  FileText,
  Link as LinkIcon,
} from 'lucide-react';

interface RoleApplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: RoleNeeded | null;
  project: Project | null;
  onSuccess: () => void;
}

export function RoleApplyModal({
  isOpen,
  onClose,
  role,
  project,
  onSuccess,
}: RoleApplyModalProps) {
  const { user, profile, isAdmin, needsOnboarding, updateProfile } = useAuth();
  const { isId } = useLanguage();
  const { notify } = useToast();
  const { tier, isPlusOrHigher, isPro, usageLimits, openUpgradeModal } = useSubscription();
  const [message, setMessage] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [requirementValues, setRequirementValues] = useState<
    Record<ApplicationRequirementKey, string>
  >({
    cv: '',
    portfolio: '',
    github: '',
    linkedin: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [activeApplicationCount, setActiveApplicationCount] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const closeDialog = () => {
    setMessage('');
    setError(null);
    setIsSubmitted(false);
    if (dialogRef.current?.open) dialogRef.current.close();
    onClose();
  };

  // Pre-fill required contact & document links from user's profile whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setPhoneNumber(profile?.whatsapp_number || '');
    setRequirementValues({
      cv: profile?.cv_url || '',
      portfolio: profile?.portfolio_url || '',
      github: profile?.github_url || '',
      linkedin: profile?.linkedin_url || '',
    });
  }, [
    isOpen,
    profile?.whatsapp_number,
    profile?.cv_url,
    profile?.portfolio_url,
    profile?.github_url,
    profile?.linkedin_url,
  ]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !role || !project || !dialog) return;

    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [isOpen, project, role]);

  useEffect(() => {
    if (isSubmitted) successHeadingRef.current?.focus();
  }, [isSubmitted]);

  // Free-plan usage meter: count active (Pending + Shortlisted) applications.
  useEffect(() => {
    if (!isOpen || !user) return;
    let active = true;
    dataService
      .getUserApplications(user.id)
      .then((apps) => {
        if (!active) return;
        setActiveApplicationCount(
          apps.filter((app) => app.status === 'Pending' || app.status === 'Shortlisted').length
        );
      })
      .catch(() => {
        // Leave the guard optimistic if the count cannot be loaded.
      });
    return () => {
      active = false;
    };
  }, [isOpen, user]);

  if (!isOpen || !role || !project) return null;

  const isAvailable = project.status === 'Open' && role.status === 'Open';
  const requiredExtraFields = normalizeApplicantRequirements(project.required_applicant_fields);
  const missingCoreFields = getMissingProfileFields(profile, isId);
  const previewMatch = calculateSkillMatch(profile?.skill_tags || [], role.required_skills);
  const pitchTip =
    previewMatch.matchedSkills.length > 0
      ? isId
        ? `Tonjolkan ${previewMatch.matchedSkills.slice(0, 3).join(', ')}${
            previewMatch.missingSkills.length > 0
              ? ` dan sebutkan satu hal yang sedang kamu pelajari (${previewMatch.missingSkills[0]}).`
              : '.'
          }`
        : `Lead with ${previewMatch.matchedSkills.slice(0, 3).join(', ')}${
            previewMatch.missingSkills.length > 0
              ? ` and name one gap you're actively learning (${previewMatch.missingSkills[0]}).`
              : '.'
          }`
      : isId
        ? 'Sebutkan skill yang paling dekat dengan peran ini dan satu proyek nyata di mana kamu menggunakannya.'
        : 'Name the skills you are closest to and one concrete project where you used them.';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError(isId ? 'Silakan masuk terlebih dahulu untuk mengirim lamaran.' : 'Please sign in first to submit an application.');
      return;
    }
    if (!isAdmin) {
      const check = isActionRestricted(profile, 'apply_role');
      if (check.restricted) {
        const msg =
          check.message ||
          (isId
            ? 'Pengajuan ke peran sedang dibatasi pada akun kamu.'
            : 'Applying to roles is currently restricted on your account.');
        setError(msg);
        notify({ title: isId ? 'Tindakan dibatasi' : 'Action restricted', description: msg, tone: 'error' });
        return;
      }
    }
    if (!isAvailable) {
      setError(
        isId
          ? 'Tidak dapat melamar: Proyek atau peran ini sudah ditutup dan tidak lagi menerima lamaran.'
          : 'Cannot apply: This project or role is closed and no longer accepting applications.'
      );
      return;
    }
    if (!isPlusOrHigher) {
      let liveCount = activeApplicationCount;
      try {
        const apps = await dataService.getUserApplications(user.id);
        liveCount = apps.filter(
          (app) => app.status === 'Pending' || app.status === 'Shortlisted'
        ).length;
        setActiveApplicationCount(liveCount);
      } catch {
        // Fall back to the loaded count if the refresh fails.
      }
      if (liveCount >= usageLimits.activeApplications) {
        openUpgradeModal({
          feature: isId ? 'Lamaran peran tanpa batas' : 'Unlimited role applications',
          title: isId ? 'Buka lamaran tanpa batas dengan Plus' : 'Unlock unlimited applications with Plus',
          description: isId
            ? `Penjelajah Kampus hanya mengizinkan ${usageLimits.activeApplications} lamaran aktif sekaligus. Plus seharga Rp 15.000/bulan dan menghapus batas tersebut di semua kampus.`
            : `Campus Explorer allows ${usageLimits.activeApplications} active applications at a time. Plus is Rp 15.000/bulan and removes the cap across every campus.`,
          recommendedTier: 'plus',
        });
        return;
      }
    }
    if (!phoneNumber.trim() || !isValidPhoneNumber(phoneNumber)) {
      setError(
        isId
          ? 'Masukkan nomor telepon / WhatsApp yang valid (minimal 8 digit) untuk melamar peran ini.'
          : 'Please enter a valid phone / WhatsApp number (at least 8 digits) to apply for this role.'
      );
      return;
    }

    for (const reqKey of requiredExtraFields) {
      const meta = APPLICATION_REQUIREMENT_META[reqKey];
      const val = requirementValues[reqKey]?.trim() || '';
      if (!val || !isValidRequirementUrl(val)) {
        setError(
          isId
            ? `Proyek ini mewajibkan ${meta.labelId} yang valid (diawali https:// atau http://).`
            : `This project requires a valid ${meta.labelEn} starting with https:// or http://.`
        );
        return;
      }
    }

    if (!message.trim()) {
      setError(isId ? 'Tulis catatan perkenalan singkat terlebih dahulu.' : 'Please write a brief pitch or introduction message.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      // Persist newly provided/updated phone number and required links to the applicant's profile
      const profileUpdates: Partial<Profile> = {};
      const trimmedPhone = phoneNumber.trim();
      if (trimmedPhone !== (profile?.whatsapp_number || '').trim()) {
        profileUpdates.whatsapp_number = trimmedPhone;
      }
      for (const reqKey of requiredExtraFields) {
        const meta = APPLICATION_REQUIREMENT_META[reqKey];
        const nextVal = requirementValues[reqKey].trim();
        const prevVal = String(profile?.[meta.profileField] || '').trim();
        if (nextVal !== prevVal) {
          profileUpdates[meta.profileField] = nextVal;
        }
      }
      if (Object.keys(profileUpdates).length > 0) {
        await updateProfile(profileUpdates);
      }

      await dataService.submitApplication(role.id, user.id, message.trim(), tier);
      setActiveApplicationCount((count) => count + 1);
      setIsSubmitted(true);
      notify({
        title: isId ? 'Lamaran terkirim' : 'Application sent',
        description: `${role.role_title} · ${project.title}`,
        tone: 'success',
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : isId
            ? 'Gagal mengirim lamaran. Silakan coba lagi.'
            : 'Failed to submit application. Please try again.';
      setError(message);
      notify({ title: isId ? 'Gagal mengirim lamaran' : 'Could not send application', description: message, tone: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="role-application-title"
      onCancel={(event) => {
        event.preventDefault();
        closeDialog();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) closeDialog();
      }}
      className="fixed inset-0 z-50 m-auto w-[calc(100%-2rem)] max-w-lg max-h-[calc(100dvh-1rem)] overflow-hidden p-0 bg-transparent text-sf-foreground backdrop:bg-black/62 backdrop:backdrop-blur-sm"
    >
      <div className="sf-surface flex max-h-[calc(100dvh-1rem)] w-full flex-col overflow-hidden rounded-3xl text-sf-foreground shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-sf-border bg-sf-inset px-6 py-4">
          <div>
            <h3 id="role-application-title" className="text-lg font-bold text-[var(--sf-foreground)]">
              {isId ? `Lamar ke ${role.role_title}` : `Apply for ${role.role_title}`}
            </h3>
            <p className="text-xs text-[var(--sf-text-subtle)] truncate">{project.title}</p>
          </div>
          <button
            type="button"
            onClick={closeDialog}
            aria-label={isId ? 'Tutup dialog lamaran' : 'Close application dialog'}
            className="p-1.5 rounded-xl text-[var(--sf-text-subtle)] hover:text-[var(--sf-foreground)] hover:bg-sf-raised transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div
          data-lenis-prevent
          className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-6"
        >
          {isSubmitted ? (
            <div className="py-8 flex flex-col items-center justify-center text-center space-y-3">
              <div className="sf-check-pop w-12 h-12 rounded-2xl bg-[var(--sf-emerald)]/15 text-[var(--sf-emerald-soft)] border border-[var(--sf-emerald)]/35 flex items-center justify-center">
                <AnimatedCheckmark className="w-7 h-7" strokeWidth={2.2} />
              </div>
              <h4 ref={successHeadingRef} tabIndex={-1} className="text-lg font-medium text-[var(--text-primary)] focus:outline-none" role="status" aria-live="polite">
                {isId ? 'Lamaran terkirim' : 'Application submitted'}
              </h4>
              <p className="text-sm text-[var(--text-secondary)] max-w-sm">
                {isId
                  ? 'Catatan pengajuan dan profil skill kamu telah dikirim ke pemimpin proyek. Kamu dapat memantau progresnya di Dasbor.'
                  : 'Your pitch note and skill profile have been sent to the project committee. You can track progress in your Dashboard.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setMessage('');
                  setError(null);
                  setIsSubmitted(false);
                  if (dialogRef.current?.open) dialogRef.current.close();
                  onSuccess();
                }}
                className="sf-button-primary mt-2 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
              >
                {isId ? 'Selesai' : 'Done'}
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : !user ? (
            <div className="space-y-4 rounded-2xl border border-sf-border bg-sf-inset p-5 text-center">
              <p className="text-sm text-[var(--sf-text-muted)]">
                {isId
                  ? 'Masuk untuk memperkenalkan dirimu dan melamar ke peran ini.'
                  : 'Sign in to introduce yourself and apply for this role.'}
              </p>
              <Link href="/login" onClick={closeDialog} className="sf-button-primary inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-bold">
                {isId ? 'Masuk untuk melamar' : 'Sign in to apply'}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isAvailable && (
                <div role="alert" className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-800/60 text-[var(--sf-maroon)] text-xs flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 text-[var(--sf-maroon)]" />
                  <span>
                    {isId
                      ? 'Posisi ini tidak lagi menerima lamaran karena proyek atau peran sudah ditutup.'
                      : 'This position is no longer accepting applications because the project or role has been closed.'}
                  </span>
                </div>
              )}
              {needsOnboarding && (
                <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-800/60 text-[var(--sf-amber)] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-[var(--sf-amber)]" />
                    <span>
                      {isId
                        ? `Profil kamu belum lengkap (${missingCoreFields.join(', ') || 'nama, angkatan, jurusan, skill'}). Lengkapi terlebih dahulu sebelum melamar.`
                        : `Your profile is missing ${missingCoreFields.join(', ') || 'name, class of, major, or skills'}. Complete it before applying.`}
                    </span>
                  </div>
                  <Link
                    href="/onboarding"
                    onClick={closeDialog}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-semibold rounded-xl text-center text-xs shrink-0"
                  >
                    {isId ? 'Lengkapi Profil →' : 'Complete Profile →'}
                  </Link>
                </div>
              )}

              {/* Skill Match Breakdown Box */}
              <div className="p-4 rounded-2xl bg-sf-inset border border-sf-border space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-sf-accent" />
                    {isId ? 'Cek Kecocokan Skill' : 'Skill Compatibility Check'}
                  </span>
                  <SmartMatchBadge
                    userSkills={profile?.skill_tags || []}
                    requiredSkills={role.required_skills}
                    compact
                  />
                </div>
                {isPlusOrHigher ? (
                  <SmartMatchBadge
                    userSkills={profile?.skill_tags || []}
                    requiredSkills={role.required_skills}
                    showBreakdown
                  />
                ) : (
                  <div className="rounded-xl border border-dashed border-sf-border bg-sf-surface p-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-sf-foreground">
                      <Lock className="h-3.5 w-3.5 text-sf-quiet" aria-hidden="true" />
                      {isId
                        ? 'Rincian celah skill adalah fitur Plus'
                        : 'Detailed skill-gap breakdown is a Plus feature'}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-sf-muted">
                      {isId
                        ? 'Lihat setiap skill yang cocok, celah skill yang layak dipelajari, dan tips pengajuan untuk peran ini.'
                        : 'See every matched skill, the gaps worth learning, and pitch tips for this role.'}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        openUpgradeModal({
                          feature: isId ? 'Rincian celah skill & kecocokan peran' : 'Skill-gap & role-fit breakdown',
                          title: isId ? 'Buka rincian celah skill dengan Plus' : 'Unlock the full skill-gap story with Plus',
                          description: isId
                            ? 'Plus seharga Rp 15.000/bulan dan menampilkan skill yang cocok, skill yang perlu dipelajari, tips pengajuan, dan lamaran tanpa batas.'
                            : 'Plus is Rp 15.000/bulan and shows matched skills, missing skills to learn, pitch tips, and all future applications.',
                          recommendedTier: 'plus',
                        })
                      }
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-sf-action/35 bg-sf-action/10 px-2.5 py-1.5 text-xs font-semibold text-sf-foreground transition-colors"
                    >
                      <SlidersHorizontal className="h-3 w-3 text-sf-action" aria-hidden="true" />
                      {isId ? 'Lihat rincian lengkap · Plus Rp 15.000' : 'See full breakdown · Plus Rp 15.000'}
                    </button>
                  </div>
                )}
                {isPlusOrHigher && (
                  <p className="rounded-lg border border-sf-emerald/25 bg-sf-emerald/[0.06] px-2.5 py-2 text-[10.5px] leading-relaxed text-sf-muted">
                    <strong className="font-bold text-sf-emerald-soft">
                      {isId ? 'Tips pengajuan:' : 'Pitch tip:'}
                    </strong>{' '}
                    {pitchTip}
                  </p>
                )}
              </div>

              {!isPlusOrHigher && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sf-border bg-sf-raised/60 px-3 py-2 text-xs">
                  <span className="font-medium text-sf-muted">
                    {isId ? 'Paket Gratis' : 'Free plan'} ·{' '}
                    <strong className="text-sf-foreground">{activeApplicationCount}/{usageLimits.activeApplications}</strong>{' '}
                    {isId ? 'lamaran aktif' : 'active applications'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      openUpgradeModal({
                        feature: isId ? 'Lamaran peran tanpa batas' : 'Unlimited role applications',
                        title: isId ? 'Lamar ke mana saja dengan Plus' : 'Apply everywhere with Plus',
                        description: isId
                          ? 'Plus menghapus batas 2 lamaran, membuka lamaran lintas kampus, dan menyertakan rincian skill lengkap seharga Rp 15.000/bulan.'
                          : 'Plus removes the 2-application cap, unlocks cross-campus applications, and includes the full skill breakdown for Rp 15.000/bulan.',
                        recommendedTier: 'plus',
                      })
                    }
                    className="font-bold text-sf-action hover:underline"
                  >
                    {isId ? 'Buka tanpa batas' : 'Unlock unlimited'}
                  </button>
                </div>
              )}

              {!isPro && (
                <button
                  type="button"
                  onClick={() =>
                    openUpgradeModal({
                      feature: isId ? 'Lamaran Pro Direkomendasikan' : 'Recommended Pro application',
                      title: isId ? 'Sematkan lamaranmu di paling atas kotak masuk' : 'Get pinned to the top of the inbox',
                      description: isId
                        ? 'Anggota Pro (Rp 25.000/bulan) mendapat label Direkomendasikan dan disematkan di atas pelamar standar bagi pemimpin proyek.'
                        : 'Pro members (Rp 25.000/bulan) have their applications tagged Recommended and pinned above standard applicants for the project lead.',
                      recommendedTier: 'pro',
                    })
                  }
                  className="flex w-full items-start gap-2 rounded-xl border border-sf-gold/35 bg-sf-gold/[0.07] px-3 py-2 text-left text-xs leading-relaxed text-sf-muted transition-transform active:scale-[0.99]"
                >
                  <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sf-gold" aria-hidden="true" />
                  <span>
                    <strong className="font-bold text-sf-foreground">
                      {isId ? 'Anggota Pro (Rp 25.000/bulan)' : 'Pro members (Rp 25.000/bulan)'}
                    </strong>{' '}
                    {isId
                      ? 'mendapat tanda “Direkomendasikan” di paling atas kotak masuk pemimpin proyek.'
                      : 'have their application pinned as ‘Recommended’ at the top of the project lead’s inbox.'}
                  </span>
                </button>
              )}

              {/* Applicant Profile Summary */}
              <div className="p-3 rounded-2xl bg-sf-action-subtle/40 border border-blue-900/50 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sf-action-bg text-[var(--sf-foreground)] font-bold flex items-center justify-center shrink-0 text-sm shadow-xs">
                  {profile?.full_name?.charAt(0) || <User className="w-4 h-4" />}
                </div>
                <div className="text-xs leading-tight">
                  <span className="font-semibold text-[var(--sf-foreground)] block">
                    {profile?.full_name || (isId ? 'Mahasiswa Anonim' : 'Anonymous Student')}
                  </span>
                  <span className="text-[var(--sf-text-subtle)] flex items-center gap-1 mt-0.5">
                    <GraduationCap className="w-3.5 h-3.5 text-sf-accent" />
                    {profile?.major || (isId ? 'Jurusan belum diisi' : 'Undecided Major')} •{' '}
                    {isId ? `Angkatan ${profile?.cohort_year || '2024'}` : `Cohort ${profile?.cohort_year || '2024'}`}
                  </span>
                </div>
              </div>

              {/* Required Contact & Project Document Fields */}
              <div className="space-y-3 rounded-2xl border border-sf-border bg-sf-inset p-4">
                <div>
                  <span className="text-xs font-semibold text-[var(--sf-foreground)]">
                    {isId ? 'Detail Wajib Lamaran' : 'Required Application Details'}
                  </span>
                  <p className="mt-0.5 text-xs text-[var(--sf-text-subtle)]">
                    {isId
                      ? 'Akan disimpan otomatis ke profilmu agar mudah dipakai di lamaran berikutnya.'
                      : 'Automatically saved to your profile so you do not have to re-enter it later.'}
                  </p>
                </div>

                {/* Phone / WhatsApp (Always Required) */}
                <div className="space-y-1">
                  <label htmlFor="application-phone" className="flex items-center gap-1.5 text-xs font-medium text-[var(--sf-text-muted)]">
                    <Phone className="h-3.5 w-3.5 text-sf-action" aria-hidden="true" />
                    {isId ? 'Nomor Telepon / WhatsApp' : 'Phone / WhatsApp Number'}{' '}
                    <span className="text-[var(--sf-maroon)]">*</span>
                  </label>
                  <input
                    id="application-phone"
                    type="tel"
                    required
                    placeholder="081234567890"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full rounded-xl border border-sf-border bg-sf-surface px-3 py-2 text-sm font-medium text-[var(--sf-foreground)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                  />
                </div>

                {/* Project-Required Links (CV, Portfolio, GitHub, LinkedIn) */}
                {requiredExtraFields.map((reqKey) => {
                  const meta = APPLICATION_REQUIREMENT_META[reqKey];
                  const Icon = reqKey === 'cv' ? FileText : LinkIcon;
                  return (
                    <div key={reqKey} className="space-y-1">
                      <label
                        htmlFor={`application-req-${reqKey}`}
                        className="flex items-center gap-1.5 text-xs font-medium text-[var(--sf-text-muted)]"
                      >
                        <Icon className="h-3.5 w-3.5 text-sf-action" aria-hidden="true" />
                        {isId ? meta.labelId : meta.labelEn}{' '}
                        <span className="text-[var(--sf-maroon)]">*</span>
                      </label>
                      <input
                        id={`application-req-${reqKey}`}
                        type="url"
                        required
                        placeholder={meta.placeholder}
                        value={requirementValues[reqKey]}
                        onChange={(e) =>
                          setRequirementValues((prev) => ({
                            ...prev,
                            [reqKey]: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-sf-border bg-sf-surface px-3 py-2 text-sm font-medium text-[var(--sf-foreground)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Pitch Note / Message Textarea */}
              <div className="space-y-1.5">
                <label htmlFor="application-pitch" className="block text-xs font-semibold text-[var(--sf-text-muted)]">
                  {isId ? 'Catatan Pengajuan & Perkenalan' : 'Pitch Note & Introduction'}{' '}
                  <span className="text-[var(--sf-maroon)]">*</span>
                </label>
                <textarea
                  id="application-pitch"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  autoFocus
                  placeholder={
                    isId
                      ? 'Perkenalkan dirimu, mata kuliah atau proyek yang relevan, serta alasanmu tertarik berkontribusi di tim ini...'
                      : 'Introduce yourself, your relevant coursework or projects, and why you are excited to contribute to this team...'
                  }
                  className="w-full text-sm p-3 rounded-xl border border-sf-border bg-sf-inset text-[var(--sf-foreground)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 resize-none transition-colors"
                  required
                />
                <div className="flex justify-between text-xs text-[var(--sf-text-quiet)]">
                  <span>
                    {isId
                      ? 'Jelaskan skill dan ketersediaan waktumu secara spesifik.'
                      : 'Be specific about your skills and availability.'}
                  </span>
                  <span>
                    {message.length} {isId ? 'karakter' : 'chars'}
                  </span>
                </div>
              </div>

              {error && (
                <div role="alert" className="sf-shake p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-[var(--sf-maroon)] text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-[var(--sf-maroon)]" />
                  <span>{error}</span>
                </div>
              )}

              {/* Modal Actions */}
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeDialog}
                  className="sf-btn-secondary h-9 text-xs"
                >
                  {isId ? 'Batal' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || needsOnboarding || !isAvailable}
                  className="sf-btn-primary h-9 text-xs"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      {isId ? 'Mengirim lamaran...' : 'Submitting application...'}
                    </>
                  ) : !isAvailable ? (
                    isId ? 'Posisi Ditutup' : 'Position Closed'
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      {isId ? 'Kirim Lamaran' : 'Submit Application'}
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </dialog>
  );
}
