'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/ToastProvider';
import { POPULAR_CAMPUS_MAJORS } from '@/lib/matchmaking';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import {
  CustomSelect,
  SearchableSelect,
  type SelectOption,
  type SelectOptionGroup,
} from '@/components/ui/CustomSelect';
import { SkillCombobox } from '@/components/ui/SkillCombobox';
import {
  PRESEEDED_UNIVERSITIES,
  verifyUniversity,
  UniversityVerificationResult,
} from '@/lib/universities';
import { University } from '@/types/database';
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

const UNIVERSITY_GROUPS: SelectOptionGroup[] = [
  {
    label: 'Indonesian Public Universities (PTN)',
    options: PRESEEDED_UNIVERSITIES.filter((u) => PUBLIC_UNIV_IDS.has(u.id)).map((u) => ({
      value: u.id,
      label: `${u.name} (${u.short_name})`,
      hint: u.city,
    })),
  },
  {
    label: 'Indonesian Private Universities (PTS)',
    options: PRESEEDED_UNIVERSITIES.filter((u) => PRIVATE_UNIV_IDS.has(u.id)).map((u) => ({
      value: u.id,
      label: `${u.name} (${u.short_name})`,
      hint: u.city,
    })),
  },
  {
    label: 'International Universities',
    options: PRESEEDED_UNIVERSITIES.filter((u) => INTL_UNIV_IDS.has(u.id)).map((u) => ({
      value: u.id,
      label: `${u.name} (${u.short_name})`,
      hint: u.city,
    })),
  },
  {
    label: 'Other / Unlisted',
    options: [
      {
        value: '__other__',
        label: 'Other / Unlisted Campus (Custom Verification)...',
      },
    ],
  },
];

const MAJOR_OPTIONS: SelectOption[] = [
  ...POPULAR_CAMPUS_MAJORS.map((m) => ({ value: m, label: m })),
  { value: 'Other', label: 'Other / Custom Major...' },
];

const COHORT_OPTIONS: SelectOption[] = [2027, 2026, 2025, 2024, 2023, 2022, 2021].map((yr) => ({
  value: String(yr),
  label: `Class of ${yr}`,
}));

