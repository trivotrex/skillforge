'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Clock, ExternalLink, Loader2, Send, XCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { useToast } from '@/components/ui/ToastProvider';
import { CustomSelect } from '@/components/ui/CustomSelect';
import type { CommitteeRequest } from '@/types/database';

const ORG_TYPE_OPTIONS = [
  { value: 'BEM / Student Council', label: 'BEM / Student Council' },
  { value: 'Himpunan / Department', label: 'Himpunan / Department Association' },
  { value: 'UKM / Campus Club', label: 'UKM / Campus Club' },
  { value: 'Competition / Event Committee', label: 'Competition / Event Committee' },
  { value: 'Research Lab / Academic Unit', label: 'Research Lab / Academic Unit' },
];

export function CommitteeAdmissionCard() {
  const { user, profile } = useAuth();
  const { notify } = useToast();

  const [requests, setRequests] = useState<CommitteeRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOpenForm, setIsOpenForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [committeeName, setCommitteeName] = useState('');
  const [organizationType, setOrganizationType] = useState(ORG_TYPE_OPTIONS[0].value);
  const [description, setDescription] = useState('');
  const [proofUrl, setProofUrl] = useState('');

  const loadRequests = useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch('/api/committee-requests', {
        headers: { Authorization: `Bearer ${session.access_token}` },
        cache: 'no-store',
      });
      const data = await res.json().catch(() => null);
      if (res.ok && Array.isArray(data?.requests)) {
        setRequests(data.requests as CommitteeRequest[]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  if (!user) return null;

  const latest = requests[0] ?? null;
  const isVerified = Boolean(profile?.is_verified_committee);
  const hasPending = latest?.status === 'pending';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('Please sign in again.');
      }

      const res = await fetch('/api/committee-requests', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          committeeName,
          organizationType,
          universityId: profile?.university_id ?? null,
          description,
          proofUrl,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || 'Could not submit request.');

      notify({
        title: 'Committee request submitted',
        description: 'Platform admin will review your official committee admission.',
        tone: 'success',
      });
      setCommitteeName('');
      setDescription('');
      setProofUrl('');
      setIsOpenForm(false);
      await loadRequests();
    } catch (err) {
      notify({
        title: 'Submission failed',
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
            <BadgeCheck className="h-4 w-4 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
            Official Committee Admission
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            Represent a BEM, Himpunan, UKM, or campus event committee? Request verification so your
            posts carry an Official badge.
          </p>
        </div>

        {isVerified ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-3 py-1 text-xs font-semibold text-[var(--sf-emerald-soft)]">
            <BadgeCheck className="h-3.5 w-3.5" />
            Verified · {profile?.committee_name || 'Official Committee'}
          </span>
        ) : !hasPending && !isOpenForm ? (
          <button
            type="button"
            onClick={() => setIsOpenForm(true)}
            className="sf-btn-secondary h-9 px-3.5 text-xs cursor-pointer"
          >
            Request official admission
          </button>
        ) : null}
      </div>

      {!isLoading && latest && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 text-xs space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[var(--text-primary)]">
              {latest.committee_name} · {latest.organization_type}
            </span>
            {latest.status === 'pending' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--sf-gold)]">
                <Clock className="h-3 w-3" />
                Pending review
              </span>
            )}
            {latest.status === 'approved' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--sf-emerald-soft)]">
                <BadgeCheck className="h-3 w-3" />
                Approved
              </span>
            )}
            {latest.status === 'declined' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-rose-400">
                <XCircle className="h-3 w-3" />
                Declined
              </span>
            )}
          </div>
          {latest.admin_reason && (
            <p className="text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">Admin note:</strong>{' '}
              {latest.admin_reason}
            </p>
          )}
          {latest.proof_url && (
            <a
              href={latest.proof_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--sf-action)] hover:underline"
            >
              Submitted proof link <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      {isOpenForm && !isVerified && !hasPending && (
        <form onSubmit={handleSubmit} className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">Committee name</span>
              <input
                type="text"
                required
                value={committeeName}
                onChange={(e) => setCommitteeName(e.target.value)}
                placeholder="e.g. Compfest UI, BEM Fasilkom"
                className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">Organization type</span>
              <CustomSelect
                size="sm"
                searchable={false}
                value={organizationType}
                onChange={setOrganizationType}
                options={ORG_TYPE_OPTIONS}
                ariaLabel="Organization type"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              Official page / Instagram / SK proof URL (optional)
            </span>
            <input
              type="url"
              value={proofUrl}
              onChange={(e) => setProofUrl(e.target.value)}
              placeholder="https://instagram.com/yourcommittee"
              className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              Description &amp; campus affiliation
            </span>
            <textarea
              rows={3}
              required
              minLength={15}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe your committee, campus, and what projects or open recruitments you run."
              className="w-full rounded-xl border border-[var(--border-subtle)] p-3 text-xs"
            />
          </label>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsOpenForm(false)}
              className="sf-btn-secondary h-9 px-3.5 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="sf-btn-primary h-9 px-4 text-xs disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  Submit for approval
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
