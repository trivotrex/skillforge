'use client';

import React from 'react';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { CheckCircle2, AlertCircle } from 'lucide-react';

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
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)]">
        Sign in to view match
      </span>
    );
  }

  const match = calculateSkillMatch(userSkills, requiredSkills);

  const hasNoRequirements = match.totalCount === 0;
  let toneColor = 'text-[var(--text-muted)]';
  let badgeIcon = <AlertCircle className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />;

  if (hasNoRequirements) {
    toneColor = 'text-[var(--text-secondary)]';
    badgeIcon = <CheckCircle2 className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />;
  } else if (match.matchLevel === 'perfect' || match.matchLevel === 'strong') {
    toneColor = 'text-[var(--sf-emerald-soft)]';
    badgeIcon = <CheckCircle2 className="w-3.5 h-3.5 text-[var(--sf-emerald-soft)]" aria-hidden="true" />;
  } else if (match.matchLevel === 'moderate') {
    toneColor = 'text-[var(--sf-gold)]';
    badgeIcon = <CheckCircle2 className="w-3.5 h-3.5 text-[var(--sf-gold)]" aria-hidden="true" />;
  }

  return (
    <div className="inline-flex flex-col gap-1.5">
      <div
        className={`inline-flex items-center gap-1.5 font-mono text-xs font-medium tabular-nums ${toneColor}`}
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
        <div className="mt-1 space-y-1 text-xs">
          {match.matchedSkills.length > 0 && (
            <p className="text-[var(--text-secondary)]">
              <span className="font-medium text-[var(--sf-emerald-soft)]">Matched:</span>{' '}
              {match.matchedSkills.join(' · ')}
            </p>
          )}
          {match.missingSkills.length > 0 && (
            <p className="text-[var(--text-muted)]">
              <span className="font-medium">Missing:</span>{' '}
              {match.missingSkills.join(' · ')}
            </p>
          )}
        </div>
      )}
      {showBreakdown && !hasNoRequirements && (
        <p className="text-xs text-[var(--text-muted)]">A guide to listed skills; experience and interests matter too.</p>
      )}
    </div>
  );
}
