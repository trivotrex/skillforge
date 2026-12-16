'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BadgeCheck, Clock, ExternalLink, Loader2, Send, XCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { supabase } from '@/lib/supabaseClient';
import { useToast } from '@/components/ui/ToastProvider';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { sanitizeExternalHref } from '@/lib/safeUrl';
import type { CommitteeRequest } from '@/types/database';

const ORG_TYPE_VALUES = [
  'BEM / Student Council',
  'Himpunan / Department',
  'UKM / Campus Club',
  'Competition / Event Committee',
  'Research Lab / Academic Unit',
] as const;

export function CommitteeAdmissionCard() {
  const { user, profile } = useAuth();
  const { isId } = useLanguage();
  const { notify } = useToast();

  const orgTypeOptions = useMemo(
    () =>
      isId
        ? [
            { value: 'BEM / Student Council', label: 'BEM / Dewan Mahasiswa' },
            { value: 'Himpunan / Department', label: 'Himpunan / Departemen' },
            { value: 'UKM / Campus Club', label: 'UKM / Komunitas Kampus' },
            { value: 'Competition / Event Committee', label: 'Panitia Lomba / Acara' },
            { value: 'Research Lab / Academic Unit', label: 'Lab Riset / Unit Akademik' },
          ]
        : [
            { value: 'BEM / Student Council', label: 'BEM / Student Council' },
            { value: 'Himpunan / Department', label: 'Himpunan / Department Association' },
            { value: 'UKM / Campus Club', label: 'UKM / Campus Club' },
            { value: 'Competition / Event Committee', label: 'Competition / Event Committee' },
            { value: 'Research Lab / Academic Unit', label: 'Research Lab / Academic Unit' },
          ],
    [isId]
  );

  const [requests, setRequests] = useState<CommitteeRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOpenForm, setIsOpenForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [committeeName, setCommitteeName] = useState('');
  const [organizationType, setOrganizationType] = useState<string>(ORG_TYPE_VALUES[0]);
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
        throw new Error(isId ? 'Silakan masuk kembali.' : 'Please sign in again.');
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
      if (!res.ok) {
        throw new Error(data?.error || (isId ? 'Gagal mengirim pengajuan.' : 'Could not submit request.'));
      }

      notify({
        title: isId ? 'Pengajuan kepanitiaan dikirim' : 'Committee request submitted',
        description: isId
          ? 'Admin platform akan meninjau pengakuan kepanitiaan resmi kamu.'
          : 'Platform admin will review your official committee admission.',
        tone: 'success',
      });
      setCommitteeName('');
      setDescription('');
      setProofUrl('');
      setIsOpenForm(false);
      await loadRequests();
    } catch (err) {
      notify({
        title: isId ? 'Pengiriman gagal' : 'Submission failed',
        description: err instanceof Error ? err.message : isId ? 'Silakan coba lagi.' : 'Please try again.',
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
            {isId ? 'Verifikasi Kepanitiaan Resmi' : 'Official Committee Admission'}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            {isId
              ? 'Mewakili BEM, Himpunan, UKM, atau panitia acara kampus? Ajukan verifikasi agar postinganmu mendapat lencana Resmi.'
              : 'Represent a BEM, Himpunan, UKM, or campus event committee? Request verification so your posts carry an Official badge.'}
          </p>
        </div>

        {isVerified ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-3 py-1 text-xs font-semibold text-[var(--sf-emerald-soft)]">
            <BadgeCheck className="h-3.5 w-3.5" />
            {isId ? 'Terverifikasi' : 'Verified'} · {profile?.committee_name || (isId ? 'Kepanitiaan Resmi' : 'Official Committee')}
          </span>
        ) : !hasPending && !isOpenForm ? (
          <button
            type="button"
            onClick={() => setIsOpenForm(true)}
            className="sf-btn-secondary h-9 px-3.5 text-xs cursor-pointer"
          >
            {isId ? 'Ajukan verifikasi resmi' : 'Request official admission'}
          </button>
        ) : null}
      </div>

      {!isLoading && latest && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 text-xs space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[var(--text-primary)]">
              {latest.committee_name} · {orgTypeOptions.find((o) => o.value === latest.organization_type)?.label ?? latest.organization_type}
            </span>
            {latest.status === 'pending' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--sf-gold)]">
                <Clock className="h-3 w-3" />
                {isId ? 'Menunggu tinjauan' : 'Pending review'}
              </span>
            )}
            {latest.status === 'approved' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--sf-emerald-soft)]">
                <BadgeCheck className="h-3 w-3" />
                {isId ? 'Disetujui' : 'Approved'}
              </span>
            )}
            {latest.status === 'declined' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-rose-400">
                <XCircle className="h-3 w-3" />
                {isId ? 'Ditolak' : 'Declined'}
              </span>
            )}
          </div>
          {latest.admin_reason && (
            <p className="text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">{isId ? 'Catatan admin:' : 'Admin note:'}</strong>{' '}
              {latest.admin_reason}
            </p>
          )}
          {(() => {
            const safeProofHref = sanitizeExternalHref(latest.proof_url);
            if (!safeProofHref) return null;
            return (
              <a
                href={safeProofHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--sf-action)] hover:underline"
              >
                {isId ? 'Tautan bukti terlampir' : 'Submitted proof link'} <ExternalLink className="h-3 w-3" />
              </a>
            );
          })()}
        </div>
      )}

      {isOpenForm && !isVerified && !hasPending && (
        <form onSubmit={handleSubmit} className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">
                {isId ? 'Nama kepanitiaan / organisasi' : 'Committee name'}
              </span>
              <input
                type="text"
                required
                value={committeeName}
                onChange={(e) => setCommitteeName(e.target.value)}
                placeholder={isId ? 'mis. Compfest UI, BEM Fasilkom' : 'e.g. Compfest UI, BEM Fasilkom'}
                className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">
                {isId ? 'Jenis organisasi' : 'Organization type'}
              </span>
              <CustomSelect
                size="sm"
                searchable={false}
                value={organizationType}
                onChange={setOrganizationType}
                options={orgTypeOptions}
                ariaLabel={isId ? 'Jenis organisasi' : 'Organization type'}
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              {isId
                ? 'Halaman resmi / Instagram / URL bukti SK (opsional)'
                : 'Official page / Instagram / SK proof URL (optional)'}
            </span>
            <input
              type="url"
              value={proofUrl}
              onChange={(e) => setProofUrl(e.target.value)}
              placeholder={isId ? 'https://instagram.com/panitiakamu' : 'https://instagram.com/yourcommittee'}
              className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              {isId ? 'Deskripsi & afiliasi kampus' : 'Description & campus affiliation'}
            </span>
            <textarea
              rows={3}
              required
              minLength={15}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                isId
                  ? 'Jelaskan secara singkat kepanitiaan, kampus, serta proyek atau rekrutmen yang kamu jalankan.'
                  : 'Briefly describe your committee, campus, and what projects or open recruitments you run.'
              }
              className="w-full rounded-xl border border-[var(--border-subtle)] p-3 text-xs"
            />
          </label>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsOpenForm(false)}
              className="sf-btn-secondary h-9 px-3.5 text-xs"
            >
              {isId ? 'Batal' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="sf-btn-primary h-9 px-4 text-xs disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {isId ? 'Mengirim...' : 'Submitting...'}
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  {isId ? 'Kirim untuk persetujuan' : 'Submit for approval'}
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
