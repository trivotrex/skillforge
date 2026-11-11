'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Plus, Trash2, Users, X } from 'lucide-react';
import type { Profile, ProjectCategory, ProjectStatus, ProjectWithRoles, RoleNeeded, RoleStatus } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useToast } from '@/components/ui/ToastProvider';

const CATEGORIES: ProjectCategory[] = [
  'Student Project',
  'Club/UKM',
  'Campus Event',
  'Hackathon Team',
  'Campus Startup',
];

type EditableRole = RoleNeeded & { skillsText: string; isNew?: boolean };

interface ProjectEditorModalProps {
  isOpen: boolean;
  project: ProjectWithRoles | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ProjectEditorModal({
  isOpen,
  project,
  onClose,
  onSaved,
}: ProjectEditorModalProps) {
  const { notify } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('Student Project');
  const [status, setStatus] = useState<ProjectStatus>('Open');
  const [deadline, setDeadline] = useState('');
  const [commitment, setCommitment] = useState('');
  const [teamSize, setTeamSize] = useState(4);
  const [crossCampus, setCrossCampus] = useState(false);
  const [roles, setRoles] = useState<EditableRole[]>([]);
  const [deletedRoleIds, setDeletedRoleIds] = useState<string[]>([]);
  const [candidates, setCandidates] = useState<Profile[]>([]);
  const [transferTarget, setTransferTarget] = useState('');
  const [confirmTransfer, setConfirmTransfer] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTransferring, setIsTransferring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !project) return;
    setTitle(project.title);
    setDescription(project.description);
    setCategory(project.category);
    setStatus(project.status);
    setDeadline(project.application_deadline ? project.application_deadline.slice(0, 10) : '');
    setCommitment(project.time_commitment ?? '');
    setTeamSize(project.team_size ?? 4);
    setCrossCampus(Boolean(project.is_cross_campus));
    setRoles(
      project.roles.map((role) => ({
        ...role,
        skillsText: role.required_skills.join(', '),
      }))
    );
    setDeletedRoleIds([]);
    setTransferTarget('');
    setConfirmTransfer(false);
    setError(null);
  }, [isOpen, project]);

  useEffect(() => {
    if (!isOpen || !project) return;
    let active = true;

    dataService
      .getApplicationsForCreator(project.creator_id)
      .then(async (applications) => {
        const team = applications.filter(
          (application) =>
            application.project?.id === project.id &&
            application.applicant &&
            (application.status === 'Accepted' || application.status === 'Shortlisted')
        );
        const unique = new Map<string, Profile>();
        team.forEach((application) => {
          if (application.applicant) unique.set(application.applicant.id, application.applicant);
        });

        if (unique.size > 0) {
          if (active) setCandidates(Array.from(unique.values()));
          return;
        }

        const profiles = await dataService.getTalentProfiles({
          universityId: project.university_id,
        });
        if (active) {
          setCandidates(
            profiles.filter((profile) => profile.id !== project.creator_id).slice(0, 24)
          );
        }
      })
      .catch(() => {
        if (active) setCandidates([]);
      });

    return () => {
      active = false;
    };
  }, [isOpen, project]);

  if (!isOpen || !project) return null;

  const updateRole = (roleId: string, patch: Partial<EditableRole>) => {
    setRoles((current) =>
      current.map((role) => (role.id === roleId ? { ...role, ...patch } : role))
    );
  };

  const addRole = () => {
    setRoles((current) => [
      ...current,
      {
        id: `new-${Date.now()}`,
        project_id: project.id,
        role_title: '',
        required_skills: [],
        skillsText: '',
        status: 'Open' as RoleStatus,
        open_slots: 1,
        created_at: new Date().toISOString(),
        isNew: true,
      },
    ]);
  };

  const removeRole = (role: EditableRole) => {
    if (!role.isNew) setDeletedRoleIds((current) => [...current, role.id]);
    setRoles((current) => current.filter((item) => item.id !== role.id));
  };

  const handleSave = async () => {
    if (!title.trim() || !description.trim()) {
      setError('Project title and description are required.');
      return;
    }
    const emptyRole = roles.find((role) => !role.role_title.trim());
    if (emptyRole) {
      setError('Every role needs a title, or remove the empty row.');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      for (const roleId of deletedRoleIds) {
        await dataService.deleteRole(roleId);
      }

      for (const role of roles) {
        const payload = {
          role_title: role.role_title.trim(),
          required_skills: role.required_skills,
          status: role.status,
          open_slots: Math.max(1, Number(role.open_slots) || 1),
        };
        if (role.isNew) {
          await dataService.addRole(project.id, payload);
        } else {
          await dataService.updateRole(role.id, payload);
        }
      }

      await dataService.updateProject(project.id, {
        title: title.trim(),
        description: description.trim(),
        category,
        application_deadline: deadline ? new Date(deadline).toISOString() : null,
        time_commitment: commitment.trim(),
        team_size: Math.max(1, Number(teamSize) || 1),
        is_cross_campus: crossCampus,
      });

      if (status !== project.status) {
        await dataService.updateProjectStatus(project.id, status);
      }

      notify({ title: 'Project updated', tone: 'success' });
      onSaved();
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save this project.';
      setError(message);
      notify({ title: 'Could not update project', description: message, tone: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTransfer = async () => {
    if (!transferTarget) return;
    try {
      setIsTransferring(true);
      setError(null);
      await dataService.transferProjectOwnership(project.id, transferTarget);
      notify({ title: 'Ownership transferred', tone: 'success' });
      onSaved();
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not transfer ownership.';
      setError(message);
      notify({ title: 'Transfer failed', description: message, tone: 'error' });
    } finally {
      setIsTransferring(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[150] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-md sm:items-center"
      data-lenis-prevent
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-sf-border bg-sf-surface shadow-2xl">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-sf-border px-5 py-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-sf-foreground">Edit project</h2>
            <p className="mt-0.5 text-[11px] text-sf-muted">
              Update details, roles, slots, and ownership.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sf-border bg-sf-inset text-sf-muted transition-colors hover:text-sf-foreground"
            aria-label="Close project editor"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-sf-muted">Project details</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 sm:col-span-2">
                <span className="text-[11px] font-semibold text-sf-muted">Title</span>
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className="h-10 w-full rounded-xl border border-sf-border bg-sf-inset px-3 text-sm text-sf-foreground focus:border-sf-action focus:outline-none"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-[11px] font-semibold text-sf-muted">Description</span>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className="w-full resize-none rounded-xl border border-sf-border bg-sf-inset p-3 text-sm text-sf-foreground focus:border-sf-action focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-sf-muted">Category</span>
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value as ProjectCategory)}
                  className="h-10 w-full rounded-xl border border-sf-border bg-sf-inset px-3 text-sm text-sf-foreground focus:border-sf-action focus:outline-none"
                >
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-sf-muted">Status</span>
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value as ProjectStatus)}
                  className="h-10 w-full rounded-xl border border-sf-border bg-sf-inset px-3 text-sm text-sf-foreground focus:border-sf-action focus:outline-none"
                >
                  <option value="Open">Open</option>
                  <option value="Closed">Closed</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-sf-muted">Apply by</span>
                <input
                  type="date"
                  value={deadline}
                  onChange={(event) => setDeadline(event.target.value)}
                  className="h-10 w-full rounded-xl border border-sf-border bg-sf-inset px-3 text-sm text-sf-foreground focus:border-sf-action focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-sf-muted">Commitment</span>
                <input
                  value={commitment}
                  onChange={(event) => setCommitment(event.target.value)}
                  placeholder="e.g. 8–10 hrs/week"
                  className="h-10 w-full rounded-xl border border-sf-border bg-sf-inset px-3 text-sm text-sf-foreground placeholder:text-sf-quiet focus:border-sf-action focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-sf-muted">Team size</span>
                <input
                  type="number"
                  min={1}
                  value={teamSize}
                  onChange={(event) => setTeamSize(Number(event.target.value))}
                  className="h-10 w-full rounded-xl border border-sf-border bg-sf-inset px-3 text-sm text-sf-foreground focus:border-sf-action focus:outline-none"
                />
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-sf-border bg-sf-inset px-3 py-2 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={crossCampus}
                  onChange={(event) => setCrossCampus(event.target.checked)}
                  className="h-4 w-4 accent-[var(--sf-action)]"
                />
                <span className="text-xs font-medium text-sf-foreground">
                  Open this project to other campuses
                </span>
              </label>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sf-muted">
                Roles &amp; slots ({roles.length})
              </h3>
              <button type="button" onClick={addRole} className="sf-btn-secondary h-9 text-xs">
                <Plus className="h-3.5 w-3.5" />
                Add role
              </button>
            </div>

            {roles.length === 0 && (
              <p className="rounded-xl border border-dashed border-sf-border p-4 text-center text-xs text-sf-muted">
                No roles yet. Add the first position to keep recruiting.
              </p>
            )}

            {roles.map((role) => (
              <div key={role.id} className="rounded-2xl border border-sf-border bg-sf-inset/60 p-3">
                <div className="grid gap-2 sm:grid-cols-[1fr_100px_110px_36px]">
                  <input
                    value={role.role_title}
                    onChange={(event) => updateRole(role.id, { role_title: event.target.value })}
                    placeholder="Role title"
                    className="h-9 rounded-xl border border-sf-border bg-sf-surface px-3 text-xs text-sf-foreground placeholder:text-sf-quiet focus:border-sf-action focus:outline-none"
                  />
                  <label className="relative">
                    <span className="sr-only">Open slots</span>
                    <input
                      type="number"
                      min={1}
                      value={role.open_slots ?? 1}
                      onChange={(event) =>
                        updateRole(role.id, { open_slots: Number(event.target.value) })
                      }
                      className="h-9 w-full rounded-xl border border-sf-border bg-sf-surface px-2 text-xs text-sf-foreground focus:border-sf-action focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-bold uppercase text-sf-quiet">
                      slots
                    </span>
                  </label>
                  <select
                    value={role.status}
                    onChange={(event) =>
                      updateRole(role.id, { status: event.target.value as RoleStatus })
                    }
                    className="h-9 rounded-xl border border-sf-border bg-sf-surface px-2 text-xs text-sf-foreground focus:border-sf-action focus:outline-none"
                  >
                    <option value="Open">Open</option>
                    <option value="Filled">Filled</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeRole(role)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sf-border bg-sf-surface text-sf-muted transition-colors hover:border-rose-500/40 hover:text-rose-400"
                    aria-label={`Delete ${role.role_title || 'role'}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <input
                    value={role.skillsText}
                    onChange={(event) =>
                      updateRole(role.id, {
                        skillsText: event.target.value,
                        required_skills: event.target.value
                          .split(',')
                          .map((skill) => skill.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Required skills, comma separated"
                    className="h-9 rounded-xl border border-sf-border bg-sf-surface px-3 text-xs text-sf-foreground placeholder:text-sf-quiet focus:border-sf-action focus:outline-none sm:col-span-4"
                  />
                </div>
              </div>
            ))}
          </section>

          <section className="space-y-3 rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] p-4">
            <div className="flex items-start gap-2">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Transfer ownership
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-sf-muted">
                  The new owner gets full editing access. You will become a regular member.
                </p>
              </div>
            </div>

            {candidates.length === 0 ? (
              <p className="text-[11px] text-sf-muted">
                No teammates available yet. Shortlist or accept an applicant first.
              </p>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <select
                  value={transferTarget}
                  onChange={(event) => {
                    setTransferTarget(event.target.value);
                    setConfirmTransfer(false);
                  }}
                  className="h-9 min-w-0 flex-1 rounded-xl border border-sf-border bg-sf-surface px-3 text-xs text-sf-foreground focus:border-sf-action focus:outline-none"
                >
                  <option value="">Choose a teammate</option>
                  {candidates.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.full_name} · {candidate.major || 'Student'}
                    </option>
                  ))}
                </select>
                {confirmTransfer ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmTransfer(false)}
                      className="h-9 rounded-xl border border-sf-border bg-sf-inset px-3 text-xs font-semibold text-sf-muted"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleTransfer}
                      disabled={isTransferring}
                      className="h-9 rounded-xl bg-amber-500 px-3 text-xs font-bold text-[#1b1208] disabled:opacity-60"
                    >
                      {isTransferring ? 'Transferring...' : 'Confirm transfer'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!transferTarget}
                    onClick={() => setConfirmTransfer(true)}
                    className="h-9 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 text-xs font-bold text-amber-300 disabled:opacity-40"
                  >
                    Transfer
                  </button>
                )}
              </div>
            )}
          </section>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-sf-border bg-sf-surface px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-sf-border bg-sf-inset px-4 text-xs font-semibold text-sf-muted transition-colors hover:text-sf-foreground"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="sf-button-primary inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-[#1b1208] disabled:opacity-60"
          >
            <Check className="h-3.5 w-3.5" />
            {isSaving ? 'Saving...' : 'Save project'}
          </button>
        </div>
      </div>
    </div>
  );
}
