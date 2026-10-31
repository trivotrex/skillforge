'use client';

import React from 'react';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';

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
  if (!userSkills || userSkills.length === 0) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800/80 text-slate-400 border border-slate-700/60">
        Sign in to view match
      </span>
    );
  }

  const match = calculateSkillMatch(userSkills, requiredSkills);

  const hasNoRequirements = match.totalCount === 0;
  let badgeColor = 'bg-slate-800/80 text-slate-300 border-slate-700';
  let badgeIcon = <AlertCircle className="w-3.5 h-3.5 text-slate-400" />;

  if (hasNoRequirements) {
    badgeColor = 'bg-slate-800/80 text-slate-300 border-slate-700';
    badgeIcon = <Sparkles className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />;
  } else if (match.matchLevel === 'perfect' || match.matchLevel === 'strong') {
    badgeColor = 'bg-sky-500/10 text-sky-300 border-sky-500/30';
    badgeIcon = <CheckCircle2 className="w-3.5 h-3.5 text-sky-400" />;
  } else if (match.matchLevel === 'moderate') {
    badgeColor = 'bg-amber-500/10 text-amber-300 border-amber-500/30';
    badgeIcon = <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />;
  } else if (match.matchLevel === 'low') {
    badgeColor = 'bg-slate-800/80 text-slate-300 border-slate-700';
  }

  return (
    <div className="inline-flex flex-col gap-1.5">
      <div
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${badgeColor} transition-all`}
        title={hasNoRequirements
          ? 'This role has no required skills, so a skill overlap score is not available.'
          : 'Skill overlap is a guide based on the listed requirements, not a prediction of application success.'}
      >
        {badgeIcon}
        <span>
          {hasNoRequirements
            ? 'Open to all skill backgrounds'
            : compact
              ? `${match.scorePercentage}% skill overlap`
              : `${match.matchedCount} of ${match.totalCount} skills overlap (${match.scorePercentage}%)`}
        </span>
      </div>

      {showBreakdown && !hasNoRequirements && (
        <div className="flex flex-wrap gap-1.5 mt-1 text-xs">
          {match.matchedSkills.map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 font-medium border border-sky-500/25"
            >
              <CheckCircle2 className="w-3 h-3 text-sky-400" />
              {s}
            </span>
          ))}
          {match.missingSkills.map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800/60 text-slate-400 font-normal border border-dashed border-slate-700"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
              {s} (missing)
            </span>
          ))}
        </div>
      )}
      {showBreakdown && !hasNoRequirements && (
        <p className="text-xs text-slate-400">A guide to listed skills; experience and interests matter too.</p>
      )}
    </div>
  );
}
