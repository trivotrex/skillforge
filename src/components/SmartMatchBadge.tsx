'use client';

import React from 'react';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

interface SmartMatchBadgeProps {
  userSkills?: string[];
  requiredSkills: string[];
  compact?: boolean;
  showBreakdown?: boolean;
}

export function SmartMatchBadge({
  userSkills = [],
  requiredSkills = [],
  compact = false,
  showBreakdown = false,
}: SmartMatchBadgeProps) {
  const { isId } = useLanguage();

  if (!userSkills || userSkills.length === 0) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-sf-raised text-sf-muted border border-sf-border">
        {isId ? 'Masuk untuk melihat kecocokan' : 'Sign in to view match'}
      </span>
    );
  }

  const match = calculateSkillMatch(userSkills, requiredSkills);

  const hasNoRequirements = match.totalCount === 0;
  let badgeColor = 'bg-sf-raised text-sf-muted border-sf-border';
  let badgeIcon = <AlertCircle className="w-3.5 h-3.5 text-sf-quiet" />;

  if (hasNoRequirements) {
    badgeColor = 'bg-sf-raised text-sf-muted border-sf-border';
    badgeIcon = <CheckCircle2 className="w-3.5 h-3.5 text-sf-accent-soft" aria-hidden="true" />;
  } else if (match.matchLevel === 'perfect' || match.matchLevel === 'strong') {
    badgeColor = 'bg-sf-emerald/10 text-sf-emerald-soft border-sf-emerald/35';
    badgeIcon = <CheckCircle2 className="w-3.5 h-3.5 text-sf-emerald-soft" />;
  } else if (match.matchLevel === 'moderate') {
    badgeColor = 'bg-sf-gold/10 text-sf-gold border-sf-gold/35';
    badgeIcon = <CheckCircle2 className="w-3.5 h-3.5 text-sf-gold" />;
  } else if (match.matchLevel === 'low') {
    badgeColor = 'bg-sf-raised text-sf-muted border-sf-border';
  }

  return (
    <div className="inline-flex flex-col gap-1.5">
      <div
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums border ${badgeColor} transition-colors`}
        title={
          hasNoRequirements
            ? isId
              ? 'Peran ini tidak memiliki syarat skill khusus, sehingga skor kecocokan tidak tersedia.'
              : 'This role has no required skills, so a skill overlap score is not available.'
            : isId
              ? 'Kecocokan skill adalah panduan berdasarkan syarat yang tercantum, bukan prediksi hasil lamaran.'
              : 'Skill overlap is a guide based on the listed requirements, not a prediction of application success.'
        }
      >
        {badgeIcon}
        <span>
          {hasNoRequirements
            ? isId
              ? 'Terbuka untuk semua latar belakang skill'
              : 'Open to all skill backgrounds'
            : compact
              ? isId
                ? `${match.scorePercentage}% kecocokan skill`
                : `${match.scorePercentage}% skill overlap`
              : isId
                ? `${match.matchedCount} dari ${match.totalCount} skill cocok (${match.scorePercentage}%)`
                : `${match.matchedCount} of ${match.totalCount} skills overlap (${match.scorePercentage}%)`}
        </span>
      </div>

      {showBreakdown && !hasNoRequirements && (
        <div className="flex flex-wrap gap-1.5 mt-1 text-xs">
          {match.matchedSkills.map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sf-emerald/10 text-sf-emerald-soft font-medium border border-sf-emerald/25"
            >
              <CheckCircle2 className="w-3 h-3 text-sf-emerald-soft" />
              {s}
            </span>
          ))}
          {match.missingSkills.map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sf-inset text-sf-quiet font-normal border border-dashed border-sf-border"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-sf-border-strong" />
              {s} {isId ? '(belum ada)' : '(missing)'}
            </span>
          ))}
        </div>
      )}
      {showBreakdown && !hasNoRequirements && (
        <p className="text-xs text-sf-quiet">
          {isId
            ? 'Panduan berdasarkan skill tercantum; pengalaman dan minat tetap diperhitungkan.'
            : 'A guide to listed skills; experience and interests matter too.'}
        </p>
      )}
    </div>
  );
}
