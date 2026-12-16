'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { translateSkillTrack } from '@/lib/i18n';
import { useToast } from '@/components/ui/ToastProvider';
import { POPULAR_CAMPUS_MAJORS } from '@/lib/matchmaking';
import {
  PRESEEDED_UNIVERSITIES,
  verifyUniversity,
  UniversityVerificationResult,
} from '@/lib/universities';
import { University } from '@/types/database';
import { ProfileMediaEditor, ProfileAvatar, ProfileBanner } from '@/components/profile/ProfileMedia';
import {
  CustomSelect,
  SearchableSelect,
  type SelectOption,
  type SelectOptionGroup,
} from '@/components/ui/CustomSelect';
import { SkillCombobox } from '@/components/ui/SkillCombobox';
import { SKILL_TRACKS } from '@/lib/taxonomy';
import {
  GraduationCap,
  ChevronLeft,
  Check,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Phone,
  MessageCircle,
  Building2,
  SlidersHorizontal,
  Globe,
  ShieldCheck,
  FileText,
  Code2,
  Search,
  Plus,
} from 'lucide-react';

const SKILL_TRACK_NAMES = Object.keys(SKILL_TRACKS);

const PUBLIC_UNIV_IDS = new Set([
  'univ-ui', 'univ-itb', 'univ-ugm', 'univ-unair', 'univ-its',
  'univ-ub', 'univ-unpad', 'univ-undip', 'univ-uns', 'univ-ipb',
  'univ-unhas', 'univ-usu', 'univ-unud', 'univ-uny', 'univ-unj',
]);

const PRIVATE_UNIV_IDS = new Set([
  'univ-ciputra', 'univ-binus', 'univ-telkom', 'univ-uph', 'univ-trisakti',
  'univ-untar', 'univ-atmajaya', 'univ-unpar', 'univ-petra', 'univ-umn',
  'univ-president', 'univ-ubaya', 'univ-uii',
]);

const INTL_UNIV_IDS = new Set([
  'univ-nus', 'univ-ntu', 'univ-um', 'univ-unimelb', 'univ-sydney',
  'univ-monash', 'univ-harvard', 'univ-mit', 'univ-stanford', 'univ-oxford',
  'univ-cambridge', 'univ-tokyo', 'univ-tsinghua',
]);

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
    </svg>
  );
}

