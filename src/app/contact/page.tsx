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
  Zap,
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
    <div className="flex-1 pb-16 bg-[var(--bg-canvas)] min-h-screen text-slate-100">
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
          <a href="mailto:na.bonafena@gmail.com" className="sf-btn-secondary text-sm">
            <Mail className="h-4 w-4" aria-hidden="true" />
            na.bonafena@gmail.com
          </a>
        }
      />

      <div className="container mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          {/* Left: response info */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-sf-border bg-sf-surface p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-sm font-bold text-white">
                {isId ? 'Layanan Pengaduan Transaksi & Pembayaran' : 'Transaction & Payment Support'}
              </h2>
              <p className="mt-1 text-[11px] font-semibold text-sky-300">
                {isId ? 'SLA Dukungan Pembayaran & Tagihan' : 'Payment & Billing Support SLA'}
              </p>
              <ul className="mt-2 space-y-1 text-xs leading-relaxed text-slate-400">
                <li>
                  {isId ? 'Email resmi:' : 'Official email:'}{' '}
                  <a href="mailto:na.bonafena@gmail.com" className="font-semibold text-sky-300 underline">
                    na.bonafena@gmail.com
                  </a>
                </li>
                <li>{isId ? 'Metode pembayaran: QRIS' : 'Payment method: QRIS'}</li>
                <li>
                  {isId
                    ? 'Jam operasional: Senin – Jumat, 09.00 – 18.00 WIB'
                    : 'Operating hours: Monday – Friday, 09:00 – 18:00 WIB'}
                </li>
                <li>
                  {isId
                    ? 'SLA respons: Maksimal 1×24 jam Hari Kerja'
                    : 'Response SLA: Within 24 business hours'}
                </li>
                <li>
                  {isId ? (
                    <>
                      Sertakan <strong className="text-white">Order ID</strong> (SF-PLUS-... / SF-PRO-...) agar penanganan lebih cepat.
                    </>
                  ) : (
                    <>
                      Include your <strong className="text-white">Order ID</strong> (SF-PLUS-... / SF-PRO-...) for faster resolution.
                    </>
                  )}
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-white/[0.1] bg-sf-surface p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
                <Zap className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-sm font-bold text-white">
                {isId ? 'Respons umumnya di bawah 24 jam' : 'Typical response under 24 hours'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                {isId
                  ? 'Tim dukungan kampus aktif pada hari kerja. Permintaan verifikasi biasanya selesai di hari yang sama.'
                  : 'Campus support is staffed on weekdays. Verification requests usually clear same-day.'}
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.1] bg-sf-surface p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.12] bg-white/5 text-sky-300">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-sm font-bold text-white">
                {isId ? 'Email langsung' : 'Direct email'}
              </h2>
              <a
                href="mailto:na.bonafena@gmail.com"
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-sky-300 underline underline-offset-4 hover:text-sky-200"
              >
                na.bonafena@gmail.com
              </a>
            </div>

            <div className="rounded-2xl border border-white/[0.1] bg-sf-surface p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.12] bg-white/5 text-sky-300">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-sm font-bold text-white">
                {isId ? 'Universitasmu belum terdaftar?' : "Don't see your university?"}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                {isId
                  ? 'Ajukan domain kampus dan kami akan meninjaunya terhadap registri perguruan tinggi nasional.'
                  : 'Request a campus domain and we will review it against the national higher-education registry.'}
              </p>
              <button
                type="button"
                onClick={() => setCategory('Domain Verification')}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:text-sky-200"
              >
                {isId ? 'Ajukan domain kampus' : 'Start a domain request'}{' '}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-2xl border border-white/[0.1] bg-sf-surface p-5">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-white">
                <HelpCircle className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {isId ? 'Artikel bantuan populer' : 'Top help articles'}
              </h2>
              <ul className="mt-2 space-y-1.5">
                {HELP_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-xs text-slate-400 transition-colors hover:text-sky-300">
                      {isId ? link.labelId : link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right: form */}
          <ScrollReveal>
            {isSuccess ? (
              <div className="rounded-3xl border border-emerald-500/30 bg-[var(--bg-surface)] p-8 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-800 bg-emerald-950 text-emerald-400">
                  <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-xl font-medium text-[var(--text-primary)]">
                  {isId ? 'Pesan terkirim' : 'Message dispatched'}
                </h2>
                {ticketCode && (
                  <p className="mt-2 inline-block rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1 font-mono text-xs font-semibold text-sky-300">
                    {isId ? 'ID Tiket:' : 'Ticket ID:'} {ticketCode}
                  </p>
                )}
                <p className="mx-auto mt-2 max-w-md text-xs text-slate-300">
                  {isId ? (
                    <>
                      Terima kasih, <span className="font-bold text-white">{name}</span>. Kami akan menindaklanjuti ke{' '}
                      <span className="font-bold text-sky-300">{email}</span> dalam 24 jam.
                    </>
                  ) : (
                    <>
                      Thanks, <span className="font-bold text-white">{name}</span>. We will follow up at{' '}
                      <span className="font-bold text-sky-300">{email}</span> within 24 hours.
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
                  className="sf-btn-secondary mt-5 text-xs"
                >
                  {isId ? 'Kirim pesan lagi' : 'Send another message'}
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="space-y-5 rounded-3xl border border-white/[0.1] bg-[var(--bg-surface)] p-6 shadow-xl sm:p-8"
              >
                {submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300"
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
                  <div className="space-y-1.5">
                    <label htmlFor="name" className="text-xs font-bold text-slate-300">
                      {isId ? 'Nama lengkap' : 'Full name'} <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={isId ? 'mis. Adrian Wijaya' : 'e.g. Adrian Wijaya'}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="email" className="text-xs font-bold text-slate-300">
                      {isId ? 'Email kampus' : 'Campus email'} <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={isId ? 'mis. mahasiswa@ui.ac.id' : 'e.g. student@ui.ac.id'}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="university" className="text-xs font-bold text-slate-300">
                    {isId ? 'Universitas / kampus' : 'University / campus'}
                  </label>
                  <input
                    id="university"
                    type="text"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    placeholder={isId ? 'mis. Universitas Indonesia' : 'e.g. Universitas Indonesia'}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-bold text-slate-300">
                    {isId ? 'Kategori pertanyaan' : 'Inquiry category'}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={category === option.value}
                        onClick={() => setCategory(option.value)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                          category === option.value
                            ? 'border-sky-500/40 bg-sky-500/15 text-sky-100'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-slate-400 hover:text-white'
                        }`}
                      >
                        {isId ? option.labelId : option.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="subject" className="text-xs font-bold text-slate-300">
                    {isId ? 'Subjek' : 'Subject'} <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={isId ? 'Ringkasan pertanyaanmu' : 'Summary of your inquiry'}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="message" className="text-xs font-bold text-slate-300">
                    {isId ? 'Detail pesan' : 'Message details'} <span className="text-rose-400">*</span>
                  </label>
                  <textarea
                    id="message"
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      isId
                        ? 'Berikan konteks, tautan, atau detail jika melaporkan kendala…'
                        : 'Provide context, links, or screenshots if reporting an error…'
                    }
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="flex flex-col items-center justify-between gap-4 pt-2 sm:flex-row">
                  <Link href="/help" className="inline-flex items-center gap-1.5 text-xs text-slate-400 transition-colors hover:text-sky-400">
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {isId ? 'Cek FAQ terlebih dahulu' : 'Check the FAQ first'}
                  </Link>
                  <button type="submit" disabled={isSubmitting} className="sf-btn-primary w-full text-xs disabled:opacity-50 sm:w-auto">
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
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
