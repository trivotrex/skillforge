'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { POPULAR_CAMPUS_SKILLS, POPULAR_CAMPUS_MAJORS, CATEGORIZED_CAMPUS_SKILLS } from '@/lib/matchmaking';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import {
  Sparkles,
  GraduationCap,
  Calendar,
  X,
  ArrowRight,
  AlertCircle,
  FileText,
  Link as LinkIcon,
  Building2,
  Phone,
} from 'lucide-react';

export default function OnboardingPage() {
  const router = useRouter();
  const { profile, updateProfile } = useAuth();

  const [fullName, setFullName] = useState('');
  const [selectedUnivId, setSelectedUnivId] = useState('');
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
    if (profile) {
      if (profile.full_name) setFullName(profile.full_name);
      if (profile.university_id) setSelectedUnivId(profile.university_id);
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
      const matchedUniv = PRESEEDED_UNIVERSITIES.find((u) => u.id === selectedUnivId);

      await updateProfile({
        full_name: fullName.trim(),
        university_id: selectedUnivId || profile?.university_id,
        university: matchedUniv || profile?.university,
        major: finalMajor,
        cohort_year: Number(cohortYear),
        whatsapp_number: whatsappNumber.trim(),
        skill_tags: selectedSkills,
        bio: bio.trim(),
        portfolio_url: portfolioUrl.trim(),
        is_available_for_workmates: true,
      });

      router.push('/');
    } catch (err: any) {
      setError(err?.message || 'Failed to save student profile.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="container mx-auto px-4 max-w-2xl py-10 space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden p-6 sm:p-10 space-y-6">
        {/* Onboarding Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto shadow-inner">
            <Sparkles className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Complete Your Student Profile
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
            Set your college affiliation, major, and skill tags so our Smart Match algorithm can pair you with projects and teammates.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Full Name */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Adrian Pratama"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full text-sm p-3 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs transition-all"
            />
          </div>

          {/* University & WhatsApp Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                Affiliated University
              </label>
              <select
                value={selectedUnivId}
                onChange={(e) => setSelectedUnivId(e.target.value)}
                className="w-full text-sm p-3 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
              >
                {PRESEEDED_UNIVERSITIES.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.short_name})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-indigo-600" />
                WhatsApp (For Accepted Teammates)
              </label>
              <input
                type="text"
                placeholder="081234567890"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                className="w-full text-sm p-3 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs transition-all"
              />
            </div>
          </div>

          {/* Major & Cohort Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                University Major <span className="text-rose-500">*</span>
              </label>
              <select
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                className="w-full text-sm p-3 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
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
                  className="w-full text-sm p-2.5 mt-2 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
                  required
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                Cohort Year <span className="text-rose-500">*</span>
              </label>
              <select
                value={cohortYear}
                onChange={(e) => setCohortYear(Number(e.target.value))}
                className="w-full text-sm p-3 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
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
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  Skill Tags <span className="text-rose-500">*</span>
                </label>
                <span className="text-xs text-slate-600">
                  Select your skills ({selectedSkills.length} selected).
                </span>
              </div>
            </div>

            {/* Selected Skills Badges */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 min-h-[45px] flex flex-wrap gap-1.5">
              {selectedSkills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold shadow-sm"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className="hover:text-indigo-200"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {selectedSkills.length === 0 && (
                <span className="text-xs text-slate-600 italic py-1">
                  Click skills below to select them.
                </span>
              )}
            </div>

            {/* Curated Skill Chips Cloud */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-600">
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
                      className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-all ${
                        isSelected
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-700 font-bold'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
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
                className="flex-1 text-xs p-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs transition-all"
              />
              <button
                type="button"
                onClick={handleAddCustomSkill}
                className="px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-900 text-white hover:bg-slate-800 shadow-2xs"
              >
                Add Skill
              </button>
            </div>
          </div>

          {/* Bio & Portfolio URL */}
          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-indigo-600" />
                Short Bio
              </label>
              <textarea
                rows={3}
                placeholder="A couple of sentences about what you study, your past project experiences, or your interests..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full text-sm p-3 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs resize-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <LinkIcon className="w-3.5 h-3.5 text-indigo-600" />
                Portfolio URL / GitHub / LinkedIn
              </label>
              <input
                type="url"
                placeholder="https://github.com/your-username or https://behance.net/..."
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                className="w-full text-sm p-3 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs transition-all"
              />
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-4 border-t border-slate-200">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-lg shadow-indigo-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 hover:scale-[1.01]"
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
