'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ScrollReveal } from '@/components/ScrollReveal';
import {
  Mail,
  Send,
  Building2,
  CheckCircle2,
  HelpCircle,
  ChevronLeft,
  GraduationCap,
  Sparkles,
} from 'lucide-react';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [university, setUniversity] = useState('');
  const [category, setCategory] = useState('Institutional Domain Verification');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    // Simulate submission
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);
    }, 700);
  };

  return (
    <div className="flex-1 pb-16 bg-[#0a0f1d] min-h-screen text-slate-100">
      <main className="container mx-auto px-4 max-w-3xl py-12 space-y-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-sky-400 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Projects Board
        </Link>

        <ScrollReveal>
          <div className="space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-400 bg-sky-950/60 border border-sky-800/60 px-3 py-1 rounded-full inline-block">
              Get in Touch
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white">
              Campus Support & Inquiries
            </h1>
            <p className="text-sm text-slate-400 max-w-xl">
              Have questions about academic email whitelisting, project applications, or campus partnerships? Send us a message or reach out directly at{' '}
              <a
                href="mailto:support@skillforge.my.id"
                className="text-sky-400 font-semibold underline underline-offset-4 hover:text-sky-300"
              >
                support@skillforge.my.id
              </a>
              .
            </p>
          </div>
        </ScrollReveal>

        {isSuccess ? (
          <ScrollReveal>
            <div className="p-8 rounded-3xl bg-[#0f172a] border border-emerald-500/30 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-950 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-800">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-black text-white">Message Dispatched!</h2>
              <p className="text-xs text-slate-300 max-w-md mx-auto">
                Thank you for reaching out, <span className="font-bold text-white">{name}</span>. Our team will review your inquiry and follow up at <span className="font-bold text-sky-300">{email}</span> within 24 hours.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsSuccess(false);
                    setSubject('');
                    setMessage('');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#16223e] hover:bg-[#1f3158] text-xs font-bold text-slate-200 border border-[#253966] transition-all"
                >
                  Send Another Message
                </button>
              </div>
            </div>
          </ScrollReveal>
        ) : (
          <ScrollReveal delay={100}>
            <form
              onSubmit={handleSubmit}
              className="p-6 sm:p-8 rounded-3xl bg-[#0f172a] border border-[#1e2d4a] shadow-xl space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="name" className="text-xs font-bold text-slate-300">
                    Full Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Adrian Wijaya"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white text-xs placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="email" className="text-xs font-bold text-slate-300">
                    Campus Email <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. student@ui.ac.id"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white text-xs placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="university" className="text-xs font-bold text-slate-300">
                    University / Campus
                  </label>
                  <input
                    id="university"
                    type="text"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    placeholder="e.g. Universitas Indonesia"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white text-xs placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="category" className="text-xs font-bold text-slate-300">
                    Inquiry Category <span className="text-red-400">*</span>
                  </label>
                  <select
                    id="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
                  >
                    <option value="Institutional Domain Verification">Institutional Domain Verification</option>
                    <option value="Project & Application Inquiry">Project & Application Inquiry</option>
                    <option value="Bug Report & Technical Support">Bug Report & Technical Support</option>
                    <option value="Campus Organization Partnership">Campus Organization Partnership</option>
                    <option value="General Question">General Question</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="subject" className="text-xs font-bold text-slate-300">
                  Subject <span className="text-red-400">*</span>
                </label>
                <input
                  id="subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Summary of your inquiry or issue"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white text-xs placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="message" className="text-xs font-bold text-slate-300">
                  Message Details <span className="text-red-400">*</span>
                </label>
                <textarea
                  id="message"
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Provide context, links, or screenshots if reporting an error..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white text-xs placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
                <Link
                  href="/help"
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-sky-400 transition-colors"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  Check Frequently Asked Questions
                </Link>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/30 transition-all disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isSubmitting ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </ScrollReveal>
        )}
      </main>
    </div>
  );
}
