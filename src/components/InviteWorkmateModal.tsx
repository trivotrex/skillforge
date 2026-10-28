'use client';

import React, { useState, useEffect } from 'react';
import { Profile, ProjectWithRoles, RoleNeeded } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import {
  X,
  Send,
  Sparkles,
  Building2,
  CheckCircle2,
  AlertCircle,
  Briefcase,
} from 'lucide-react';

interface InviteWorkmateModalProps {
  candidate: Profile | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function InviteWorkmateModal({
  candidate,
  isOpen,
  onClose,
  onSuccess,
}: InviteWorkmateModalProps) {
  const { user } = useAuth();
  const [myProjects, setMyProjects] = useState<ProjectWithRoles[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && user) {
      dataService.getProjects().then((projs) => {
        const owned = projs.filter((p) => p.creator_id === user.id && p.status === 'Open');
        setMyProjects(owned);
        if (owned.length > 0) {
          setSelectedProjectId(owned[0].id);
          const firstOpenRole = owned[0].roles.find((r) => r.status === 'Open');
          if (firstOpenRole) setSelectedRoleId(firstOpenRole.id);
        }
      });
      setMessage(
        `Hi ${candidate?.full_name?.split(' ')[0] || 'there'}! I came across your profile on SkillForge and love your skills. Would you be interested in teaming up with us?`
      );
      setSuccess(false);
      setError(null);
    }
  }, [isOpen, user, candidate]);

  if (!isOpen || !candidate) return null;

  const currentProject = myProjects.find((p) => p.id === selectedProjectId);
  const availableRoles = currentProject?.roles.filter((r) => r.status === 'Open') || [];

  const handleProjectChange = (projId: string) => {
    setSelectedProjectId(projId);
    const proj = myProjects.find((p) => p.id === projId);
    const firstRole = proj?.roles.find((r) => r.status === 'Open');
    setSelectedRoleId(firstRole ? firstRole.id : '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!selectedProjectId || !selectedRoleId) {
      setError('Please select an active project and role for this invitation.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await dataService.sendInvitation({
        projectId: selectedProjectId,
        roleId: selectedRoleId,
        candidateId: candidate.id,
        inviterId: user.id,
        customMessage: message.trim(),
      });
      setSuccess(true);
      setTimeout(() => {
        onClose();
        if (onSuccess) onSuccess();
      }, 1800);
    } catch (err: any) {
      setError(err?.message || 'Failed to send invitation');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-scaleUp">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-gradient-to-r from-indigo-50/50 to-white">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-100 font-bold">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Invite to Team / Workmate</h3>
              <p className="text-xs text-slate-600">
                Candidate: <span className="font-bold text-slate-800">{candidate.full_name}</span>
                {candidate.university && ` (${candidate.university.short_name})`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        {success ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="font-extrabold text-slate-900 text-lg">Invitation Sent!</h4>
            <p className="text-xs text-slate-600">
              {candidate.full_name} will see your invite and message in their Dashboard.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {myProjects.length === 0 ? (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2">
                <p className="font-bold">You don&apos;t have any open recruitment postings yet.</p>
                <p className="text-[11px] text-amber-800">
                  You need to create a project first before sending workmate invitations to specific roles.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Select Your Project
                  </label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => handleProjectChange(e.target.value)}
                    className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
                  >
                    {myProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Select Open Role to Offer
                  </label>
                  {availableRoles.length === 0 ? (
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                      This project has no open unfilled roles.
                    </div>
                  ) : (
                    <select
                      value={selectedRoleId}
                      onChange={(e) => setSelectedRoleId(e.target.value)}
                      className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
                    >
                      {availableRoles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.role_title} — Needs: {r.required_skills.join(', ')}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Personalized Pitch / Invite Note
                  </label>
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell the candidate why their specific skills fit your project..."
                    className="w-full text-xs sm:text-sm p-3 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs resize-none transition-all"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || availableRoles.length === 0}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-200 transition-all disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {isSubmitting ? 'Sending...' : 'Send Collaboration Invite'}
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
