'use client';

import React, { useState, useEffect } from 'react';
import { Profile, ProjectWithRoles } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { translateCategory } from '@/lib/i18n';
import { useToast } from '@/components/ui/ToastProvider';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { ModalPortal } from '@/components/ui/ModalPortal';
import {
  X,
  Send,
  Users,
  CheckCircle2,
  AlertCircle,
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
  const { language, isId } = useLanguage();
  const { notify } = useToast();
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
      const firstName = candidate?.full_name?.split(' ')[0];
      setMessage(
        isId
          ? `Halo ${firstName || 'teman'}, aku melihat profilmu di SkillForge dan merasa keahlianmu cocok dengan proyek yang sedang kami bangun. Tertarik bergabung?`
          : `Hi ${firstName || 'there'}, I came across your profile on SkillForge and think your skills fit what we're building. Interested in teaming up?`
      );
      setSuccess(false);
      setError(null);
    }
  }, [isId, isOpen, user, candidate]);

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
      setError(
        isId
          ? 'Pilih proyek dan peran aktif untuk undangan ini.'
          : 'Please select an active project and role for this invitation.'
      );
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
      notify({
        title: isId ? 'Undangan terkirim' : 'Invitation sent',
        description: isId
          ? `${candidate.full_name} akan melihatnya di dasbor mereka.`
          : `${candidate.full_name} will see it in their dashboard.`,
        tone: 'success',
      });
      setTimeout(() => {
        onClose();
        if (onSuccess) onSuccess();
      }, 1800);
    } catch (err: any) {
      const message = err?.message || (isId ? 'Gagal mengirim undangan' : 'Failed to send invitation');
      setError(message);
      notify({
        title: isId ? 'Gagal mengirim undangan' : 'Could not send invitation',
        description: message,
        tone: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalPortal>
    <div className="fixed inset-0 z-[130] flex items-start justify-center overflow-y-auto overscroll-contain p-4 bg-[var(--bg-canvas)]/80 backdrop-blur-md animate-fadeIn sm:p-6" data-lenis-prevent>
      <div className="my-auto bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] shadow-2xl w-full max-w-lg overflow-hidden animate-scaleUp">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)]/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--sf-action-bg)]/15 text-[var(--sf-action)] border border-[var(--sf-action)]/30 flex items-center justify-center font-semibold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-medium text-[var(--text-primary)] text-base">
                {isId ? 'Undang ke tim' : 'Invite to team'}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                {isId ? 'Kandidat:' : 'Candidate:'}{' '}
                <span className="font-semibold text-[var(--text-primary)]">{candidate.full_name}</span>
                {candidate.university && ` (${candidate.university.short_name})`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={isId ? 'Tutup dialog undangan' : 'Close invite modal'}
            className="p-1.5 rounded-lg text-[var(--sf-text-subtle)] hover:text-[var(--sf-foreground)] hover:bg-[var(--bg-elevated)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        {success ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[var(--sf-emerald-soft)] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="font-medium text-[var(--text-primary)] text-lg">
              {isId ? 'Undangan terkirim' : 'Invitation sent'}
            </h4>
            <p className="text-xs text-[var(--sf-text-subtle)]">
              {isId
                ? `${candidate.full_name} akan melihat undangan dan pesanmu di Dasbor mereka.`
                : `${candidate.full_name} will see your invite and message in their Dashboard.`}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[var(--sf-maroon)] text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {myProjects.length === 0 ? (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-[var(--sf-amber)] text-xs space-y-2">
                <p className="font-bold">
                  {isId ? 'Kamu belum memiliki lowongan rekrutmen yang terbuka.' : 'You don’t have any open recruitment postings yet.'}
                </p>
                <p className="text-xs text-[var(--sf-amber)]/80">
                  {isId
                    ? 'Buat proyek terlebih dahulu sebelum mengirim undangan kolaborasi untuk peran tertentu.'
                    : 'You need to create a project first before sending workmate invitations to specific roles.'}
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    {isId ? 'Pilih Proyek Kamu' : 'Select Your Project'}
                  </label>
                  <CustomSelect
                    value={selectedProjectId}
                    onChange={handleProjectChange}
                    options={myProjects.map((p) => ({
                      value: p.id,
                      label: `${p.title} (${translateCategory(p.category, language)})`,
                    }))}
                    variant="inset"
                    size="md"
                    className="w-full"
                    placeholder={isId ? 'Pilih proyek...' : 'Select a project...'}
                    ariaLabel={isId ? 'Pilih Proyek Kamu' : 'Select Your Project'}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    {isId ? 'Pilih Peran Terbuka untuk Ditawarkan' : 'Select Open Role to Offer'}
                  </label>
                  {availableRoles.length === 0 ? (
                    <div className="p-2.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-xs text-[var(--sf-text-subtle)]">
                      {isId ? 'Proyek ini tidak memiliki peran terbuka yang tersisa.' : 'This project has no open unfilled roles.'}
                    </div>
                  ) : (
                    <CustomSelect
                      value={selectedRoleId}
                      onChange={setSelectedRoleId}
                      options={availableRoles.map((r) => ({
                        value: r.id,
                        label: `${r.role_title} — ${isId ? 'Butuh' : 'Needs'}: ${r.required_skills.join(', ')}`,
                      }))}
                      variant="inset"
                      size="md"
                      className="w-full"
                      placeholder={isId ? 'Pilih peran terbuka...' : 'Select an open role...'}
                      ariaLabel={isId ? 'Pilih Peran Terbuka untuk Ditawarkan' : 'Select Open Role to Offer'}
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    {isId ? 'Catatan Undangan Pribadi' : 'Personalized Pitch / Invite Note'}
                  </label>
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      isId
                        ? 'Beri tahu kandidat mengapa skill mereka cocok untuk proyekmu...'
                        : 'Tell the candidate why their specific skills fit your project...'
                    }
                    className="w-full text-xs sm:text-sm p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/30 focus:border-[var(--sf-action)] resize-none transition-colors"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold transition-colors"
                  >
                    {isId ? 'Batal' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || availableRoles.length === 0}
                    className="sf-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {isSubmitting
                      ? isId
                        ? 'Mengirim...'
                        : 'Sending...'
                      : isId
                        ? 'Kirim Undangan Kolaborasi'
                        : 'Send Collaboration Invite'}
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </div>
    </div>
    </ModalPortal>
  );
}
