'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Code2,
  ExternalLink,
  FileText,
  GraduationCap,
  Pencil,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import type { Profile, ProjectWithRoles, SubscriptionTier } from '@/types/database';
import { dataService, supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useSubscription } from '@/hooks/useSubscription';
import { useToast } from '@/components/ui/ToastProvider';
import { SkillCombobox } from '@/components/ui/SkillCombobox';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { ProfileAvatar, ProfileBanner } from '@/components/profile/ProfileMedia';
import { CampusStamp } from '@/components/ui/CampusStamp';
import { CategoryPill } from '@/components/ui/CategoryPill';
import { TierBadge } from '@/components/subscription/TierBadge';
import { ProProjectPill } from '@/components/subscription/ProProjectPill';
import { InviteWorkmateModal } from '@/components/InviteWorkmateModal';
import { isProjectPro } from '@/lib/subscription';

export default function PublicProfilePage() {
  const params = useParams();
  const router = useRouter();
  const profileId = typeof params?.id === 'string' ? params.id : Array.isArray(params?.id) ? params.id[0] : '';

  const { user, profile: viewerProfile, isAdmin } = useAuth();
  const { isId } = useLanguage();
  const { isPlusOrHigher, openUpgradeModal } = useSubscription();
  const { notify } = useToast();

  const [person, setPerson] = useState<Profile | null>(null);
  const [ledProjects, setLedProjects] = useState<ProjectWithRoles[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [adminEditOpen, setAdminEditOpen] = useState(false);
  const [adminSaving, setAdminSaving] = useState(false);
  const [adminDraft, setAdminDraft] = useState<{
    full_name: string;
    major: string;
    faculty: string;
    cohort_year: number;
    bio: string;
    portfolio_url: string;
    skill_tags: string[];
    subscription_tier: SubscriptionTier;
    is_available_for_workmates: boolean;
  } | null>(null);

  const effectivePerson = useMemo(() => {
    if (!person) return null;
    if (viewerProfile && viewerProfile.id === person.id) {
      return {
        ...person,
        ...viewerProfile,
        avatar_url: viewerProfile.avatar_url || person.avatar_url || '',
        banner_url: viewerProfile.banner_url || person.banner_url || '',
      };
    }
    return person;
  }, [person, viewerProfile]);

  const university = useMemo(() => {
    if (!effectivePerson) return null;
    return (
      effectivePerson.university ||
      PRESEEDED_UNIVERSITIES.find((item) => item.id === effectivePerson.university_id) ||
      null
    );
  }, [effectivePerson]);

  const openAdminEditor = () => {
    if (!effectivePerson) return;
    setAdminDraft({
      full_name: effectivePerson.full_name || '',
      major: effectivePerson.major || '',
      faculty: effectivePerson.faculty || '',
      cohort_year: effectivePerson.cohort_year || new Date().getFullYear(),
      bio: effectivePerson.bio || '',
      portfolio_url: effectivePerson.portfolio_url || '',
      skill_tags: effectivePerson.skill_tags ?? [],
      subscription_tier: effectivePerson.subscription_tier ?? 'free',
      is_available_for_workmates: effectivePerson.is_available_for_workmates !== false,
    });
    setAdminEditOpen(true);
  };

  const handleAdminSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectivePerson || !adminDraft) return;
    try {
      setAdminSaving(true);
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error(
          isId
            ? 'Sesi admin berakhir. Silakan masuk kembali.'
            : 'Admin session expired. Please sign in again.'
        );
      }
      const res = await fetch('/api/admin/manage', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'update_profile',
          profileId: effectivePerson.id,
          profileData: adminDraft,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || (isId ? 'Gagal memperbarui profil.' : 'Could not update profile.'));
      if (data?.profile) {
        setPerson(data.profile as Profile);
      } else {
        setPerson((prev) => (prev ? { ...prev, ...adminDraft } : prev));
      }
      setAdminEditOpen(false);
      notify({ title: isId ? 'Profil diperbarui (Admin)' : 'Profile updated (Admin)', tone: 'success' });
    } catch (err) {
      notify({
        title: isId ? 'Pembaruan admin gagal' : 'Admin update failed',
        description:
          err instanceof Error ? err.message : isId ? 'Gagal memperbarui profil.' : 'Could not update profile.',
        tone: 'error',
      });
    } finally {
      setAdminSaving(false);
    }
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!profileId) {
        setIsLoading(false);
        return;
      }
      try {
        setIsLoading(true);
        const [loadedProfile, allProjects] = await Promise.all([
          dataService.getProfile(profileId),
          dataService.getProjects(),
        ]);
        if (!active) return;
        setPerson(loadedProfile);
        setLedProjects(
          allProjects.filter((project) => project.creator_id === profileId && project.status === 'Open')
        );
      } catch (err) {
        console.error('Failed to load student profile:', err);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [profileId]);

  const isOwnProfile = Boolean(user?.id && effectivePerson?.id && user.id === effectivePerson.id);
  const tier = effectivePerson?.subscription_tier ?? 'free';

  const handleInvite = () => {
    if (!effectivePerson) return;
    if (!user) {
      router.push('/login');
      return;
    }
    if (!isPlusOrHigher) {
      openUpgradeModal({
        feature: isId ? 'Undang Langsung ke Tim' : 'Direct Invite to Squad',
        title: isId ? 'Undang rekan kerja dengan Plus' : 'Invite workmates with Plus',
        description: isId
          ? 'Plus (Rp 15.000/bln) membuka fitur Undang ke peran langsung di setiap profil mahasiswa. Pilih salah satu peran terbukamu dan kirim undangan.'
          : 'Plus (Rp 15.000/mo) unlocks direct Invite to role on every student profile. Pick one of your open roles and send the invite.',
        recommendedTier: 'plus',
      });
      return;
    }
    setInviteOpen(true);
  };

  const handleExternalLink = (url?: string | null) => {
    if (!url) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  if (isLoading) {
    return (
      <div className="flex-1 bg-sf-canvas pb-16 text-sf-foreground">
        <div className="container mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
          <div className="h-5 w-32 animate-pulse rounded bg-[var(--bg-elevated)]" />
          <div className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="h-36 w-full animate-pulse bg-[var(--bg-inset)]" />
            <div className="p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-4">
                <div className="h-18 w-18 animate-pulse rounded-2xl bg-[var(--bg-elevated)]" />
                <div className="space-y-2">
                  <div className="h-6 w-48 animate-pulse rounded bg-[var(--bg-elevated)]" />
                  <div className="h-4 w-36 animate-pulse rounded bg-[var(--bg-elevated)]" />
                </div>
              </div>
              <div className="h-16 w-full animate-pulse rounded-xl bg-[var(--bg-inset)]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!effectivePerson) {
    return (
      <div className="flex-1 bg-sf-canvas pb-16 text-sf-foreground">
        <div className="container mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
          <h1 className="text-2xl font-medium text-[var(--text-primary)]">
            {isId ? 'Profil mahasiswa tidak ditemukan' : 'Student profile not found'}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {isId
              ? 'Akun ini mungkin telah dihapus atau belum menyelesaikan pengaturan profil kampus.'
              : "This account may have been removed or hasn't completed campus setup yet."}
          </p>
          <div className="pt-2">
            <Link href="/talent" className="sf-btn-primary text-xs">
              {isId ? 'Jelajahi direktori talenta' : 'Browse talent directory'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const firstName =
    effectivePerson.full_name?.split(' ')[0] || (isId ? 'mahasiswa ini' : 'this student');
  const skills = effectivePerson.skill_tags ?? [];

  return (
    <div className="flex-1 bg-sf-canvas pb-16 text-sf-foreground">
      <div className="container mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-8">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {isId ? 'Kembali' : 'Back'}
          </button>
          <Link
            href="/talent"
            className="text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--sf-action)]"
          >
            {isId ? 'Direktori talenta' : 'Talent directory'}
          </Link>
        </div>

        {/* Main Profile Card */}
        <article className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="aspect-[16/5] w-full overflow-hidden border-b border-[var(--border-subtle)]">
            <ProfileBanner url={effectivePerson.banner_url} className="h-full w-full" />
          </div>

          <div className="p-6 sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <ProfileAvatar
                  url={effectivePerson.avatar_url}
                  name={effectivePerson.full_name}
                  size={72}
                  className="shrink-0 rounded-2xl"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-3xl">
                      {effectivePerson.full_name || (isId ? 'Mahasiswa Kampus' : 'Campus Student')}
                    </h1>
                    <TierBadge tier={tier} proAsBuilder />
                  </div>

                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    <GraduationCap className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
                    <span>{effectivePerson.major || (isId ? 'Mahasiswa S1' : 'Undergraduate')}</span>
                    {effectivePerson.faculty && (
                      <>
                        <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                        <span>{effectivePerson.faculty}</span>
                      </>
                    )}
                    {effectivePerson.cohort_year && (
                      <>
                        <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                        <span>
                          {isId ? `Angkatan ${effectivePerson.cohort_year}` : `Class of ${effectivePerson.cohort_year}`}
                        </span>
                      </>
                    )}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                    {university && (
                      <Link href={`/opportunities?campus=${encodeURIComponent(university.id)}`}>
                        <CampusStamp
                          code={university.short_name}
                          className="cursor-pointer transition-colors hover:border-[var(--sf-action)]"
                        />
                      </Link>
                    )}
                    {effectivePerson.trust_score != null && (effectivePerson.vouch_count ?? 0) > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--sf-emerald-soft)]">
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        {isId
                          ? `${effectivePerson.trust_score}% Kepercayaan (${effectivePerson.vouch_count})`
                          : `${effectivePerson.trust_score}% Trust (${effectivePerson.vouch_count})`}
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-[var(--text-muted)]">
                        {isId ? 'Pembangun baru' : 'New builder'}
                      </span>
                    )}
                    {effectivePerson.is_available_for_workmates !== false && (
                      <span className="inline-flex items-center gap-1 font-medium text-[var(--sf-emerald-soft)]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--sf-emerald)]" aria-hidden="true" />
                        {isId ? 'Tersedia untuk tim' : 'Available for squads'}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {isOwnProfile ? (
                  <Link href="/profile" className="sf-btn-primary h-9 px-4 text-xs">
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    {isId ? 'Edit profil' : 'Edit profile'}
                  </Link>
                ) : (
                  <>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={openAdminEditor}
                        className="sf-btn-secondary h-9 px-3.5 text-xs cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
                        {isId ? 'Edit Profil (Admin)' : 'Edit Profile (Admin)'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleInvite}
                      className="sf-btn-primary h-9 px-4 text-xs cursor-pointer"
                    >
                      <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      {isPlusOrHigher
                        ? isId
                          ? 'Undang ke tim'
                          : 'Invite to squad'
                        : isId
                          ? 'Undang · Plus'
                          : 'Invite · Plus'}
                    </button>
                  </>
                )}

                {effectivePerson.portfolio_url && (
                  <button
                    type="button"
                    onClick={() => handleExternalLink(effectivePerson.portfolio_url)}
                    className="sf-btn-secondary h-9 px-3 text-xs cursor-pointer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    {isId ? 'Portofolio' : 'Portfolio'}
                  </button>
                )}

                {effectivePerson.github_url && (
                  <button
                    type="button"
                    onClick={() => handleExternalLink(effectivePerson.github_url)}
                    className="sf-btn-secondary h-9 px-3 text-xs cursor-pointer"
                  >
                    <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                    GitHub
                  </button>
                )}

                {effectivePerson.cv_url && (
                  <button
                    type="button"
                    onClick={() => handleExternalLink(effectivePerson.cv_url)}
                    className="sf-btn-secondary h-9 px-3 text-xs cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    CV
                  </button>
                )}

                {effectivePerson.linkedin_url && (
                  <button
                    type="button"
                    onClick={() => handleExternalLink(effectivePerson.linkedin_url)}
                    className="sf-btn-secondary h-9 px-3 text-xs cursor-pointer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    LinkedIn
                  </button>
                )}
              </div>
            </div>

            {/* Bio */}
            <div className="mt-6 border-t border-[var(--border-subtle)] pt-6">
              <h2 className="text-xs font-medium text-[var(--text-muted)]">
                {isId ? 'Tentang' : 'About'}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
                {effectivePerson.bio ||
                  (isId
                    ? 'Pembangun kampus terverifikasi di SkillForge.'
                    : 'Verified campus builder on SkillForge.')}
              </p>
            </div>

            {/* Skills */}
            {skills.length > 0 && (
              <div className="mt-6 border-t border-[var(--border-subtle)] pt-6">
                <h2 className="text-xs font-medium text-[var(--text-muted)]">
                  {isId ? `Skill & keahlian (${skills.length})` : `Skills & proficiencies (${skills.length})`}
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </article>

        {/* Active Projects Led */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-medium text-[var(--text-primary)]">
              <Briefcase className="h-4 w-4 text-[var(--sf-action)]" aria-hidden="true" />
              {isId ? `Proyek yang dipimpin oleh ${firstName}` : `Projects led by ${firstName}`}
            </h2>
            <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
              {ledProjects.length} {isId ? 'aktif' : 'active'}
            </span>
          </div>

          {ledProjects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-8 text-center">
              <p className="text-sm text-[var(--text-secondary)]">
                {isId ? 'Belum ada postingan rekrutmen aktif saat ini.' : 'No active recruitment posts right now.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {ledProjects.map((proj) => {
                const openRolesCount = proj.roles.filter((r) => r.status === 'Open').length;
                const projUniv =
                  proj.university ||
                  PRESEEDED_UNIVERSITIES.find((item) => item.id === proj.university_id);
                return (
                  <Link
                    key={proj.id}
                    href={`/projects/${proj.id}`}
                    className={`group flex flex-col justify-between rounded-2xl border p-5 transition-colors hover:border-[var(--border-strong)] ${
                      isProjectPro(proj)
                        ? 'sf-pro-card'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <CampusStamp code={projUniv?.short_name} />
                        <CategoryPill category={proj.category} />
                        {isProjectPro(proj) && <ProProjectPill compact />}
                      </div>
                      <h3 className="mt-3 text-base font-semibold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--sf-action)]">
                        {proj.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {proj.description}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
                      <span className="font-mono tabular-nums text-[var(--text-muted)]">
                        {openRolesCount}{' '}
                        {isId ? 'peran terbuka' : openRolesCount === 1 ? 'open role' : 'open roles'}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-[var(--sf-action)]">
                        {isId ? 'Lihat proyek' : 'View project'}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {inviteOpen && effectivePerson && (
        <InviteWorkmateModal
          candidate={effectivePerson}
          isOpen={inviteOpen}
          onClose={() => setInviteOpen(false)}
        />
      )}

      {adminEditOpen && adminDraft && effectivePerson && (
        <ModalPortal>
        <div
          className="fixed inset-0 z-[150] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-md sm:p-6"
          data-lenis-prevent
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAdminEditOpen(false);
          }}
        >
          <form
            onSubmit={handleAdminSaveProfile}
            className="my-auto w-full max-w-xl space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  {isId ? 'Editor Profil Admin' : 'Admin Profile Editor'}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {isId ? 'Mengedit' : 'Editing'} {effectivePerson.full_name} ({effectivePerson.id.slice(0, 8)}…)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdminEditOpen(false)}
                className="rounded-lg px-2 py-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                {isId ? 'Tutup' : 'Close'}
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  {isId ? 'Nama lengkap' : 'Full name'}
                </span>
                <input
                  type="text"
                  required
                  value={adminDraft.full_name}
                  onChange={(e) => setAdminDraft({ ...adminDraft, full_name: e.target.value })}
                  className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  {isId ? 'Jurusan' : 'Major'}
                </span>
                <input
                  type="text"
                  value={adminDraft.major}
                  onChange={(e) => setAdminDraft({ ...adminDraft, major: e.target.value })}
                  className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  {isId ? 'Fakultas' : 'Faculty'}
                </span>
                <input
                  type="text"
                  value={adminDraft.faculty}
                  onChange={(e) => setAdminDraft({ ...adminDraft, faculty: e.target.value })}
                  className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  {isId ? 'Paket langganan' : 'Subscription tier'}
                </span>
                <CustomSelect
                  size="sm"
                  searchable={false}
                  value={adminDraft.subscription_tier}
                  onChange={(val) =>
                    setAdminDraft({ ...adminDraft, subscription_tier: val as SubscriptionTier })
                  }
                  options={[
                    { value: 'free', label: isId ? 'Gratis' : 'Free' },
                    { value: 'plus', label: 'Plus' },
                    { value: 'pro', label: 'Pro' },
                  ]}
                  ariaLabel={isId ? 'Paket langganan' : 'Subscription tier'}
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">Bio</span>
              <textarea
                rows={3}
                value={adminDraft.bio}
                onChange={(e) => setAdminDraft({ ...adminDraft, bio: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] p-3 text-xs"
              />
            </label>

            <div className="space-y-1 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">Skill</span>
              <SkillCombobox
                value={adminDraft.skill_tags}
                onChange={(skills) => setAdminDraft({ ...adminDraft, skill_tags: skills })}
                placeholder={isId ? 'Edit skill mahasiswa...' : 'Edit student skills...'}
              />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                onClick={() => setAdminEditOpen(false)}
                className="sf-btn-secondary h-9 px-4 text-xs"
              >
                {isId ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={adminSaving}
                className="sf-btn-primary h-9 px-4 text-xs disabled:opacity-50"
              >
                {adminSaving
                  ? isId
                    ? 'Menyimpan…'
                    : 'Saving…'
                  : isId
                    ? 'Simpan Perubahan'
                    : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}
    </div>
  );
}