export default function ProfilePage() {
  const { user, profile, updateProfile } = useAuth();
  const { language, isId } = useLanguage();
  const { notify } = useToast();

  const universityGroups = useMemo<SelectOptionGroup[]>(
    () => [
      {
        label: isId ? 'Universitas Negeri Indonesia (PTN)' : 'Indonesian Public Universities (PTN)',
        options: PRESEEDED_UNIVERSITIES.filter((u) => PUBLIC_UNIV_IDS.has(u.id)).map((u) => ({
          value: u.id,
          label: `${u.name} (${u.short_name})`,
          hint: u.city,
        })),
      },
      {
        label: isId ? 'Universitas Swasta Indonesia (PTS)' : 'Indonesian Private Universities (PTS)',
        options: PRESEEDED_UNIVERSITIES.filter((u) => PRIVATE_UNIV_IDS.has(u.id)).map((u) => ({
          value: u.id,
          label: `${u.name} (${u.short_name})`,
          hint: u.city,
        })),
      },
      {
        label: isId ? 'Universitas Internasional' : 'International Universities',
        options: PRESEEDED_UNIVERSITIES.filter((u) => INTL_UNIV_IDS.has(u.id)).map((u) => ({
          value: u.id,
          label: `${u.name} (${u.short_name})`,
          hint: u.city,
        })),
      },
      {
        label: isId ? 'Lainnya / Belum Terdaftar' : 'Other / Unlisted',
        options: [
          {
            value: '__other__',
            label: isId
              ? 'Kampus Lainnya / Belum Terdaftar (Verifikasi Kustom)...'
              : 'Other / Unlisted Campus (Custom Verification)...',
          },
        ],
      },
    ],
    [isId]
  );

  const majorOptions = useMemo<SelectOption[]>(
    () => [
      ...POPULAR_CAMPUS_MAJORS.map((m) => ({ value: m, label: m })),
      { value: 'Other', label: isId ? 'Lainnya / Tidak Terdaftar' : 'Other / Not Listed' },
    ],
    [isId]
  );

  const cohortOptions = useMemo<SelectOption[]>(
    () =>
      [2027, 2026, 2025, 2024, 2023, 2022, 2021].map((yr) => ({
        value: String(yr),
        label: isId ? `Angkatan ${yr}` : `Class of ${yr}`,
      })),
    [isId]
  );

  const [fullName, setFullName] = useState('');
  const [collegeEmail, setCollegeEmail] = useState('');
  const [selectedUnivId, setSelectedUnivId] = useState('');
  const [customUnivName, setCustomUnivName] = useState('');
  const [customUnivDomain, setCustomUnivDomain] = useState('');
  const [isVerifyingUniv, setIsVerifyingUniv] = useState(false);
  const [univVerification, setUnivVerification] = useState<
    (UniversityVerificationResult & { university?: University }) | null
  >(null);

  const [faculty, setFaculty] = useState('');
  const [major, setMajor] = useState('');
  const [customMajor, setCustomMajor] = useState('');
  const [cohortYear, setCohortYear] = useState<number>(2024);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [activeSkillTrack, setActiveSkillTrack] = useState<string>(SKILL_TRACK_NAMES[0] ?? 'Frontend & Web');
  const [bio, setBio] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [telegramHandle, setTelegramHandle] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [cvUrl, setCvUrl] = useState('');
  const [isAvailable, setIsAvailable] = useState<boolean>(true);

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setCollegeEmail(profile.college_email || '');
      setSelectedUnivId(profile.university_id || 'univ-ui');
      setFaculty(profile.faculty || '');
      setCohortYear(profile.cohort_year || 2024);
      setSelectedSkills(profile.skill_tags || []);
      setBio(profile.bio || '');
      setWhatsappNumber(profile.whatsapp_number || '');
      setTelegramHandle(profile.telegram_handle || '');
      setLinkedinUrl(profile.linkedin_url || '');
      setPortfolioUrl(profile.portfolio_url || '');
      setGithubUrl(profile.github_url || '');
      setCvUrl(profile.cv_url || '');
      setIsAvailable(profile.is_available_for_workmates !== false);

      if (profile.major) {
        if (POPULAR_CAMPUS_MAJORS.includes(profile.major)) {
          setMajor(profile.major);
        } else {
          setMajor('Other');
          setCustomMajor(profile.major);
        }
      }
    }
  }, [profile]);

  const toggleSkill = (skill: string) => {
    const lower = skill.trim().toLowerCase();
    setSelectedSkills((prev) => {
      const exists = prev.some((item) => item.trim().toLowerCase() === lower);
      if (exists) {
        return prev.filter((item) => item.trim().toLowerCase() !== lower);
      }
      return [...prev, skill];
    });
  };

  const handleVerifyCustomUniv = async () => {
    if (!customUnivDomain.trim() && !customUnivName.trim()) return;
    setIsVerifyingUniv(true);
    try {
      const result = await verifyUniversity(customUnivDomain.trim(), customUnivName.trim());
      setUnivVerification(result);
      if (result.isReal && result.institutionName && !customUnivName.trim()) {
        setCustomUnivName(result.institutionName);
      }
    } catch (e: any) {
      setUnivVerification({
        isReal: false,
        institutionName: customUnivName || (isId ? 'Kampus Belum Terverifikasi' : 'Unverified Campus'),
        domain: customUnivDomain,
        confidence: 'unverified_commercial',
        message:
          e?.message ||
          (isId
            ? 'Tidak dapat memverifikasi kampus di registri pendidikan.'
            : 'Could not verify campus against educational registry.'),
      });
    } finally {
      setIsVerifyingUniv(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaveSuccess(false);
    setIsSaving(true);

    const resolvedMajor = major === 'Other' ? customMajor.trim() : major;

    if (!fullName.trim()) {
      setError(isId ? 'Nama lengkap wajib diisi.' : 'Full name is required.');
      setIsSaving(false);
      return;
    }
    if (!cohortYear || Number(cohortYear) < 2000) {
      setError(isId ? 'Tahun angkatan wajib dipilih.' : 'Class year is required.');
      setIsSaving(false);
      return;
    }
    if (!resolvedMajor) {
      setError(isId ? 'Jurusan wajib diisi.' : 'Major is required.');
      setIsSaving(false);
      return;
    }
    if (selectedSkills.length === 0) {
      setError(
        isId
          ? 'Pilih minimal 1 skill untuk melengkapi profilmu.'
          : 'Please select at least 1 skill to complete your profile.'
      );
      setIsSaving(false);
      return;
    }

    try {
      let matchedUniv = PRESEEDED_UNIVERSITIES.find((u) => u.id === selectedUnivId);
      let targetUnivId = selectedUnivId;

      if (selectedUnivId === '__other__') {
        if (!customUnivName.trim() && !customUnivDomain.trim()) {
          setError(
            isId
              ? 'Masukkan nama universitas kustom atau domain email kampusmu.'
              : 'Please provide your custom university name or campus email domain.'
          );
          setIsSaving(false);
          return;
        }

        let verifiedResult = univVerification;
        if (!verifiedResult) {
          verifiedResult = await verifyUniversity(customUnivDomain.trim(), customUnivName.trim());
          setUnivVerification(verifiedResult);
        }

        matchedUniv = verifiedResult?.university || {
          id: 'univ-other',
          name:
            customUnivName.trim() ||
            (isId ? 'Kampus Independen / Komunitas' : 'Independent / Community Campus'),
          short_name: (customUnivName.trim().split(' ')[0] || 'UNIV').slice(0, 10),
          domains: customUnivDomain ? [customUnivDomain.trim()] : ['other.edu'],
          city: verifiedResult?.country || (isId ? 'Global / Lainnya' : 'Global / Other'),
          badge_color: 'bg-indigo-600 text-[var(--sf-foreground)] border-indigo-700',
        };
        targetUnivId = matchedUniv.id;
      }

      await updateProfile({
        full_name: fullName.trim(),
        college_email: collegeEmail.trim(),
        university_id: targetUnivId,
        university: matchedUniv,
        faculty: faculty.trim(),
        major: resolvedMajor,
        cohort_year: Number(cohortYear),
        skill_tags: selectedSkills,
        bio: bio.trim(),
        whatsapp_number: whatsappNumber.trim(),
        telegram_handle: telegramHandle.trim(),
        linkedin_url: linkedinUrl.trim(),
        portfolio_url: portfolioUrl.trim(),
        github_url: githubUrl.trim(),
        cv_url: cvUrl.trim(),
        is_available_for_workmates: isAvailable,
      });

      setSaveSuccess(true);
      notify({
        title: isId ? 'Profil disimpan' : 'Profile saved',
        description: isId
          ? 'Daftar skill dan preferensi kontakmu sudah diperbarui.'
          : 'Your skills and contact preferences are up to date.',
        tone: 'success',
      });
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      const message = err?.message || (isId ? 'Gagal memperbarui profil' : 'Failed to update profile');
      setError(message);
      notify({
        title: isId ? 'Gagal menyimpan profil' : 'Could not save profile',
        description: message,
        tone: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 max-w-lg py-16 text-center space-y-4 bg-[var(--bg-canvas)] min-h-screen text-[var(--sf-foreground)]">
        <h2 className="text-xl font-bold text-[var(--sf-foreground)]">
          {isId ? 'Masuk untuk melihat Profilmu' : 'Sign in to view your Profile'}
        </h2>
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-[var(--sf-foreground)] text-xs font-bold shadow-md"
        >
          {isId ? 'Masuk' : 'Sign In'}
        </Link>
      </div>
    );
  }

  const currentUniv =
    PRESEEDED_UNIVERSITIES.find((u) => u.id === selectedUnivId) || profile?.university;

  return (
    <div className="container mx-auto px-4 max-w-3xl py-8 space-y-6 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--sf-text-subtle)] hover:text-[var(--sf-accent-soft)] transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        {isId ? 'Kembali ke Dasbor' : 'Back to Dashboard'}
      </Link>

      <div className="bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] shadow-xl overflow-hidden p-6 sm:p-8 space-y-6">
        <div className="-mx-6 -mt-6 mb-6 aspect-[16/5] overflow-hidden border-b border-sf-border sm:-mx-8 sm:-mt-8">
          <ProfileBanner url={profile?.banner_url} className="h-full w-full" />
        </div>
        {/* Profile Card Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-4">
            <ProfileAvatar
              url={profile?.avatar_url}
              name={profile?.full_name}
              size={64}
              className="rounded-2xl"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-medium text-[var(--text-primary)]">
                  {profile?.full_name || (isId ? 'Profil Mahasiswa' : 'Student Profile')}
                </h1>
                {currentUniv && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                    {currentUniv.short_name}
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--sf-text-subtle)] flex items-center gap-1.5 mt-0.5">
                <GraduationCap className="w-3.5 h-3.5 text-[var(--sf-accent-soft)]" />
                {profile?.major || (isId ? 'Jurusan Belum Diatur' : 'Major Not Set')} •{' '}
                {isId ? `Angkatan ${profile?.cohort_year}` : `Class of ${profile?.cohort_year}`}
              </p>
              {profile?.college_email && (
                <span className="text-xs text-[var(--sf-text-subtle)] block mt-0.5 font-medium">
                  {profile.college_email}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {profile?.portfolio_url && (
              <a
                href={profile.portfolio_url}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {isId ? 'Portofolio' : 'Portfolio'}
              </a>
            )}
            {profile?.github_url && (
              <a
                href={profile.github_url}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5 transition-colors"
              >
                <Code2 className="w-3.5 h-3.5" />
                GitHub
              </a>
            )}
            {profile?.cv_url && (
              <a
                href={profile.cv_url}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5 transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                CV
              </a>
            )}
            {profile?.linkedin_url && (
              <a
                href={profile.linkedin_url}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5 transition-colors"
              >
                <LinkedInIcon className="w-3.5 h-3.5 text-[var(--sf-accent-soft)]" />
                LinkedIn
              </a>
            )}
          </div>
        </div>

        <ProfileMediaEditor />

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-950/60 border border-rose-800/80 text-[var(--sf-maroon)] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-[var(--sf-maroon)]" />
            <span>{error}</span>
          </div>
        )}

        {saveSuccess && (
          <div className="p-3.5 rounded-2xl bg-emerald-950/60 border border-emerald-800/80 text-[var(--sf-emerald-soft)] text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--sf-emerald-soft)]" />
            <span>{isId ? 'Profil dan skill berhasil disimpan' : 'Profile and skills saved'}</span>
          </div>
        )}

        {/* Profile Edit Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Availability Toggle */}
          <div className="p-4 rounded-2xl bg-[var(--sf-action)]/12/40 border border-blue-900/50 flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="font-semibold text-sm text-[var(--text-primary)] flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-[var(--sf-action)]" />
                {isId ? 'Tersedia untuk Rekan Kerja & Tim Lomba' : 'Open for Workmates & Hackathon Teams'}
              </span>
              <p className="text-xs text-[var(--sf-text-subtle)]">
                {isId
                  ? 'Tampilkan profil saya di Direktori Talenta Kampus agar pemimpin proyek bisa menemukan dan mengundang saya.'
                  : 'Show my profile in the Campus Talent Directory so project leads can discover and invite me.'}
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-[var(--sf-raised)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[var(--sf-action-bg)]"></div>
            </label>
          </div>

          {/* Basic Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                {isId ? 'Nama Lengkap' : 'Full Name'}{' '}
                <span className="text-[var(--sf-maroon)]">*</span>
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sf-foreground)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                {isId ? 'Alamat Email Kampus (Opsional)' : 'Campus Email Address (Optional)'}
              </label>
              <input
                type="email"
                value={collegeEmail}
                onChange={(e) => setCollegeEmail(e.target.value)}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sf-foreground)] font-medium placeholder:text-[var(--sf-text-quiet)] focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* University Tenant & Faculty */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-[var(--sf-accent-soft)]" />
                {isId ? 'Universitas Afiliasi (Opsional)' : 'Affiliated University (Optional)'}
              </label>
              <SearchableSelect
                value={selectedUnivId}
                onChange={setSelectedUnivId}
                groups={universityGroups}
                variant="inset"
                size="md"
                className="w-full"
                placeholder={isId ? 'Pilih universitasmu...' : 'Select your university...'}
                searchPlaceholder={isId ? 'Cari universitas...' : 'Search universities...'}
                ariaLabel={isId ? 'Universitas Afiliasi' : 'Affiliated University'}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                {isId ? 'Fakultas / Sekolah (Opsional)' : 'Faculty / School (Optional)'}
              </label>
              <input
                type="text"
                placeholder={isId ? 'mis. Fakultas Ilmu Komputer' : 'e.g. Faculty of Computer Science'}
                value={faculty}
                onChange={(e) => setFaculty(e.target.value)}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sf-foreground)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
              />
            </div>
          </div>

          {/* Custom University Section */}
          {selectedUnivId === '__other__' && (
            <div className="p-4 rounded-2xl bg-[var(--bg-inset)] border border-sky-900/60 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--sf-accent-soft)]">
                <Globe className="w-4 h-4 text-[var(--sf-accent-soft)]" />
                <span>
                  {isId ? 'Verifikasi Kampus Belum Terdaftar atau Internasional' : 'Verify Unlisted or International Campus'}
                </span>
              </div>
              <p className="text-xs text-[var(--sf-text-subtle)] leading-relaxed">
                {isId
                  ? 'SkillForge memverifikasi afiliasi mahasiswa terhadap registri pendidikan tinggi global dan TLD akademik terakreditasi (.ac.id, .edu, dll.).'
                  : 'SkillForge verifies student affiliations against the global higher-education registry and accredited academic TLDs (.ac.id, .edu, etc.).'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--sf-text-muted)]">
                    {isId ? 'Nama Institusi / Universitas' : 'Institution / University Name'}
                  </label>
                  <input
                    type="text"
                    placeholder={
                      isId
                        ? 'mis. Universitas Ciputra atau Monash University'
                        : 'e.g. Universitas Ciputra or Monash University'
                    }
                    value={customUnivName}
                    onChange={(e) => setCustomUnivName(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sf-foreground)] font-medium placeholder:text-[var(--sf-text-quiet)] focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--sf-text-muted)]">
                    {isId ? 'Email Kampus atau Domain Web' : 'Campus Email or Web Domain'}
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      placeholder={
                        isId
                          ? 'mis. ciputra.ac.id atau student@monash.edu'
                          : 'e.g. ciputra.ac.id or student@monash.edu'
                      }
                      value={customUnivDomain}
                      onChange={(e) => setCustomUnivDomain(e.target.value)}
                      className="flex-1 text-xs p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sf-foreground)] font-medium placeholder:text-[var(--sf-text-quiet)] focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyCustomUniv}
                      disabled={isVerifyingUniv || (!customUnivDomain.trim() && !customUnivName.trim())}
                      className="px-3 py-2 rounded-xl bg-[var(--sf-action-bg)] hover:opacity-90 text-xs font-semibold text-[var(--sf-foreground)] shrink-0 cursor-pointer disabled:opacity-40 transition-colors flex items-center gap-1"
                    >
                      {isVerifyingUniv ? (
                        isId ? 'Memeriksa...' : 'Checking...'
                      ) : (
                        <>
                          <Search className="w-3 h-3" />
                          {isId ? 'Verifikasi' : 'Verify'}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Live Verification Result Box */}
              {univVerification && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-start gap-2.5 transition-colors ${
                    univVerification.isReal
                      ? 'bg-emerald-950/60 border border-emerald-800/80 text-[var(--sf-emerald-soft)]'
                      : 'bg-amber-950/60 border border-amber-800/80 text-[var(--sf-amber)]'
                  }`}
                >
                  {univVerification.isReal ? (
                    <ShieldCheck className="w-4 h-4 text-[var(--sf-emerald-soft)] shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-[var(--sf-amber)] shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    <div className="font-semibold text-[var(--text-primary)] flex items-center gap-2">
                      <span>{univVerification.institutionName}</span>
                      {univVerification.isReal && (
                        <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-900/80 border border-emerald-600 text-[var(--sf-emerald-soft)] font-bold">
                          {isId ? '✓ Institusi Terverifikasi' : '✓ Verified Institution'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs opacity-90">{univVerification.message}</p>
                    {univVerification.country && (
                      <p className="text-xs text-[var(--sf-text-subtle)]">
                        {isId ? 'Lokasi:' : 'Location:'} {univVerification.country}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Academic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                {isId ? 'Jurusan / Bidang Studi' : 'Major / Field of Study'}{' '}
                <span className="text-[var(--sf-maroon)]">*</span>
              </label>
              <SearchableSelect
                value={major}
                onChange={setMajor}
                options={majorOptions}
                variant="inset"
                size="md"
                className="w-full"
                placeholder={isId ? 'Pilih jurusanmu...' : 'Select your major...'}
                searchPlaceholder={isId ? 'Cari jurusan...' : 'Search majors...'}
                ariaLabel={isId ? 'Jurusan / Bidang Studi' : 'Major / Field of Study'}
              />
              {major === 'Other' && (
                <input
                  type="text"
                  placeholder={isId ? 'Sebutkan jurusanmu' : 'Specify your major'}
                  value={customMajor}
                  onChange={(e) => setCustomMajor(e.target.value)}
                  className="w-full text-sm px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 mt-2"
                />
              )}
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                {isId ? 'Angkatan' : 'Class of'}{' '}
                <span className="text-[var(--sf-maroon)]">*</span>
              </label>
              <CustomSelect
                value={String(cohortYear)}
                onChange={(val) => setCohortYear(Number(val))}
                options={cohortOptions}
                searchable={false}
                variant="inset"
                size="md"
                className="w-full"
                ariaLabel={isId ? 'Angkatan / Tahun Masuk' : 'Class / Cohort Year'}
              />
            </div>
          </div>

          {/* Contact Details (WhatsApp, Telegram, LinkedIn) */}
          <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
            <span className="text-xs font-medium text-[var(--text-secondary)] block">
              {isId
                ? 'Kontak Langsung & Media Sosial (Opsional — Nomor telepon/WhatsApp wajib saat melamar peran proyek)'
                : 'Direct Contact & Socials (Optional — Phone/WhatsApp is required when applying to a project role)'}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[var(--sf-text-subtle)]">
                  {isId ? 'Nomor Telepon / WhatsApp (Opsional)' : 'Phone / WhatsApp Number (Optional)'}
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-[var(--sf-text-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    placeholder="081234567890"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sf-foreground)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[var(--sf-text-subtle)]">
                  {isId ? 'Username Telegram (Opsional)' : 'Telegram Username (Optional)'}
                </label>
                <div className="relative">
                  <MessageCircle className="w-3.5 h-3.5 text-[var(--sf-text-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="@username"
                    value={telegramHandle}
                    onChange={(e) => setTelegramHandle(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sf-foreground)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[var(--sf-text-subtle)]">
                  {isId ? 'URL LinkedIn (Opsional)' : 'LinkedIn URL (Optional)'}
                </label>
                <div className="relative">
                  <LinkedInIcon className="w-3.5 h-3.5 text-[var(--sf-text-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    placeholder="https://linkedin.com/in/..."
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sf-foreground)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Bio & Portfolio */}
          <div className="space-y-4 pt-2 border-t border-[var(--border-subtle)]">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                {isId ? 'Bio Singkat / Pitch (Opsional)' : 'Short Bio / Pitch (Optional)'}
              </label>
              <textarea
                rows={3}
                placeholder={
                  isId
                    ? 'Perkenalkan dirimu, minat akademikmu, dan pengalaman proyek atau organisasi sebelumnya...'
                    : 'Introduce yourself, your academic interests, and past project or club experience...'
                }
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full text-sm p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sf-foreground)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 resize-none transition-colors"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                {isId
                  ? 'Tautan Portofolio, GitHub & CV (Opsional — wajib hanya jika diminta proyek)'
                  : 'Portfolio, GitHub & CV Links (Optional — required only if a project asks for them)'}
              </span>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[var(--text-muted)]">
                    {isId ? 'URL Portofolio (Opsional)' : 'Portfolio URL (Optional)'}
                  </label>
                  <div className="relative">
                    <Globe className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      placeholder="https://your-portfolio.com"
                      value={portfolioUrl}
                      onChange={(e) => setPortfolioUrl(e.target.value)}
                      className="w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[var(--text-muted)]">
                    {isId ? 'URL GitHub (Opsional)' : 'GitHub URL (Optional)'}
                  </label>
                  <div className="relative">
                    <Code2 className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      placeholder="https://github.com/username"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      className="w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[var(--text-muted)]">
                    {isId ? 'URL CV / Resume (Opsional)' : 'CV / Resume URL (Optional)'}
                  </label>
                  <div className="relative">
                    <FileText className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      placeholder="https://drive.google.com/..."
                      value={cvUrl}
                      onChange={(e) => setCvUrl(e.target.value)}
                      className="w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Skills Management */}
          <div className="space-y-4 pt-5 border-t border-[var(--border-subtle)]">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <label className="block text-sm font-semibold text-[var(--text-primary)]">
                    {isId ? 'Skill & Keahlian Saya' : 'My Skills & Proficiencies'}{' '}
                    <span className="text-[var(--sf-maroon)]">*</span>
                  </label>
                  <span className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                    {selectedSkills.length} {isId ? 'dipilih' : 'selected'}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {isId
                    ? 'Cari dengan autocomplete, tambahkan skill kustom, atau jelajahi menurut bidang di bawah.'
                    : 'Search with autocomplete, add custom skills, or browse by track below.'}
                </p>
              </div>
              {selectedSkills.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedSkills([])}
                  className="text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--sf-action)] cursor-pointer"
                >
                  {isId ? 'Hapus semua' : 'Clear all'}
                </button>
              )}
            </div>

            {/* Searchable Autocomplete + Selected Chips */}
            <SkillCombobox
              value={selectedSkills}
              onChange={setSelectedSkills}
              placeholder={
                isId
                  ? 'Cari 80+ skill atau ketik skill kustom lalu tekan Enter...'
                  : 'Search 80+ skills or type a custom skill and press Enter...'
              }
              ariaLabel={isId ? 'Skill & Keahlian Saya' : 'My Skills & Proficiencies'}
            />

            {/* Browsable Track Menu */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 sm:p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  {isId ? 'Jelajahi menurut bidang' : 'Browse by track'}
                </span>
                <span className="text-xs text-[var(--text-muted)]">
                  {isId ? 'Klik skill mana saja untuk memilih/menghapus' : 'Click any skill to toggle'}
                </span>
              </div>

              {/* Track Selector Tabs */}
              <div
                role="tablist"
                aria-label={isId ? 'Bidang skill' : 'Skill tracks'}
                className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] pb-3"
              >
                {SKILL_TRACK_NAMES.map((track) => {
                  const isActive = activeSkillTrack === track;
                  const trackSkills = SKILL_TRACKS[track] ?? [];
                  const selectedInTrack = trackSkills.filter((skill) =>
                    selectedSkills.some((s) => s.trim().toLowerCase() === skill.toLowerCase())
                  ).length;

                  return (
                    <button
                      key={track}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveSkillTrack(track)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[#FF5E3A]/45 bg-[#FF5E3A]/12 text-[var(--sf-action)] font-semibold'
                          : 'border-transparent bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span>{translateSkillTrack(track, language)}</span>
                      {selectedInTrack > 0 && (
                        <span
                          className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-xs font-semibold tabular-nums ${
                            isActive
                              ? 'bg-[#FF5E3A] text-[var(--sf-foreground)]'
                              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {selectedInTrack}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Toggleable Skill Menu for Active Track */}
              <div className="flex flex-wrap gap-2">
                {(SKILL_TRACKS[activeSkillTrack] ?? []).map((skill) => {
                  const isSelected = selectedSkills.some(
                    (s) => s.trim().toLowerCase() === skill.toLowerCase()
                  );
                  return (
                    <button
                      key={skill}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => toggleSkill(skill)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#FF5E3A]/45 bg-[#FF5E3A]/12 text-[var(--sf-action)] font-semibold'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] font-medium hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {isSelected ? (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#FF5E3A]" aria-hidden="true" />
                      ) : (
                        <Plus className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                      )}
                      <span>{skill}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="sf-btn-primary px-6 py-3 text-xs sm:text-sm disabled:opacity-50 cursor-pointer"
            >
              {isSaving
                ? isId
                  ? 'Menyimpan Perubahan...'
                  : 'Saving Changes...'
                : isId
                  ? 'Simpan Profil & Skill'
                  : 'Save Profile & Skills'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