export default function OnboardingPage() {
  const router = useRouter();
  const { user, profile, isLoading: isAuthLoading, updateProfile } = useAuth();
  const { notify } = useToast();

  const [fullName, setFullName] = useState('');
  const [selectedUnivId, setSelectedUnivId] = useState('');
  const [customUnivName, setCustomUnivName] = useState('');
  const [customUnivDomain, setCustomUnivDomain] = useState('');
  const [isVerifyingUniv, setIsVerifyingUniv] = useState(false);
  const [univVerification, setUnivVerification] = useState<
    (UniversityVerificationResult & { university?: University }) | null
  >(null);

  const [major, setMajor] = useState('');
  const [customMajor, setCustomMajor] = useState('');
  const [cohortYear, setCohortYear] = useState<number>(2024);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [bio, setBio] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [cvUrl, setCvUrl] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.push('/login');
    }
  }, [isAuthLoading, user, router]);

  useEffect(() => {
    if (profile) {
      if (profile.full_name) setFullName(profile.full_name);
      if (profile.university_id) {
        setSelectedUnivId(profile.university_id);
      } else if (PRESEEDED_UNIVERSITIES.length > 0) {
        setSelectedUnivId(PRESEEDED_UNIVERSITIES[0].id);
      }
      if (profile.major) {
        if (POPULAR_CAMPUS_MAJORS.includes(profile.major)) {
          setMajor(profile.major);
        } else {
          setMajor('Other');
          setCustomMajor(profile.major);
        }
      } else {
        setMajor(POPULAR_CAMPUS_MAJORS[0]);
      }
      if (profile.cohort_year) setCohortYear(profile.cohort_year);
      if (profile.whatsapp_number) setWhatsappNumber(profile.whatsapp_number);
      if (profile.skill_tags && profile.skill_tags.length > 0) {
        setSelectedSkills(profile.skill_tags);
      }
      if (profile.bio) setBio(profile.bio);
      if (profile.portfolio_url) setPortfolioUrl(profile.portfolio_url);
      if (profile.github_url) setGithubUrl(profile.github_url);
      if (profile.cv_url) setCvUrl(profile.cv_url);
    }
  }, [profile]);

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
        institutionName: customUnivName || 'Unverified Campus',
        domain: customUnivDomain,
        confidence: 'unverified_commercial',
        message: e?.message || 'Could not verify campus against educational registry.',
      });
    } finally {
      setIsVerifyingUniv(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Please provide your full name.');
      return;
    }
    const finalMajor = major === 'Other' ? customMajor.trim() : major;
    if (!finalMajor) {
      setError('Please specify your university major.');
      return;
    }
    if (selectedSkills.length === 0) {
      setError('Please select at least 1 skill tag to help match you with open projects.');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      let matchedUniv = PRESEEDED_UNIVERSITIES.find((u) => u.id === selectedUnivId);
      let targetUnivId = selectedUnivId;

      if (selectedUnivId === '__other__') {
        if (!customUnivName.trim() && !customUnivDomain.trim()) {
          setError('Please provide your institution name or campus email domain.');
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
          badge_color: 'bg-indigo-600 text-white border-indigo-700',
        };
        targetUnivId = matchedUniv.id;
      }

      await updateProfile({
        full_name: fullName.trim(),
        university_id: targetUnivId || profile?.university_id,
        university: matchedUniv || profile?.university,
        major: finalMajor,
        cohort_year: Number(cohortYear),
        whatsapp_number: whatsappNumber.trim(),
        skill_tags: selectedSkills,
        bio: bio.trim(),
        portfolio_url: portfolioUrl.trim(),
        github_url: githubUrl.trim(),
        cv_url: cvUrl.trim(),
        is_available_for_workmates: true,
      });

      notify({
        title: 'Profile complete',
        description: 'You can now apply to projects and receive workmate invites.',
        tone: 'success',
      });
      router.push('/');
    } catch (err: any) {
      const message = err?.message || 'Failed to save student profile.';
      setError(message);
      notify({ title: 'Could not save profile', description: message, tone: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  if (isAuthLoading || !user) {
    return (
      <div className="container mx-auto px-4 max-w-2xl py-16 space-y-6 animate-pulse bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
        <div className="h-10 bg-[var(--bg-elevated)] rounded-2xl w-1/3 mx-auto" />
        <div className="h-64 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 max-w-2xl py-10 space-y-6 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
      <div className="bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] shadow-2xl overflow-hidden p-6 sm:p-10 space-y-6">
        {/* Onboarding Header */}
        <div className="text-center space-y-2">
          <SkillForgeLogo size={48} className="mx-auto" />
          <h1 className="text-2xl sm:text-3xl font-medium text-[var(--text-primary)] tracking-tight">
            Complete Your Student Profile
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
            Set your college affiliation, major, and skill tags so our Smart Match algorithm can pair you with projects and teammates.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Full Name */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Full Name <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Adrian Pratama"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full text-sm p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
            />
          </div>

          {/* University & WhatsApp Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-sky-400" />
                Affiliated University
              </label>
              <SearchableSelect
                value={selectedUnivId}
                onChange={setSelectedUnivId}
                groups={UNIVERSITY_GROUPS}
                variant="inset"
                size="md"
                className="w-full"
                placeholder="Select your university..."
                searchPlaceholder="Search universities..."
                ariaLabel="Affiliated University"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-sky-400" />
                WhatsApp (For Accepted Teammates)
              </label>
              <input
                type="text"
                placeholder="081234567890"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                className="w-full text-sm p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
              />
            </div>
          </div>

          {/* Custom University Section */}
          {selectedUnivId === '__other__' && (
            <div className="p-4 rounded-2xl bg-[var(--bg-inset)] border border-sky-900/60 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                <Globe className="w-4 h-4 text-sky-400" />
                <span>Verify Unlisted or International Campus</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                SkillForge verifies student affiliations against the global higher-education registry and accredited academic TLDs (.ac.id, .edu, etc.).
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-300">
                    Institution / University Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Universitas Ciputra or Monash University"
                    value={customUnivName}
                    onChange={(e) => setCustomUnivName(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-300">
                    Campus Email or Web Domain
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      placeholder="e.g. ciputra.ac.id or student@monash.edu"
                      value={customUnivDomain}
                      onChange={(e) => setCustomUnivDomain(e.target.value)}
                      className="flex-1 text-xs p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyCustomUniv}
                      disabled={isVerifyingUniv || (!customUnivDomain.trim() && !customUnivName.trim())}
                      className="px-3 py-2 rounded-xl bg-[var(--sf-action)] hover:opacity-90 text-[11px] font-semibold text-white shrink-0 cursor-pointer disabled:opacity-40 transition-colors flex items-center gap-1"
                    >
                      {isVerifyingUniv ? (
                        'Checking...'
                      ) : (
                        <>
                          <Search className="w-3 h-3" />
                          Verify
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
                      ? 'bg-emerald-950/60 border border-emerald-800/80 text-emerald-200'
                      : 'bg-amber-950/60 border border-amber-800/80 text-amber-200'
                  }`}
                >
                  {univVerification.isReal ? (
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    <div className="font-semibold text-[var(--text-primary)] flex items-center gap-2">
                      <span>{univVerification.institutionName}</span>
                      {univVerification.isReal && (
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-900/80 border border-emerald-600 text-emerald-300 font-bold">
                          ✓ Verified Institution
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] opacity-90">{univVerification.message}</p>
                    {univVerification.country && (
                      <p className="text-[10px] text-slate-400">Location: {univVerification.country}</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Major & Cohort Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-sky-400" />
                University Major <span className="text-rose-400">*</span>
              </label>
              <SearchableSelect
                value={major}
                onChange={setMajor}
                options={MAJOR_OPTIONS}
                variant="inset"
                size="md"
                className="w-full"
                placeholder="Select your major..."
                searchPlaceholder="Search majors..."
                ariaLabel="University Major"
              />

              {major === 'Other' && (
                <input
                  type="text"
                  placeholder="Enter your custom major name..."
                  value={customMajor}
                  onChange={(e) => setCustomMajor(e.target.value)}
                  className="w-full text-sm p-2.5 mt-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40"
                  required
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-sky-400" />
                Cohort Year <span className="text-rose-400">*</span>
              </label>
              <CustomSelect
                value={String(cohortYear)}
                onChange={(val) => setCohortYear(Number(val))}
                options={COHORT_OPTIONS}
                searchable={false}
                variant="inset"
                size="md"
                className="w-full"
                ariaLabel="Cohort Year"
              />
            </div>
          </div>

          {/* Skill Tags Selector */}
          <div className="space-y-2.5 pt-2">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--sf-action)]" />
                Skill Tags <span className="text-rose-400">*</span>
              </label>
              <span className="text-xs text-[var(--text-muted)]">
                Select your skills ({selectedSkills.length} selected).
              </span>
            </div>

            <SkillCombobox
              value={selectedSkills}
              onChange={setSelectedSkills}
              placeholder="Search 80+ skills or press Enter to add custom..."
              ariaLabel="Skill Tags"
            />
          </div>

          {/* Bio & Portfolio URL */}
          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-sky-400" />
                Short Bio
              </label>
              <textarea
                rows={3}
                placeholder="A couple of sentences about what you study, your past project experiences, or your interests..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full text-sm p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 resize-none transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                  <LinkIcon className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  Portfolio URL
                </label>
                <input
                  type="url"
                  placeholder="https://your-portfolio.com"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  className="w-full text-sm p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                  <LinkIcon className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  GitHub URL
                </label>
                <input
                  type="url"
                  placeholder="https://github.com/username"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  className="w-full text-sm p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  CV / Resume URL
                </label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={cvUrl}
                  onChange={(e) => setCvUrl(e.target.value)}
                  className="w-full text-sm p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-4 border-t border-[var(--border-subtle)]">
            <button
              type="submit"
              disabled={isSaving}
              className="sf-btn-primary w-full py-3.5 text-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? (
                'Saving Profile...'
              ) : (
                <>
                  Save Profile & Go to Projects Board
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
