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
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
        Sign in to view match
      </span>
    );
  }

  const match = calculateSkillMatch(userSkills, requiredSkills);

  let badgeColor = 'bg-slate-100 text-slate-700 border-slate-200';
  let badgeIcon = <AlertCircle className="w-3.5 h-3.5 text-slate-500" />;

  if (match.matchLevel === 'perfect') {
    badgeColor = 'bg-emerald-50 text-emerald-700 border-emerald-300 ring-1 ring-emerald-200';
    badgeIcon = <Sparkles className="w-3.5 h-3.5 text-emerald-600 fill-emerald-100" />;
  } else if (match.matchLevel === 'strong') {
    badgeColor = 'bg-teal-50 text-teal-700 border-teal-300';
    badgeIcon = <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />;
  } else if (match.matchLevel === 'moderate') {
    badgeColor = 'bg-amber-50 text-amber-800 border-amber-300';
    badgeIcon = <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />;
  } else if (match.matchLevel === 'low') {
    badgeColor = 'bg-blue-50 text-blue-700 border-blue-200';
  }

  return (
    <div className="inline-flex flex-col gap-1.5">
      <div
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${badgeColor} transition-all`}
        title={`${match.matchedCount} of ${match.totalCount} required skills matched`}
      >
        {badgeIcon}
        <span>
          {compact
            ? `${match.scorePercentage}% Match`
            : `${match.matchedCount}/${match.totalCount} Skills Match (${match.scorePercentage}%)`}
        </span>
      </div>

      {showBreakdown && (
        <div className="flex flex-wrap gap-1.5 mt-1 text-xs">
          {match.matchedSkills.map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-medium border border-emerald-200"
            >
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              {s}
            </span>
          ))}
          {match.missingSkills.map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-500 font-normal border border-dashed border-slate-300"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
              {s} (missing)
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
