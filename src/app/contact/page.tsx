'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ScrollReveal } from '@/components/ScrollReveal';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import {
  Mail,
  Send,
  Building2,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
  Zap,
  ShieldCheck,
} from 'lucide-react';

const CATEGORIES = [
  'Domain Verification',
  'Project Inquiry',
  'Payment & Billing',
  'Bug Report',
  'Partnership',
  'General',
];

const HELP_LINKS = [
  { label: 'Campus email verification', href: '/help' },
  { label: 'How skill match works', href: '/help' },
  { label: 'Deleting your account', href: '/help' },
];

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [university, setUniversity] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    window.setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);
    }, 700);
  };

  return (
    <div className="flex-1 pb-16 bg-[var(--bg-canvas)] min-h-screen text-slate-100">
      <PageHeroHeader
        badge="Get in Touch"
        badgeIcon={Mail}
        title="Campus support & inquiries."
        subtitle="Questions about academic email whitelisting, applications, or campus partnerships? Send a message or reach us directly."
        accentVariant={2}
        actions={
          <a href="mailto:support@skillforge.my.id" className="sf-btn-secondary text-sm">
            <Mail className="h-4 w-4" aria-hidden="true" />
            support@skillforge.my.id
          </a>
        }
      />

      <main className="container mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          {/* Left: response info */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-sf-border bg-sf-surface p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-sm font-bold text-white">
                Layanan Pengaduan Transaksi &amp; Pembayaran
              </h2>
              <p className="mt-1 text-[11px] font-semibold text-sky-300">
                Payment &amp; Billing Support SLA
              </p>
              <ul className="mt-2 space-y-1 text-xs leading-relaxed text-slate-400">
                <li>
                  Email resmi:{' '}
                  <a href="mailto:support@skillforge.my.id" className="font-semibold text-sky-300 underline">
                    support@skillforge.my.id
                  </a>
                </li>
                <li>Metode pembayaran: QRIS melalui BAYAR GG</li>
                <li>Jam operasional: Senin – Jumat, 09.00 – 18.00 WIB</li>
                <li>Response SLA: Maksimal 1x24 jam Hari Kerja</li>
                <li>
                  Sertakan <strong className="text-white">Order ID</strong> (SF-PLUS-... / SF-PRO-...)
                  agar penanganan lebih cepat.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-white/[0.1] bg-sf-surface p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
                <Zap className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-sm font-bold text-white">Typical response under 24 hours</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Campus support is staffed on weekdays. Verification requests usually clear same-day.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.1] bg-sf-surface p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.12] bg-white/5 text-sky-300">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-sm font-bold text-white">Direct email</h2>
              <a
                href="mailto:support@skillforge.my.id"
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-sky-300 underline underline-offset-4 hover:text-sky-200"
              >
                support@skillforge.my.id
              </a>
            </div>

            <div className="rounded-2xl border border-white/[0.1] bg-sf-surface p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.12] bg-white/5 text-sky-300">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-sm font-bold text-white">Don&apos;t see your university?</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Request a campus domain and we will review it against the national higher-education registry.
              </p>
              <button
                type="button"
                onClick={() => setCategory('Domain Verification')}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:text-sky-200"
              >
                Start a domain request <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-2xl border border-white/[0.1] bg-sf-surface p-5">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-white">
                <HelpCircle className="h-4 w-4 text-slate-400" aria-hidden="true" />
                Top help articles
              </h2>
              <ul className="mt-2 space-y-1.5">
                {HELP_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-xs text-slate-400 transition-colors hover:text-sky-300">
                      {link.label}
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
                <h2 className="mt-4 text-xl font-black text-white">Message dispatched</h2>
                <p className="mx-auto mt-2 max-w-md text-xs text-slate-300">
                  Thanks, <span className="font-bold text-white">{name}</span>. We will follow up at{' '}
                  <span className="font-bold text-sky-300">{email}</span> within 24 hours.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsSuccess(false);
                    setSubject('');
                    setMessage('');
                  }}
                  className="sf-btn-secondary mt-5 text-xs"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="space-y-5 rounded-3xl border border-white/[0.1] bg-[var(--bg-surface)] p-6 shadow-xl sm:p-8"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="name" className="text-xs font-bold text-slate-300">
                      Full name <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Adrian Wijaya"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="email" className="text-xs font-bold text-slate-300">
                      Campus email <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. student@ui.ac.id"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="university" className="text-xs font-bold text-slate-300">
                    University / campus
                  </label>
                  <input
                    id="university"
                    type="text"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    placeholder="e.g. Universitas Indonesia"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-bold text-slate-300">Inquiry category</span>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((option) => (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={category === option}
                        onClick={() => setCategory(option)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-[0.97] ${
                          category === option
                            ? 'border-sky-500/40 bg-sky-500/15 text-sky-100'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-slate-400 hover:text-white'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="subject" className="text-xs font-bold text-slate-300">
                    Subject <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Summary of your inquiry"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="message" className="text-xs font-bold text-slate-300">
                    Message details <span className="text-rose-400">*</span>
                  </label>
                  <textarea
                    id="message"
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Provide context, links, or screenshots if reporting an error…"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="flex flex-col items-center justify-between gap-4 pt-2 sm:flex-row">
                  <Link href="/help" className="inline-flex items-center gap-1.5 text-xs text-slate-400 transition-colors hover:text-sky-400">
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Check the FAQ first
                  </Link>
                  <button type="submit" disabled={isSubmitting} className="sf-btn-primary w-full text-xs disabled:opacity-50 sm:w-auto">
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    {isSubmitting ? 'Sending…' : 'Send message'}
                  </button>
                </div>
              </form>
            )}
          </ScrollReveal>
        </div>
      </main>
    </div>
  );
}
