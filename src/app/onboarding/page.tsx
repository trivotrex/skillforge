'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/ToastProvider';
import { POPULAR_CAMPUS_SKILLS, POPULAR_CAMPUS_MAJORS } from '@/lib/matchmaking';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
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
  X,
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
  const [customSkillInput, setCustomSkillInput] = useState('');
  const [bio, setBio] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');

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
    }
  }, [profile]);

  const toggleSkill = (skill: string) => {
    if (selectedSkills.includes(skill)) {
      setSelectedSkills(selectedSkills.filter((s) => s !== skill));
    } else {
      setSelectedSkills([...selectedSkills, skill]);
    }
  };

  const handleAddCustomSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customSkillInput.trim();
    if (trimmed && !selectedSkills.includes(trimmed)) {
      setSelectedSkills([...selectedSkills, trimmed]);
      setCustomSkillInput('');
    }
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

  // Grouped catalogs
  const publicUnivs = PRESEEDED_UNIVERSITIES.filter((u) =>
    ['univ-ui', 'univ-itb', 'univ-ugm', 'univ-unair', 'univ-its', 'univ-ub', 'univ-unpad', 'univ-undip', 'univ-uns', 'univ-ipb', 'univ-unhas', 'univ-usu', 'univ-unud', 'univ-uny', 'univ-unj'].includes(u.id)
  );

  const privateUnivs = PRESEEDED_UNIVERSITIES.filter((u) =>
    ['univ-ciputra', 'univ-binus', 'univ-telkom', 'univ-uph', 'univ-trisakti', 'univ-untar', 'univ-atmajaya', 'univ-unpar', 'univ-petra', 'univ-umn', 'univ-president', 'univ-ubaya', 'univ-uii'].includes(u.id)
  );

  const intlUnivs = PRESEEDED_UNIVERSITIES.filter((u) =>
    ['univ-nus', 'univ-ntu', 'univ-um', 'univ-unimelb', 'univ-sydney', 'univ-monash', 'univ-harvard', 'univ-mit', 'univ-stanford', 'univ-oxford', 'univ-cambridge', 'univ-tokyo', 'univ-tsinghua'].includes(u.id)
  );

  if (isAuthLoading || !user) {
    return (
      <div className="container mx-auto px-4 max-w-2xl py-16 space-y-6 animate-pulse bg-[var(--bg-canvas)] min-h-screen text-slate-100">
        <div className="h-10 bg-[var(--bg-elevated)] rounded-2xl w-1/3 mx-auto" />
        <div className="h-64 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 max-w-2xl py-10 space-y-6 bg-[var(--bg-canvas)] min-h-screen text-slate-100">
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
              <select
                value={selectedUnivId}
                onChange={(e) => setSelectedUnivId(e.target.value)}
                className="w-full text-sm p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <optgroup label="Indonesian Public Universities (PTN)">
                  {publicUnivs.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.short_name})
                    </option>
                  ))}
                </optgroup>

                <optgroup label="Indonesian Private Universities (PTS)">
                  {privateUnivs.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.short_name})
                    </option>
                  ))}
                </optgroup>

                <optgroup label="International Universities">
                  {intlUnivs.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.short_name}) - {u.city}
                    </option>
                  ))}
                </optgroup>

                <optgroup label="Other / Unlisted">
                  <option value="__other__">Other / Unlisted Campus (Custom Verification)...</option>
                </optgroup>
              </select>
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
              <select
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                className="w-full text-sm p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {POPULAR_CAMPUS_MAJORS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
                <option value="Other">Other / Custom Major...</option>
              </select>

              {major === 'Other' && (
                <input
                  type="text"
                  placeholder="Enter your custom major name..."
                  value={customMajor}
                  onChange={(e) => setCustomMajor(e.target.value)}
                  className="w-full text-sm p-2.5 mt-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-sky-400" />
                Cohort Year <span className="text-rose-400">*</span>
              </label>
              <select
                value={cohortYear}
                onChange={(e) => setCohortYear(Number(e.target.value))}
                className="w-full text-sm p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {[2027, 2026, 2025, 2024, 2023, 2022, 2021].map((yr) => (
                  <option key={yr} value={yr}>
                    Class of {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Skill Tags Selector */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--sf-action)]" />
                  Skill Tags <span className="text-rose-400">*</span>
                </label>
                <span className="text-xs text-slate-400">
                  Select your skills ({selectedSkills.length} selected).
                </span>
              </div>
            </div>

            {/* Selected Skills Badges */}
            <div className="p-3 rounded-2xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] min-h-[45px] flex flex-wrap gap-1.5">
              {selectedSkills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-blue-600 text-white text-xs font-semibold shadow-xs"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className="hover:text-sky-200 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {selectedSkills.length === 0 && (
                <span className="text-xs text-slate-500 italic py-1">
                  Click skills below to select them.
                </span>
              )}
            </div>

            {/* Curated Skill Chips Cloud */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-400">
                Tap to add from catalog:
              </span>
              <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-1">
                {POPULAR_CAMPUS_SKILLS.map((skill) => {
                  const isSelected = selectedSkills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleSkill(skill)}
                      className={`text-xs px-2.5 py-1 rounded-xl border font-medium transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-blue-600 border-blue-500 text-white font-bold'
                          : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-slate-300 hover:border-slate-500 hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      {isSelected ? '✓ ' : '+ '}
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Tag Input */}
            <div className="flex gap-2 pt-1">
              <input
                type="text"
                placeholder="Type other custom skill (e.g. Flutter, Blender, SEO)..."
                value={customSkillInput}
                onChange={(e) => setCustomSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomSkill(e);
                  }
                }}
                className="flex-1 text-xs p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
              />
              <button
                type="button"
                onClick={handleAddCustomSkill}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 text-white hover:bg-blue-500 shadow-md cursor-pointer"
              >
                Add Skill
              </button>
            </div>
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

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <LinkIcon className="w-3.5 h-3.5 text-sky-400" />
                Portfolio URL / GitHub / LinkedIn
              </label>
              <input
                type="url"
                placeholder="https://github.com/your-username or https://behance.net/..."
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                className="w-full text-sm p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
              />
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
