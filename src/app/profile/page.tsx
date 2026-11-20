'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/ToastProvider';
import { POPULAR_CAMPUS_MAJORS, CATEGORIZED_CAMPUS_SKILLS } from '@/lib/matchmaking';
import {
  PRESEEDED_UNIVERSITIES,
  verifyUniversity,
  UniversityVerificationResult,
} from '@/lib/universities';
import { University } from '@/types/database';
import { ProfileMediaEditor, ProfileAvatar, ProfileBanner } from '@/components/profile/ProfileMedia';
import {
  GraduationCap,
  ChevronLeft,
  CheckCircle2,
  AlertCircle,
  X,
  ExternalLink,
  Phone,
  MessageCircle,
  Building2,
  SlidersHorizontal,
  Globe,
  ShieldCheck,
  Search,
} from 'lucide-react';

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
    </svg>
  );
}

export default function ProfilePage() {
  const { user, profile, updateProfile } = useAuth();
  const { notify } = useToast();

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
  const [customSkillInput, setCustomSkillInput] = useState('');
  const [bio, setBio] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [telegramHandle, setTelegramHandle] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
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
    if (selectedSkills.includes(skill)) {
      setSelectedSkills(selectedSkills.filter((s) => s !== skill));
    } else {
      setSelectedSkills([...selectedSkills, skill]);
    }
  };

  const handleAddCustomSkill = () => {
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
    setError(null);
    setSaveSuccess(false);
    setIsSaving(true);

    const resolvedMajor = major === 'Other' ? customMajor.trim() : major;

    try {
      let matchedUniv = PRESEEDED_UNIVERSITIES.find((u) => u.id === selectedUnivId);
      let targetUnivId = selectedUnivId;

      if (selectedUnivId === '__other__') {
        if (!customUnivName.trim() && !customUnivDomain.trim()) {
          setError('Please provide your custom university name or campus email domain.');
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
        is_available_for_workmates: isAvailable,
      });

      setSaveSuccess(true);
      notify({
        title: 'Profile saved',
        description: 'Your skills and contact preferences are up to date.',
        tone: 'success',
      });
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      const message = err?.message || 'Failed to update profile';
      setError(message);
      notify({ title: 'Could not save profile', description: message, tone: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 max-w-lg py-16 text-center space-y-4 bg-[var(--bg-canvas)] min-h-screen text-slate-100">
        <h2 className="text-xl font-bold text-white">Sign in to view your Profile</h2>
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const currentUniv =
    PRESEEDED_UNIVERSITIES.find((u) => u.id === selectedUnivId) || profile?.university;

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

  return (
    <div className="container mx-auto px-4 max-w-3xl py-8 space-y-6 bg-[var(--bg-canvas)] min-h-screen text-slate-100">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-sky-400 transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        Back to Dashboard
      </Link>

      <div className="bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] shadow-xl overflow-hidden p-6 sm:p-8 space-y-6">
        <div className="-mx-6 -mt-6 mb-6 h-28 overflow-hidden border-b border-sf-border sm:-mx-8 sm:-mt-8">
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
                  {profile?.full_name || 'Student Profile'}
                </h1>
                {currentUniv && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                    {currentUniv.short_name}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                <GraduationCap className="w-3.5 h-3.5 text-sky-400" />
                {profile?.major || 'Major Not Set'} • Class of {profile?.cohort_year}
              </p>
              {profile?.college_email && (
                <span className="text-xs text-slate-400 block mt-0.5 font-medium">
                  {profile.college_email}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {profile?.portfolio_url && (
              <a
                href={profile.portfolio_url}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:bg-[var(--bg-elevated)] text-xs font-semibold text-slate-300 flex items-center gap-1 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Portfolio
              </a>
            )}
            {profile?.linkedin_url && (
              <a
                href={profile.linkedin_url}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:bg-[var(--bg-elevated)] text-xs font-semibold text-slate-300 flex items-center gap-1 transition-colors"
              >
                <LinkedInIcon className="w-3.5 h-3.5 text-sky-400" />
                LinkedIn
              </a>
            )}
          </div>
        </div>

        <ProfileMediaEditor />

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {saveSuccess && (
          <div className="p-3.5 rounded-2xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>Profile and skills saved</span>
          </div>
        )}

        {/* Profile Edit Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Availability Toggle */}
          <div className="p-4 rounded-2xl bg-blue-950/40 border border-blue-900/50 flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="font-semibold text-sm text-[var(--text-primary)] flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-[var(--sf-action)]" />
                Open for Workmates & Hackathon Teams
              </span>
              <p className="text-xs text-slate-400">
                Show my profile in the Campus Talent Directory so project leads can discover and invite me.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[var(--sf-action)]"></div>
            </label>
          </div>

          {/* Basic Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Campus Email Address
              </label>
              <input
                type="email"
                value={collegeEmail}
                onChange={(e) => setCollegeEmail(e.target.value)}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-slate-200 font-medium placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* University Tenant & Faculty */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-sky-400" />
                Affiliated University
              </label>
              <select
                value={selectedUnivId}
                onChange={(e) => setSelectedUnivId(e.target.value)}
                className="w-full text-sm px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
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

            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Faculty / School (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Faculty of Computer Science"
                value={faculty}
                onChange={(e) => setFaculty(e.target.value)}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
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

          {/* Academic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Major / Field of Study
              </label>
              <select
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                className="w-full text-sm px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="">Select your major...</option>
                {POPULAR_CAMPUS_MAJORS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
                <option value="Other">Other / Not Listed</option>
              </select>
              {major === 'Other' && (
                <input
                  type="text"
                  placeholder="Specify your major"
                  value={customMajor}
                  onChange={(e) => setCustomMajor(e.target.value)}
                  className="w-full text-sm px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 mt-2"
                />
              )}
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Class / Cohort Year
              </label>
              <select
                value={cohortYear}
                onChange={(e) => setCohortYear(Number(e.target.value))}
                className="w-full text-sm px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {[2027, 2026, 2025, 2024, 2023, 2022, 2021].map((yr) => (
                  <option key={yr} value={yr}>
                    Class of {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Contact Details (WhatsApp, Telegram, LinkedIn) */}
          <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
            <span className="text-xs font-medium text-[var(--text-secondary)] block">
              Direct Contact & Socials (Unlocked on Shortlisted or Accepted Applications)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-400">
                  WhatsApp Number
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="081234567890"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-400">
                  Telegram Username
                </label>
                <div className="relative">
                  <MessageCircle className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="@username"
                    value={telegramHandle}
                    onChange={(e) => setTelegramHandle(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-400">
                  LinkedIn URL
                </label>
                <div className="relative">
                  <LinkedInIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    placeholder="https://linkedin.com/in/..."
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Bio & Portfolio */}
          <div className="space-y-4 pt-2 border-t border-[var(--border-subtle)]">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Short Bio / Pitch
              </label>
              <textarea
                rows={3}
                placeholder="Introduce yourself, your academic interests, and past project or club experience..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full text-sm p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 resize-none transition-colors"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Portfolio or GitHub URL
              </label>
              <input
                type="url"
                placeholder="https://github.com/your-username or behance.net/..."
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
              />
            </div>
          </div>

          {/* Skills Management */}
          <div className="space-y-3 pt-4 border-t border-[var(--border-subtle)]">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                My Skills & Proficiencies ({selectedSkills.length} selected)
              </label>
              <p className="text-xs text-slate-400 mt-0.5">
                Select your verified skills. The Smart Match algorithm will score your compatibility with projects and workmate roles.
              </p>
            </div>

            {/* Selected Skills Chips */}
            {selectedSkills.length > 0 && (
              <div className="flex flex-wrap gap-2 p-3 bg-blue-950/40 rounded-2xl border border-blue-900/50">
                {selectedSkills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-xs"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => toggleSkill(skill)}
                      className="hover:text-sky-200 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Categorized Skills Picker */}
            <div className="space-y-3 pt-2">
              {Object.entries(CATEGORIZED_CAMPUS_SKILLS).map(([category, skills]) => (
                <div key={category} className="space-y-1.5">
                  <span className="text-[11px] font-medium text-[var(--text-muted)]">
                    {category}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map((skill) => {
                      const isSelected = selectedSkills.includes(skill);
                      return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => toggleSkill(skill)}
                          className={`text-xs px-2.5 py-1 rounded-xl border transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-blue-600 text-white border-blue-500 font-bold'
                              : 'bg-[var(--bg-inset)] text-slate-300 border-[var(--border-subtle)] hover:border-slate-500 hover:bg-[var(--bg-elevated)]'
                          }`}
                        >
                          {isSelected ? '✓ ' : '+ '}
                          {skill}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Add Custom Skill Tag */}
            <div className="pt-2">
              <span className="text-xs font-semibold text-slate-400 block mb-1">
                Add Custom Skill:
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Solidity, After Effects, Sponsorship Pitching"
                  value={customSkillInput}
                  onChange={(e) => setCustomSkillInput(e.target.value)}
                  className="flex-1 text-xs px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                />
                <button
                  type="button"
                  onClick={handleAddCustomSkill}
                  className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-500 transition-colors shadow-xs cursor-pointer"
                >
                  Add Skill
                </button>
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
              {isSaving ? 'Saving Changes...' : 'Save Profile & Skills'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
