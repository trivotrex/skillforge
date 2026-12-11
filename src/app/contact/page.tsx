'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ScrollReveal } from '@/components/ScrollReveal';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { supabase } from '@/lib/supabaseClient';
import {
  Mail,
  Send,
  Building2,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

const CATEGORIES = [
  { value: 'Domain Verification', label: 'Domain Verification', labelId: 'Verifikasi Domain' },
  { value: 'Project Inquiry', label: 'Project Inquiry', labelId: 'Pertanyaan Proyek' },
  { value: 'Payment & Billing', label: 'Payment & Billing', labelId: 'Pembayaran & Tagihan' },
  { value: 'Bug Report', label: 'Bug Report', labelId: 'Laporan Bug' },
  { value: 'Partnership', label: 'Partnership', labelId: 'Kemitraan' },
  { value: 'General', label: 'General', labelId: 'Umum' },
];

const HELP_LINKS = [
  { label: 'Campus email verification', labelId: 'Verifikasi email kampus', href: '/help' },
  { label: 'How skill match works', labelId: 'Cara kerja kecocokan skill', href: '/help' },
  { label: 'Deleting your account', labelId: 'Menghapus akunmu', href: '/help' },
];

export default function ContactPage() {
  const { user, profile } = useAuth();
  const { isId } = useLanguage();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [university, setUniversity] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0].value);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [ticketCode, setTicketCode] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.full_name && !name) setName(profile.full_name);
    if ((user?.email || profile?.college_email) && !email) {
      setEmail(user?.email || profile?.college_email || '');
    }
    if (profile?.university?.name && !university) {
      setUniversity(profile.university.name);
    }
  }, [profile, user, name, email, university]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }

      const res = await fetch('/api/support', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name,
          email,
          university,
          category,
          subject,
          message,
          website,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        error?: string;
        ticketCode?: string;
      } | null;

      if (!res.ok) {
        throw new Error(
          payload?.error ||
            (isId ? 'Gagal mengirim pesan dukunganmu.' : 'Could not dispatch your support message.')
        );
      }

      setTicketCode(payload?.ticketCode || null);
      setIsSuccess(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : isId
            ? 'Gagal mengirim pesan. Silakan coba lagi.'
            : 'Failed to send message. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 min-h-screen bg-[var(--bg-canvas)] pb-16 text-[var(--text-primary)]">
      <PageHeroHeader
        badge={isId ? 'Hubungi Kami' : 'Get in Touch'}
        badgeIcon={Mail}
        title={isId ? 'Dukungan kampus & pertanyaan' : 'Campus support & inquiries'}
        subtitle={
          isId
            ? 'Punya pertanyaan soal whitelist email akademik, lamaran, atau kemitraan kampus? Kirim pesan atau hubungi kami langsung.'
            : 'Questions about academic email whitelisting, applications, or campus partnerships? Send a message or reach us directly.'
        }
        accentVariant={2}
        actions={
          <a href="mailto:na.bonafena@gmail.com" className="sf-btn-secondary text-xs">
            <Mail className="h-4 w-4 text-[var(--sf-action)]" aria-hidden="true" />
            na.bonafena@gmail.com
          </a>
        }
        accent={
          <div className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] px-6 py-3.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {isId ? 'Meja dukungan kampus' : 'Campus support desk'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--sf-emerald)]/35 bg-[var(--sf-emerald)]/10 px-2 py-0.5 font-mono text-xs text-[var(--sf-emerald-soft)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--sf-emerald-soft)]" aria-hidden="true" />
                {isId ? 'Aktif · WIB' : 'Active · WIB'}
              </span>
            </div>

            <div className="px-6 py-5">
              <p className="text-xs text-[var(--text-muted)]">
                {isId ? 'Target waktu respons' : 'Typical response SLA'}
              </p>
              <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-3">
                <p className="font-[family-name:var(--font-display)] text-3xl font-medium tracking-[-0.02em] tabular-nums text-[var(--text-primary)]">
                  {isId ? '< 24 jam' : '< 24 hours'}
                </p>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  {isId ? 'Sen–Jum · 09.00–18.00' : 'Mon–Fri · 09:00–18:00'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 divide-x divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs">
              <div className="px-6 py-3.5">
                <p className="text-[var(--text-muted)]">{isId ? 'Verifikasi kampus' : 'Campus whitelist'}</p>
                <p className="mt-1 font-mono font-medium text-[var(--text-primary)]">
                  {isId ? 'Hari yang sama' : 'Same-day review'}
                </p>
              </div>
              <div className="px-6 py-3.5">
                <p className="text-[var(--text-muted)]">{isId ? 'Tagihan QRIS' : 'QRIS billing'}</p>
                <p className="mt-1 font-mono font-medium text-[var(--text-primary)]">Order ID</p>
              </div>
            </div>
          </div>
        }
      />

      <div className="container mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-12">
          {/* Left: structured support ledger */}
          <div className="space-y-6">
            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div className="p-6">
                <div className="flex items-center gap-2 text-xs font-mono text-[var(--sf-action)]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{isId ? 'Transaksi & Pembayaran' : 'Billing & Payments'}</span>
                </div>
                <h2 className="mt-2 font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                  {isId ? 'Layanan Pengaduan Transaksi' : 'Transaction & Payment Support'}
                </h2>
                <ul className="mt-4 space-y-2.5 text-sm leading-6 text-[var(--text-secondary)]">
                  <li>
                    {isId ? 'Email resmi:' : 'Official email:'}{' '}
                    <a
                      href="mailto:na.bonafena@gmail.com"
                      className="font-medium text-[var(--sf-action)] underline underline-offset-4"
                    >
                      na.bonafena@gmail.com
                    </a>
                  </li>
                  <li>
                    {isId ? (
                      <>
                        Sertakan <strong className="font-medium text-[var(--text-primary)]">Order ID</strong>{' '}
                        <span className="font-mono text-xs text-[var(--text-muted)]">(SF-PLUS-... / SF-PRO-...)</span> agar penanganan lebih cepat.
                      </>
                    ) : (
                      <>
                        Include your <strong className="font-medium text-[var(--text-primary)]">Order ID</strong>{' '}
                        <span className="font-mono text-xs text-[var(--text-muted)]">(SF-PLUS-... / SF-PRO-...)</span> for faster resolution.
                      </>
                    )}
                  </li>
                </ul>
              </div>

              <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-inset)] p-6">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                  <h3 className="text-sm font-medium text-[var(--text-primary)]">
                    {isId ? 'Universitasmu belum terdaftar?' : "Don't see your university?"}
                  </h3>
                </div>
                <p className="mt-2 text-xs leading-5 text-[var(--text-secondary)]">
                  {isId
                    ? 'Ajukan domain kampus dan kami akan meninjaunya terhadap registri perguruan tinggi nasional. Permintaan verifikasi biasanya selesai di hari yang sama.'
                    : 'Request a campus domain and we will review it against the national higher-education registry. Verification requests usually clear same-day.'}
                </p>
                <button
                  type="button"
                  onClick={() => setCategory('Domain Verification')}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--sf-action)] transition-colors hover:text-[var(--sf-action-hover)]"
                >
                  {isId ? 'Ajukan domain kampus' : 'Start a domain request'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                <h2 className="text-sm font-medium text-[var(--text-primary)]">
                  {isId ? 'Artikel bantuan populer' : 'Top help articles'}
                </h2>
              </div>
              <ul className="mt-4 divide-y divide-[var(--border-subtle)]">
                {HELP_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="group flex items-center justify-between py-2.5 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                    >
                      <span>{isId ? link.labelId : link.label}</span>
                      <ArrowRight
                        className="h-4 w-4 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--sf-action)]"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right: form */}
          <ScrollReveal>
            {isSuccess ? (
              <div className="rounded-2xl border border-[var(--sf-emerald)]/35 bg-[var(--bg-surface)] p-8 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 text-[var(--sf-emerald-soft)]">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-[family-name:var(--font-display)] text-xl font-medium text-[var(--text-primary)]">
                  {isId ? 'Pesan terkirim' : 'Message dispatched'}
                </h2>
                {ticketCode && (
                  <p className="mt-3 inline-block rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-1.5 font-mono text-xs font-medium text-[var(--sf-action)]">
                    {isId ? 'ID Tiket:' : 'Ticket ID:'} {ticketCode}
                  </p>
                )}
                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[var(--text-secondary)]">
                  {isId ? (
                    <>
                      Terima kasih, <span className="font-medium text-[var(--text-primary)]">{name}</span>. Kami akan menindaklanjuti ke{' '}
                      <span className="font-medium text-[var(--sf-action)]">{email}</span> dalam 24 jam.
                    </>
                  ) : (
                    <>
                      Thanks, <span className="font-medium text-[var(--text-primary)]">{name}</span>. We will follow up at{' '}
                      <span className="font-medium text-[var(--sf-action)]">{email}</span> within 24 hours.
                    </>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsSuccess(false);
                    setTicketCode(null);
                    setSubject('');
                    setMessage('');
                  }}
                  className="sf-btn-secondary mt-6 text-xs"
                >
                  {isId ? 'Kirim pesan lagi' : 'Send another message'}
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="space-y-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
              >
                <div className="border-b border-[var(--border-subtle)] pb-4">
                  <h2 className="font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                    {isId ? 'Kirim pesan ke tim dukungan' : 'Send a message to support'}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {isId
                      ? 'Balasan dikirim langsung ke email kampusmu.'
                      : 'Replies go directly to your campus email.'}
                  </p>
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-[var(--sf-maroon)]/40 bg-[var(--sf-maroon)]/10 p-3.5 text-xs text-[var(--sf-maroon)]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{submitError}</span>
                  </div>
                )}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="website">Website</label>
                  <input
                    id="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label htmlFor="name" className="block text-xs font-medium text-[var(--text-secondary)]">
                      {isId ? 'Nama lengkap' : 'Full name'} <span className="text-[var(--sf-action)]">*</span>
                    </label>
                    <input
                      id="name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={isId ? 'mis. Adrian Wijaya' : 'e.g. Adrian Wijaya'}
                      className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="email" className="block text-xs font-medium text-[var(--text-secondary)]">
                      {isId ? 'Email kampus' : 'Campus email'} <span className="text-[var(--sf-action)]">*</span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={isId ? 'mis. mahasiswa@ui.ac.id' : 'e.g. student@ui.ac.id'}
                      className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="university" className="block text-xs font-medium text-[var(--text-secondary)]">
                    {isId ? 'Universitas / kampus' : 'University / campus'}
                  </label>
                  <input
                    id="university"
                    type="text"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    placeholder={isId ? 'mis. Universitas Indonesia' : 'e.g. Universitas Indonesia'}
                    className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                  />
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[var(--text-secondary)]">
                    {isId ? 'Kategori pertanyaan' : 'Inquiry category'}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={category === option.value}
                        onClick={() => setCategory(option.value)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                          category === option.value
                            ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/10 text-[var(--sf-action)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {isId ? option.labelId : option.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="subject" className="block text-xs font-medium text-[var(--text-secondary)]">
                    {isId ? 'Subjek' : 'Subject'} <span className="text-[var(--sf-action)]">*</span>
                  </label>
                  <input
                    id="subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={isId ? 'Ringkasan pertanyaanmu' : 'Summary of your inquiry'}
                    className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="message" className="block text-xs font-medium text-[var(--text-secondary)]">
                    {isId ? 'Detail pesan' : 'Message details'} <span className="text-[var(--sf-action)]">*</span>
                  </label>
                  <textarea
                    id="message"
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      isId
                        ? 'Berikan konteks, tautan, atau detail jika melaporkan kendala'
                        : 'Provide context, links, or details if reporting an issue'
                    }
                    className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm leading-6 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                  />
                </div>

                <div className="flex flex-col items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-4 sm:flex-row">
                  <Link
                    href="/help"
                    className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--sf-action)]"
                  >
                    <HelpCircle className="h-4 w-4" aria-hidden="true" />
                    {isId ? 'Cek FAQ terlebih dahulu' : 'Check the FAQ first'}
                  </Link>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="sf-btn-primary w-full text-xs disabled:opacity-50 sm:w-auto"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    {isSubmitting
                      ? isId
                        ? 'Mengirim…'
                        : 'Sending…'
                      : isId
                        ? 'Kirim pesan'
                        : 'Send message'}
                  </button>
                </div>
              </form>
            )}
          </ScrollReveal>
        </div>
      </div>
    </div>
  );
}
