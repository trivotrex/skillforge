'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { dataService } from '@/lib/supabaseClient';
import { ProjectCategory } from '@/types/database';
import { POPULAR_CAMPUS_SKILLS, CATEGORIZED_CAMPUS_SKILLS } from '@/lib/matchmaking';
import {
  PlusCircle,
  Trash2,
  ChevronLeft,
  Sparkles,
  AlertCircle,
  Briefcase,
  CheckCircle2,
  X,
  Globe2,
  Building2,
} from 'lucide-react';

interface RoleFormState {
  role_title: string;
  required_skills: string[];
  skillInput: string;
}

export default function CreateProjectPage() {
  const router = useRouter();
  const { user, profile } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('Hackathon Team');
  const [isCrossCampus, setIsCrossCampus] = useState(false);

  const [roles, setRoles] = useState<RoleFormState[]>([
    {
      role_title: '',
      required_skills: ['Next.js', 'TypeScript'],
      skillInput: '',
    },
  ]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Role management functions
  const addRole = () => {
    setRoles([
      ...roles,
      {
        role_title: '',
        required_skills: [],
        skillInput: '',
      },
    ]);
  };

  const removeRole = (index: number) => {
    if (roles.length <= 1) return;
    setRoles(roles.filter((_, i) => i !== index));
  };

  const updateRoleTitle = (index: number, newTitle: string) => {
    const updated = [...roles];
    updated[index].role_title = newTitle;
    setRoles(updated);
  };

  const addSkillToRole = (roleIndex: number, skillName: string) => {
    const trimmed = skillName.trim();
    if (!trimmed) return;
    const updated = [...roles];
    if (!updated[roleIndex].required_skills.includes(trimmed)) {
      updated[roleIndex].required_skills.push(trimmed);
    }
    updated[roleIndex].skillInput = '';
    setRoles(updated);
  };

  const removeSkillFromRole = (roleIndex: number, skillToRemove: string) => {
    const updated = [...roles];
    updated[roleIndex].required_skills = updated[roleIndex].required_skills.filter(
      (s) => s !== skillToRemove
    );
    setRoles(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('You must be logged in to create a project.');
      return;
    }

    if (!title.trim() || !description.trim()) {
      setError('Please provide both a project title and description.');
      return;
    }

    // Validate roles
    for (let i = 0; i < roles.length; i++) {
      if (!roles[i].role_title.trim()) {
        setError(`Please specify a role title for Role #${i + 1}`);
        return;
      }
      if (roles[i].required_skills.length === 0) {
        setError(`Please specify at least one required skill for Role #${i + 1}`);
        return;
      }
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const createdProject = await dataService.createProject(
        {
          creator_id: user.id,
          university_id: profile?.university_id,
          title: title.trim(),
          description: description.trim(),
          category,
          status: 'Open',
          is_cross_campus: isCrossCampus,
        },
        roles.map((r) => ({
          role_title: r.role_title.trim(),
          required_skills: r.required_skills,
        }))
      );

      router.push(`/projects/${createdProject.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create project post.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const categories: ProjectCategory[] = [
    'Hackathon Team',
    'Student Project',
    'Club/UKM',
    'Campus Event',
    'Campus Startup',
  ];

  return (
    <div className="container mx-auto px-4 max-w-3xl py-8 space-y-6">
      {/* Back button */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-indigo-600 transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        Back to Projects Board
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-2 border border-indigo-200">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Open Recruitment Publisher</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Post a Project / Committee Recruitment
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Specify your project details, campus scoping, and define multiple sub-positions with required skill tags for smart matchmaking.
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Project Title */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Project / Recruitment Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Campus Autonomous Drone System or National FinTech Hackathon"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-sm p-3 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs transition-all"
            />
          </div>

          {/* Category Selection */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Category <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    if (cat === 'Hackathon Team') {
                      setIsCrossCampus(true);
                    }
                  }}
                  className={`p-3 rounded-xl text-xs font-bold border transition-all text-left flex items-center justify-between ${
                    category === cat
                      ? 'border-indigo-600 bg-indigo-50/70 text-indigo-700 ring-1 ring-indigo-600'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{cat}</span>
                  {category === cat && <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />}
                </button>
              ))}
            </div>
          </div>

          {/* Cross-Campus Toggle */}
          <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <span className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
                <Globe2 className="w-4 h-4 text-indigo-600" />
                Inter-University / Cross-Campus Scope
              </span>
              <p className="text-xs text-slate-600">
                Allow students from other universities to discover and apply (recommended for national hackathons & competitions).
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={isCrossCampus}
                onChange={(e) => setIsCrossCampus(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Project Description & Goals <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              required
              placeholder="Describe your project, objectives, expected timeline, and meeting cadence..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-sm p-3 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs resize-none transition-all"
            />
          </div>

          {/* Roles Needed Section */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-indigo-600" />
                  Positions / Roles Needed ({roles.length})
                </h3>
                <p className="text-xs text-slate-600">
                  Add each specific position you need to recruit for with required skills.
                </p>
              </div>
              <button
                type="button"
                onClick={addRole}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-xs font-bold text-slate-700 transition-colors"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Add Another Role
              </button>
            </div>

            {/* Dynamic Roles List */}
            <div className="space-y-4">
              {roles.map((role, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-700 bg-indigo-100 px-2.5 py-0.5 rounded-full">
                      Position #{idx + 1}
                    </span>
                    {roles.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRole(idx)}
                        className="text-slate-600 hover:text-rose-600 p-1 rounded-lg transition-colors"
                        title="Remove role"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Role / Position Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Lead Frontend Developer, UI/UX Product Designer, Head of Sponsorship"
                      value={role.role_title}
                      onChange={(e) => updateRoleTitle(idx, e.target.value)}
                      className="w-full text-sm p-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs transition-all"
                    />
                  </div>

                  {/* Required Skills for this role */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700">
                      Required Skills for this Position <span className="text-rose-500">*</span>
                    </label>

                    {/* Skill tags list */}
                    <div className="flex flex-wrap gap-1.5 min-h-[32px] p-2 bg-white rounded-xl border border-slate-200">
                      {role.required_skills.length === 0 ? (
                        <span className="text-xs text-slate-400 italic">
                          No skills selected yet. Click quick suggestions below or type a custom skill.
                        </span>
                      ) : (
                        role.required_skills.map((skill) => (
                          <span
                            key={skill}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold shadow-xs"
                          >
                            {skill}
                            <button
                              type="button"
                              onClick={() => removeSkillFromRole(idx, skill)}
                              className="hover:text-indigo-200"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))
                      )}
                    </div>

                    {/* Quick suggestion pills */}
                    <div className="flex flex-wrap gap-1 pt-1">
                      {POPULAR_CAMPUS_SKILLS.slice(0, 15).map((s) => {
                        const isAdded = role.required_skills.includes(s);
                        return (
                          <button
                            key={s}
                            type="button"
                            disabled={isAdded}
                            onClick={() => addSkillToRole(idx, s)}
                            className={`text-[11px] px-2 py-0.5 rounded-lg border transition-all ${
                              isAdded
                                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-50'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-400 hover:text-indigo-600'
                            }`}
                          >
                            + {s}
                          </button>
                        );
                      })}
                    </div>

                    {/* Custom Skill Input */}
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        placeholder="Add custom skill requirement..."
                        value={role.skillInput}
                        onChange={(e) => {
                          const updated = [...roles];
                          updated[idx].skillInput = e.target.value;
                          setRoles(updated);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addSkillToRole(idx, role.skillInput);
                          }
                        }}
                        className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => addSkillToRole(idx, role.skillInput)}
                        className="px-3 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors shadow-2xs"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <Link
              href="/"
              className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-lg shadow-indigo-200 transition-all disabled:opacity-50 hover:scale-[1.02]"
            >
              <PlusCircle className="w-4 h-4" />
              {isSubmitting ? 'Publishing Post...' : 'Publish Recruitment Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
