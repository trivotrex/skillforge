'use client';

import React from 'react';
import { ScrollReveal } from '@/components/ui/ScrollReveal';

interface SectionHeadingProps {
  title: React.ReactNode;
  subtitle?: string;
  id?: string;
  className?: string;
}

/**
 * Major section heading with a gradient underline that draws in once the
 * heading enters view (driven by the parent reveal state).
 */
export function SectionHeading({ title, subtitle, id, className = '' }: SectionHeadingProps) {
  return (
    <ScrollReveal className={className}>
      <h2 id={id} className="text-xl font-bold text-white sm:text-2xl">
        {title}
      </h2>
      {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
      <span
        aria-hidden="true"
        className="sf-heading-underline mt-3 block h-0.5 w-16 origin-left rounded-full bg-gradient-to-r from-sky-400 to-blue-600"
      />
    </ScrollReveal>
  );
}
