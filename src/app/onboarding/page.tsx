'use client';

import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/components/ui/ToastProvider';
import { POPULAR_CAMPUS_MAJORS } from '@/lib/matchmaking';
import { sanitizeAppRedirect } from '@/lib/authRedirect';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { HairlineCard } from '@/components/ui/hairline-primitives';
import {
  CustomSelect,
  SearchableSelect,
  type SelectOption,
  type SelectOptionGroup,
} from '@/components/ui/CustomSelect';
import { SkillCombobox } from '@/components/ui/SkillCombobox';
import {
  PRESEEDED_UNIVERSITIES,
  resolveUniversityByEmail,
  verifyUniversity,
  type UniversityVerificationResult,
} from '@/lib/universities';
import {
  extractProfileSuggestionsFromEmail,
  isPlaceholderNameFromEmail,
  type AutofillFieldKey,
} from '@/lib/emailAutofill';
import type { University } from '@/types/database';
import {
  SlidersHorizontal,
  GraduationCap,
  Calendar,
  ArrowRight,
  AlertCircle,
  FileText,
  Link as LinkIcon,
  Building2,
  Phone,
  Globe,
  ShieldCheck,
  Search,
  Check,
  MailCheck,
  X,
} from 'lucide-react';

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

const AUTOFILL_KEY_LABELS_ID: Record<AutofillFieldKey, string> = {
  fullName: 'Nama lengkap',
  university: 'Universitas',
  major: 'Jurusan',
  faculty: 'Fakultas',
  cohortYear: 'Angkatan',
  avatarUrl: 'Foto profil',
  starterSkills: 'Skill awal',
};

type AutofillDecision = 'pending' | 'accepted' | 'declined';

function OnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, profile, authMetadata, isLoading: isAuthLoading, updateProfile } = useAuth();
  const { isId } = useLanguage();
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
      { value: 'Other', label: isId ? 'Lainnya / Jurusan Kustom...' : 'Other / Custom Major...' },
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

  const nextParam = searchParams.get('next');
  const destinationPath = sanitizeAppRedirect(nextParam, '/');

  const [fullName, setFullName] = useState('');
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
  const [cohortYear, setCohortYear] = useState<string>('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [bio, setBio] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [cvUrl, setCvUrl] = useState('');
  const [acceptedAvatarUrl, setAcceptedAvatarUrl] = useState<string | null>(null);

  const [liveVerifiedUniv, setLiveVerifiedUniv] = useState<University | null>(null);
  const [autofillDecision, setAutofillDecision] = useState<AutofillDecision>('pending');
  const [selectedAutofillKeys, setSelectedAutofillKeys] = useState<Record<AutofillFieldKey, boolean>>({
    fullName: true,
    university: true,
    major: true,
    faculty: true,
    cohortYear: true,
    avatarUrl: true,
    starterSkills: false,
  });

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hydratedProfileIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.push('/login');
    }
  }, [isAuthLoading, user, router]);

  // Restore any prior autofill accept/decline choice for this user in the current session
  useEffect(() => {
    if (!user?.id || typeof window === 'undefined') return;
    try {
      const saved = window.sessionStorage.getItem(`skillforge_autofill_decision:${user.id}`);
      if (saved === 'accepted' || saved === 'declined') {
        setAutofillDecision(saved);
      }
    } catch {
      // sessionStorage optional
    }
  }, [user?.id]);

  // Resolve official institution name for unlisted academic domains via /api/verify-university
  useEffect(() => {
    const email = user?.email;
    if (!email || !email.includes('@')) return;
    const domain = email.split('@')[1]?.toLowerCase().trim();
    if (!domain) return;

    const preseeded = PRESEEDED_UNIVERSITIES.find((u) =>
      u.domains.some((d) => domain === d || domain.endsWith(`.${d}`))
    );
    if (preseeded) {
      setLiveVerifiedUniv(preseeded);
      return;
    }

    let active = true;
    void verifyUniversity(email)
      .then((res) => {
        if (active && res.isReal && res.university) {
          setLiveVerifiedUniv(res.university);
        }
      })
      .catch(() => {
        // Fallback handled synchronously inside extractProfileSuggestionsFromEmail.
      });
    return () => {
      active = false;
    };
  }, [user?.email]);

  const autofillResult = useMemo(
    () => extractProfileSuggestionsFromEmail(user?.email, authMetadata, liveVerifiedUniv),
    [user?.email, authMetadata, liveVerifiedUniv]
  );

  // Sync default selection state when newly discovered suggestions arrive
  useEffect(() => {
    if (autofillResult.suggestions.length === 0) return;
    setSelectedAutofillKeys((prev) => {
      const next = { ...prev };
      for (const item of autofillResult.suggestions) {
        if (!(item.key in prev)) {
          next[item.key] = item.defaultSelected;
        }
      }
      return next;
    });
  }, [autofillResult.suggestions]);

  // Hydrate existing user-authored profile values without forcing unconfirmed email guesses
  useEffect(() => {
    if (!profile || hydratedProfileIdRef.current === profile.id) return;
    hydratedProfileIdRef.current = profile.id;

    const email = user?.email || profile.college_email;
    const isFreshOAuthOrIncomplete = !profile.major && (!profile.skill_tags || profile.skill_tags.length === 0);
    const hasCustomSavedName =
      Boolean(profile.full_name) &&
      !isPlaceholderNameFromEmail(profile.full_name, email) &&
      !(isFreshOAuthOrIncomplete && authMetadata?.provider === 'google' && profile.full_name === authMetadata?.fullName);

    if (hasCustomSavedName) {
      setFullName(profile.full_name);
    }

    if (profile.university_id && !isFreshOAuthOrIncomplete) {
      setSelectedUnivId(profile.university_id);
    }

    if (profile.faculty) setFaculty(profile.faculty);

    if (profile.major) {
      if (POPULAR_CAMPUS_MAJORS.includes(profile.major)) {
        setMajor(profile.major);
      } else {
        setMajor('Other');
        setCustomMajor(profile.major);
      }
    }

    if (profile.cohort_year && !isFreshOAuthOrIncomplete) {
      setCohortYear(String(profile.cohort_year));
    }
    if (profile.whatsapp_number) setWhatsappNumber(profile.whatsapp_number);
    if (profile.skill_tags && profile.skill_tags.length > 0) {
      setSelectedSkills(profile.skill_tags);
    }
    if (profile.bio) setBio(profile.bio);
    if (profile.portfolio_url) setPortfolioUrl(profile.portfolio_url);
    if (profile.github_url) setGithubUrl(profile.github_url);
    if (profile.cv_url) setCvUrl(profile.cv_url);
  }, [profile, user?.email, authMetadata?.provider, authMetadata?.fullName]);

  const persistAutofillDecision = (decision: AutofillDecision) => {
    setAutofillDecision(decision);
    if (user?.id && typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(`skillforge_autofill_decision:${user.id}`, decision);
      } catch {
        // sessionStorage optional
      }
    }
  };

  const toggleSuggestionKey = (key: AutofillFieldKey) => {
    setSelectedAutofillKeys((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleApplyAutofill = () => {
    const emailDomain = user?.email?.split('@')[1]?.toLowerCase().trim() || '';

    if (selectedAutofillKeys.fullName && autofillResult.fullName) {
      setFullName(autofillResult.fullName);
    }

    if (selectedAutofillKeys.university && autofillResult.university) {
      const matchedInCatalog = PRESEEDED_UNIVERSITIES.some(
        (u) => u.id === autofillResult.university?.id
      );
      if (matchedInCatalog) {
        setSelectedUnivId(autofillResult.university.id);
      } else {
        setSelectedUnivId('__other__');
        setCustomUnivName(autofillResult.university.name);
        setCustomUnivDomain(emailDomain || autofillResult.university.domains?.[0] || '');
        setUnivVerification({
          isReal: true,
          institutionName: autofillResult.university.name,
          domain: emailDomain || autofillResult.university.domains?.[0] || '',
          country: autofillResult.university.city,
          confidence: 'verified_academic_tld',
          message: isId
            ? `Cocok dari email akademik terverifikasimu (@${emailDomain}).`
            : `Matched from your verified academic email (@${emailDomain}).`,
          university: autofillResult.university,
        });
      }
    }

    if (selectedAutofillKeys.cohortYear && autofillResult.cohortYear) {
      setCohortYear(String(autofillResult.cohortYear));
    }

    if (selectedAutofillKeys.major && autofillResult.major) {
      setMajor(autofillResult.major);
      if (autofillResult.faculty) {
        setFaculty(autofillResult.faculty);
      }
    }

    if (selectedAutofillKeys.avatarUrl && autofillResult.avatarUrl) {
      setAcceptedAvatarUrl(autofillResult.avatarUrl);
    }

    if (selectedAutofillKeys.starterSkills && autofillResult.starterSkills.length > 0) {
      setSelectedSkills((prev) =>
        Array.from(new Set([...prev, ...autofillResult.starterSkills]))
      );
    }

    persistAutofillDecision('accepted');
    notify({
      title: isId ? 'Detail email diterapkan' : 'Email details applied',
      description: isId
        ? 'Tinjau atau sesuaikan kolom di bawah sebelum menyimpan profilmu.'
        : 'Review or adjust any field below before saving your profile.',
      tone: 'success',
    });
  };

  const handleDeclineAutofill = () => {
    // Clear any unconfirmed auto-derived values so declining leaves manual entry clean
    if (autofillResult.fullName && fullName === autofillResult.fullName) {
      setFullName('');
    }
    setAcceptedAvatarUrl(null);
    persistAutofillDecision('declined');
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
    } catch (e: unknown) {
      setUnivVerification({
        isReal: false,
        institutionName: customUnivName || (isId ? 'Kampus Belum Terverifikasi' : 'Unverified Campus'),
        domain: customUnivDomain,
        confidence: 'unverified_commercial',
        message:
          e instanceof Error
            ? e.message
            : isId
              ? 'Tidak dapat memverifikasi kampus di registri pendidikan.'
              : 'Could not verify campus against educational registry.',
      });
    } finally {
      setIsVerifyingUniv(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError(isId ? 'Masukkan nama lengkapmu.' : 'Please provide your full name.');
      return;
    }
    const parsedCohort = Number(cohortYear);
    if (!cohortYear || !Number.isFinite(parsedCohort) || parsedCohort < 2000) {
      setError(isId ? 'Pilih tahun angkatanmu.' : 'Please select your class year.');
      return;
    }
    const finalMajor = major === 'Other' ? customMajor.trim() : major;
    if (!finalMajor) {
      setError(isId ? 'Tentukan jurusan kuliahmu.' : 'Please specify your university major.');
      return;
    }
    if (selectedSkills.length === 0) {
      setError(
        isId
          ? 'Pilih minimal 1 tag skill agar kami bisa mencocokkanmu dengan proyek terbuka.'
          : 'Please select at least 1 skill tag to help match you with open projects.'
      );
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      let matchedUniv = selectedUnivId
        ? PRESEEDED_UNIVERSITIES.find((u) => u.id === selectedUnivId)
        : undefined;
      let targetUnivId = selectedUnivId;

      if (selectedUnivId === '__other__') {
        if (!customUnivName.trim() && !customUnivDomain.trim()) {
          setError(
            isId
              ? 'Masukkan nama institusi atau domain email kampusmu.'
              : 'Please provide your institution name or campus email domain.'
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
          name: customUnivName.trim() || 'Independent / Community Campus',
          short_name: (customUnivName.trim().split(' ')[0] || 'UNIV').slice(0, 10),
          domains: customUnivDomain ? [customUnivDomain.trim()] : ['other.edu'],
          city: verifiedResult?.country || 'Global / Other',
          badge_color: 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]',
        };
        targetUnivId = matchedUniv.id;
      }

      const fallbackUniv =
        matchedUniv ||
        profile?.university ||
        (user?.email ? resolveUniversityByEmail(user.email) ?? undefined : undefined);

      await updateProfile({
        full_name: fullName.trim(),
        university_id: targetUnivId || fallbackUniv?.id || profile?.university_id,
        university: fallbackUniv,
        faculty: faculty.trim() || profile?.faculty,
        major: finalMajor,
        cohort_year: parsedCohort,
        whatsapp_number: whatsappNumber.trim(),
        skill_tags: selectedSkills,
        bio: bio.trim(),
        portfolio_url: portfolioUrl.trim(),
        github_url: githubUrl.trim(),
        cv_url: cvUrl.trim(),
        avatar_url: acceptedAvatarUrl || profile?.avatar_url || '',
        is_available_for_workmates: true,
      });

      notify({
        title: isId ? 'Profil lengkap' : 'Profile complete',
        description: isId
          ? 'Kamu kini dapat melamar proyek dan menerima undangan rekan tim.'
          : 'You can now apply to projects and receive workmate invites.',
        tone: 'success',
      });
      router.push(destinationPath);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : isId
            ? 'Gagal menyimpan profil mahasiswa.'
            : 'Failed to save student profile.';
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

  if (isAuthLoading || !user) {
    return (
      <div className="container mx-auto min-h-screen max-w-2xl space-y-6 bg-[var(--bg-canvas)] px-4 py-16 text-[var(--text-primary)]">
        <div className="mx-auto h-10 w-1/3 rounded-2xl bg-[var(--bg-elevated)]" />
        <div className="h-64 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </div>
    );
  }

  const anySuggestionChecked = autofillResult.suggestions.some(
    (s) => selectedAutofillKeys[s.key]
  );

  return (
    <div className="container mx-auto min-h-screen max-w-2xl space-y-6 bg-[var(--bg-canvas)] px-4 py-10 text-[var(--text-primary)]">
      <div className="sf-surface space-y-6 overflow-hidden rounded-3xl p-6 sm:p-10">
        {/* Onboarding Header */}
        <div className="space-y-2 text-center">
          <SkillForgeLogo size={48} className="mx-auto" />
          <h1 className="text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-3xl">
            {isId ? 'Lengkapi Profil Mahasiswamu' : 'Complete Your Student Profile'}
          </h1>
          <p className="mx-auto max-w-md text-xs text-[var(--text-secondary)] sm:text-sm">
            {isId
              ? 'Isi nama, angkatan, jurusan, dan skillmu terlebih dahulu. Detail lainnya bersifat opsional dan dapat dilengkapi kapan saja.'
              : 'Fill in your name, class of, major, and skills to get started. Everything else is optional and can be added anytime.'}
          </p>
        </div>

        {/* Goal Gradient Progress Bar — pre-checked milestones give immediate momentum */}
        {(() => {
          const milestones = [
            { id: 'account', label: isId ? 'Akun dibuat' : 'Account created', done: true },
            {
              id: 'name',
              label: isId ? 'Nama' : 'Name',
              done: Boolean(fullName.trim()),
            },
            {
              id: 'cohort',
              label: isId ? 'Angkatan' : 'Class of',
              done: Boolean(cohortYear),
            },
            {
              id: 'academic',
              label: isId ? 'Jurusan' : 'Major',
              done: Boolean(major && (major !== 'Other' || customMajor.trim())),
            },
            {
              id: 'skills',
              label: isId ? 'Skill' : 'Skills',
              done: selectedSkills.length > 0,
            },
          ];
          const doneCount = milestones.filter((m) => m.done).length;
          const pct = Math.round((doneCount / milestones.length) * 100);
          return (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[var(--text-primary)]">
                  {isId ? 'Progres profil' : 'Profile setup'}
                </span>
                <span className="font-mono font-semibold tabular-nums text-[var(--sf-action)]">
                  {pct}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full bg-[var(--sf-action-bg)] transition-[width] duration-300 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                {milestones.map((item) => (
                  <span
                    key={item.id}
                    className={
                      item.done
                        ? 'font-medium text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)]'
                    }
                  >
                    {item.done ? '✓ ' : '○ '}
                    {item.label}
                  </span>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Email & Google Autofill Recommendation Card */}
        {autofillResult.suggestions.length > 0 && autofillDecision === 'pending' && (
          <HairlineCard
            className="border-[color-mix(in_srgb,var(--sf-action)_32%,var(--border-subtle))]"
            innerClassName="p-4 sm:p-5 space-y-4 bg-[color-mix(in_srgb,var(--sf-action)_4%,var(--bg-surface))]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[color-mix(in_srgb,var(--sf-action)_28%,transparent)] bg-[var(--sf-action-subtle)] text-[var(--sf-action)]">
                  <MailCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="space-y-0.5">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    {isId ? 'Saran isi otomatis dari emailmu' : 'Recommended autofill from your email'}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {isId ? 'Kami menemukan detail profil dari ' : 'We found profile details from '}
                    <span className="font-mono text-xs text-[var(--text-primary)]">
                      {autofillResult.email}
                    </span>
                    {isId
                      ? '. Pilih yang ingin diterapkan atau tolak untuk mengisi manual.'
                      : '. Choose what to apply or decline to fill everything manually.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDeclineAutofill}
                aria-label={isId ? 'Tolak isi otomatis email' : 'Decline email autofill'}
                className="cursor-pointer rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              {autofillResult.suggestions.map((item) => {
                const checked = Boolean(selectedAutofillKeys[item.key]);
                return (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-[var(--bg-inset)]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSuggestionKey(item.key)}
                        className="h-4 w-4 shrink-0 rounded border-[var(--sf-field-border)]"
                      />
                      {item.key === 'avatarUrl' && typeof item.value === 'string' && (
                        <Image
                          src={item.value}
                          alt={isId ? 'Pratinjau foto akun Google' : 'Google account photo preview'}
                          width={32}
                          height={32}
                          unoptimized
                          className="h-8 w-8 shrink-0 rounded-lg border border-[var(--border-subtle)] object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            {isId ? AUTOFILL_KEY_LABELS_ID[item.key] || item.label : item.label}
                          </span>
                          <span className="truncate text-xs text-[var(--text-secondary)]">
                            {item.displayValue}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-muted)]">{item.source}</p>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleDeclineAutofill}
                className="sf-btn-secondary cursor-pointer px-4 py-2 text-xs font-medium"
              >
                {isId ? 'Tolak & isi manual' : 'Decline & enter manually'}
              </button>
              <button
                type="button"
                onClick={handleApplyAutofill}
                disabled={!anySuggestionChecked}
                className="sf-btn-primary cursor-pointer px-4 py-2 text-xs font-semibold"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {isId ? 'Terapkan pilihan' : 'Apply selected'}
              </button>
            </div>
          </HairlineCard>
        )}

        {autofillResult.suggestions.length > 0 && autofillDecision === 'declined' && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
            <span>
              {isId
                ? 'Isi otomatis email ditolak — mengisi profil secara manual'
                : 'Email autofill declined — entering profile manually'}
            </span>
            <button
              type="button"
              onClick={() => persistAutofillDecision('pending')}
              className="cursor-pointer font-semibold text-[var(--sf-action)] hover:underline"
            >
              {isId ? 'Tampilkan saran' : 'Show suggestions'}
            </button>
          </div>
        )}

        {autofillResult.suggestions.length > 0 && autofillDecision === 'accepted' && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[color-mix(in_srgb,var(--sf-emerald)_30%,transparent)] bg-[color-mix(in_srgb,var(--sf-emerald)_8%,var(--bg-surface))] px-3.5 py-2.5 text-xs text-[var(--text-primary)]">
            <span className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-[var(--sf-emerald)]" aria-hidden="true" />
              {isId
                ? 'Saran email diterapkan — tinjau atau ubah kolom di bawah'
                : 'Email suggestions applied — review or edit any field below'}
            </span>
            <button
              type="button"
              onClick={() => persistAutofillDecision('pending')}
              className="cursor-pointer font-semibold text-[var(--sf-action)] hover:underline"
            >
              {isId ? 'Sesuaikan' : 'Adjust'}
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--sf-maroon)_35%,transparent)] bg-[color-mix(in_srgb,var(--sf-maroon)_10%,var(--bg-surface))] p-3.5 text-xs text-[var(--text-primary)]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-[var(--sf-maroon)]" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Required Core Profile Fields */}
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {isId ? 'Profil Utama' : 'Core Profile'}
              </h2>
              <span className="rounded-full bg-[var(--sf-action-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--sf-action)]">
                {isId ? 'Wajib' : 'Required'}
              </span>
            </div>

            {/* Full Name & Class of Row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  {isId ? 'Nama Lengkap' : 'Full Name'} <span className="text-[var(--sf-maroon)]">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder={isId ? 'mis. Adrian Pratama' : 'e.g. Adrian Pratama'}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] p-3 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                />
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  <Calendar className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
                  {isId ? 'Angkatan' : 'Class of'}{' '}
                  <span className="text-[var(--sf-maroon)]">*</span>
                </label>
                <CustomSelect
                  value={cohortYear}
                  onChange={(val) => setCohortYear(val)}
                  options={cohortOptions}
                  searchable={false}
                  variant="inset"
                  size="md"
                  className="w-full"
                  placeholder={isId ? 'Pilih tahun angkatan...' : 'Select your class year...'}
                  ariaLabel={isId ? 'Angkatan' : 'Class of'}
                />
              </div>
            </div>

            {/* Major */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                <GraduationCap className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
                {isId ? 'Jurusan Kuliah' : 'Major'}{' '}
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
                ariaLabel={isId ? 'Jurusan Kuliah' : 'Major'}
              />

              {major === 'Other' && (
                <input
                  type="text"
                  placeholder={isId ? 'Masukkan nama jurusanmu...' : 'Enter your custom major name...'}
                  value={customMajor}
                  onChange={(e) => setCustomMajor(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] p-2.5 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                  required
                />
              )}
            </div>

            {/* Skill Tags Selector */}
            <div className="space-y-2.5">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
                  {isId ? 'Skill' : 'Skills'} <span className="text-[var(--sf-maroon)]">*</span>
                </label>
                <span className="text-xs text-[var(--text-muted)]">
                  {isId
                    ? `Pilih minimal 1 skill (${selectedSkills.length} dipilih)`
                    : `Select at least 1 skill (${selectedSkills.length} selected)`}
                </span>
              </div>

              <SkillCombobox
                value={selectedSkills}
                onChange={setSelectedSkills}
                placeholder={
                  isId
                    ? 'Cari 80+ skill atau tekan Enter untuk tambah kustom...'
                    : 'Search 80+ skills or press Enter to add custom...'
                }
                ariaLabel={isId ? 'Skill' : 'Skills'}
              />
            </div>
          </div>

          {/* Optional Profile Details */}
          <div className="space-y-5 border-t border-[var(--border-subtle)] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {isId ? 'Detail Tambahan' : 'Additional Details'}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  {isId
                    ? 'Opsional sekarang. Nomor telepon (dan CV/portofolio jika diminta proyek) akan diminta saat melamar peran.'
                    : 'Optional for now. Phone number (and CV/links if a project requires them) will be asked when applying to a role.'}
                </p>
              </div>
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-muted)]">
                {isId ? 'Opsional' : 'Optional'}
              </span>
            </div>

            {/* University & WhatsApp Row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  <Building2 className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                  {isId ? 'Universitas Afiliasi' : 'Affiliated University'}{' '}
                  <span className="text-xs font-normal text-[var(--text-muted)]">
                    ({isId ? 'Opsional' : 'Optional'})
                  </span>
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

              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  <Phone className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                  {isId ? 'Nomor Telepon / WhatsApp' : 'Phone / WhatsApp Number'}{' '}
                  <span className="text-xs font-normal text-[var(--text-muted)]">
                    ({isId ? 'Opsional' : 'Optional'})
                  </span>
                </label>
                <input
                  type="tel"
                  placeholder="081234567890"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] p-3 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                />
              </div>
            </div>

            {/* Custom University Section */}
            {selectedUnivId === '__other__' && (
              <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <Globe className="h-4 w-4 text-[var(--sf-action)]" aria-hidden="true" />
                  <span>
                    {isId
                      ? 'Verifikasi Kampus Belum Terdaftar atau Internasional'
                      : 'Verify Unlisted or International Campus'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {isId
                    ? 'SkillForge memverifikasi afiliasi mahasiswa terhadap registri pendidikan tinggi global dan TLD akademik terakreditasi (.ac.id, .edu, dll.).'
                    : 'SkillForge verifies student affiliations against the global higher-education registry and accredited academic TLDs (.ac.id, .edu, etc.).'}
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">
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
                      className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-surface)] p-2.5 text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">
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
                        className="flex-1 rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-surface)] p-2.5 text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyCustomUniv}
                        disabled={isVerifyingUniv || (!customUnivDomain.trim() && !customUnivName.trim())}
                        className="sf-btn-primary shrink-0 cursor-pointer px-3 py-2 text-xs font-semibold disabled:opacity-40"
                      >
                        {isVerifyingUniv ? (
                          isId ? 'Memeriksa...' : 'Checking...'
                        ) : (
                          <>
                            <Search className="h-3 w-3" aria-hidden="true" />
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
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs transition-colors ${
                      univVerification.isReal
                        ? 'border-[color-mix(in_srgb,var(--sf-emerald)_35%,transparent)] bg-[color-mix(in_srgb,var(--sf-emerald)_10%,var(--bg-surface))] text-[var(--text-primary)]'
                        : 'border-[color-mix(in_srgb,var(--sf-gold)_35%,transparent)] bg-[color-mix(in_srgb,var(--sf-gold)_10%,var(--bg-surface))] text-[var(--text-primary)]'
                    }`}
                  >
                    {univVerification.isReal ? (
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sf-emerald)]" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sf-gold)]" aria-hidden="true" />
                    )}
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2 font-semibold text-[var(--text-primary)]">
                        <span>{univVerification.institutionName}</span>
                        {univVerification.isReal && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[color-mix(in_srgb,var(--sf-emerald)_35%,transparent)] bg-[color-mix(in_srgb,var(--sf-emerald)_14%,var(--bg-surface))] px-2 py-0.5 text-xs font-semibold text-[var(--sf-emerald-soft)]">
                            <Check className="h-3 w-3" aria-hidden="true" />
                            {isId ? 'Institusi Terverifikasi' : 'Verified Institution'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">{univVerification.message}</p>
                      {univVerification.country && (
                        <p className="text-xs text-[var(--text-muted)]">
                          {isId ? 'Lokasi:' : 'Location:'} {univVerification.country}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Bio & Links */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  <FileText className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                  {isId ? 'Bio Singkat' : 'Short Bio'}{' '}
                  <span className="text-xs font-normal text-[var(--text-muted)]">
                    ({isId ? 'Opsional' : 'Optional'})
                  </span>
                </label>
                <textarea
                  rows={3}
                  placeholder={
                    isId
                      ? 'Beberapa kalimat tentang studi, pengalaman proyek sebelumnya, atau minatmu...'
                      : 'A couple of sentences about what you study, your past project experiences, or your interests...'
                  }
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full resize-none rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] p-3 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                    <LinkIcon className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                    {isId ? 'Portofolio' : 'Portfolio'}{' '}
                    <span className="text-xs font-normal text-[var(--text-muted)]">
                      ({isId ? 'Opsional' : 'Optional'})
                    </span>
                  </label>
                  <input
                    type="url"
                    placeholder="https://your-portfolio.com"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] p-3 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                    <LinkIcon className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                    GitHub{' '}
                    <span className="text-xs font-normal text-[var(--text-muted)]">
                      ({isId ? 'Opsional' : 'Optional'})
                    </span>
                  </label>
                  <input
                    type="url"
                    placeholder="https://github.com/username"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] p-3 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                    <FileText className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                    {isId ? 'CV / Resume' : 'CV / Resume'}{' '}
                    <span className="text-xs font-normal text-[var(--text-muted)]">
                      ({isId ? 'Opsional' : 'Optional'})
                    </span>
                  </label>
                  <input
                    type="url"
                    placeholder="https://drive.google.com/..."
                    value={cvUrl}
                    onChange={(e) => setCvUrl(e.target.value)}
                    className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] p-3 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Submit Action */}
          <div className="border-t border-[var(--border-subtle)] pt-4">
            <button
              type="submit"
              disabled={isSaving}
              className="sf-btn-primary flex w-full cursor-pointer items-center justify-center gap-2 py-3.5 text-sm disabled:opacity-50"
            >
              {isSaving ? (
                isId ? 'Menyimpan Profil...' : 'Saving Profile...'
              ) : (
                <>
                  {isId ? 'Simpan Profil & Buka Papan Proyek' : 'Save Profile & Go to Projects Board'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto min-h-screen max-w-2xl space-y-6 bg-[var(--bg-canvas)] px-4 py-16 text-[var(--text-primary)]">
          <div className="mx-auto h-10 w-1/3 rounded-2xl bg-[var(--bg-elevated)]" />
          <div className="h-64 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        </div>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
