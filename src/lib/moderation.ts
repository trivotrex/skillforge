import type {
  AccountModerationStatus,
  Profile,
  RestrictedAction,
} from '@/types/database';

export interface ModerationReasonTemplate {
  code: string;
  label: string;
  description: string;
  legalRef: string;
}

export const MODERATION_REASON_TEMPLATES: ModerationReasonTemplate[] = [
  {
    code: 'spam_mlm',
    label: 'Spam, MLM, or commercial solicitation',
    description:
      'Posted unauthorized commercial spam, multi-level marketing, or repetitive unsolicited pitches.',
    legalRef: 'ToS §2',
  },
  {
    code: 'fake_identity',
    label: 'Fake student identity or impersonation',
    description:
      'Used false academic credentials, impersonated another student, or bypassed campus verification.',
    legalRef: 'ToS §3',
  },
  {
    code: 'harassment_hate',
    label: 'Harassment, bullying, or hate speech (SARA)',
    description:
      'Engaged in harassment, discriminatory remarks, or hate speech toward fellow students.',
    legalRef: 'ToS §1 · UU ITE Pasal 28',
  },
  {
    code: 'defamation_doxxing',
    label: 'Defamation or leaking private contact data',
    description:
      'Shared another student’s private WhatsApp, phone number, or defamatory claims without consent.',
    legalRef: 'UU ITE Pasal 27A · UU PDP',
  },
  {
    code: 'academic_fraud',
    label: 'Academic cheating or joki tugas',
    description:
      'Solicited or offered paid coursework completion (joki tugas) or academic dishonesty.',
    legalRef: 'ToS §2',
  },
  {
    code: 'scam_phishing',
    label: 'Scam, phishing, or unauthorized access',
    description:
      'Attempted financial fraud, phishing links, or unauthorized access to platform resources.',
    legalRef: 'UU ITE Pasal 28 & 30',
  },
  {
    code: 'inappropriate_media',
    label: 'Inappropriate or unsafe profile/project media',
    description:
      'Uploaded explicit, offensive, or non-collegiate media violating campus safety standards.',
    legalRef: 'ToS §1',
  },
  {
    code: 'custom',
    label: 'Custom administrative reason',
    description: '',
    legalRef: 'Platform Policy',
  },
];

export const MODERATION_DURATION_OPTIONS: Array<{
  value: string;
  label: string;
  hours: number | null;
}> = [
  { value: '24', label: '24 hours', hours: 24 },
  { value: '72', label: '3 days', hours: 72 },
  { value: '168', label: '7 days', hours: 168 },
  { value: '336', label: '14 days', hours: 336 },
  { value: '720', label: '30 days', hours: 720 },
  { value: 'indefinite', label: 'Indefinite (until restored)', hours: null },
];

export const RESTRICTED_ACTION_OPTIONS: Array<{
  value: RestrictedAction;
  label: string;
  hint: string;
}> = [
  {
    value: 'post_project',
    label: 'Create & edit projects',
    hint: 'Blocks publishing new project boards',
  },
  {
    value: 'apply_role',
    label: 'Apply to open roles',
    hint: 'Blocks submitting new role applications',
  },
  {
    value: 'send_message',
    label: 'Send chat messages',
    hint: 'Blocks sending messages in encrypted threads',
  },
];

export interface EffectiveModerationState {
  status: AccountModerationStatus;
  reason: string | null;
  until: string | null;
  warningCount: number;
  restrictedActions: RestrictedAction[];
  isBlockedFromSite: boolean;
}

/**
 * Resolves the active moderation status for a profile, automatically treating
 * expired timed suspensions or restrictions as active again.
 */
export function getEffectiveModerationState(
  profile?: Pick<
    Profile,
    | 'account_status'
    | 'moderation_reason'
    | 'moderation_until'
    | 'warning_count'
    | 'restricted_actions'
  > | null
): EffectiveModerationState {
  const rawStatus: AccountModerationStatus = profile?.account_status ?? 'active';
  const until = profile?.moderation_until ?? null;
  const warningCount = Number(profile?.warning_count ?? 0);
  const restrictedActions = Array.isArray(profile?.restricted_actions)
    ? profile.restricted_actions
    : [];

  if (
    (rawStatus === 'suspended' || rawStatus === 'restricted') &&
    until &&
    new Date(until).getTime() <= Date.now()
  ) {
    return {
      status: 'active',
      reason: null,
      until: null,
      warningCount,
      restrictedActions: [],
      isBlockedFromSite: false,
    };
  }

  return {
    status: rawStatus,
    reason: profile?.moderation_reason ?? null,
    until,
    warningCount,
    restrictedActions: rawStatus === 'restricted' ? restrictedActions : [],
    isBlockedFromSite: rawStatus === 'banned' || rawStatus === 'suspended',
  };
}

export function isActionRestricted(
  profile:
    | Pick<
        Profile,
        | 'account_status'
        | 'moderation_reason'
        | 'moderation_until'
        | 'warning_count'
        | 'restricted_actions'
      >
    | null
    | undefined,
  action: RestrictedAction
): { restricted: boolean; message?: string } {
  const state = getEffectiveModerationState(profile);
  if (state.status === 'banned') {
    return {
      restricted: true,
      message: `Your account is permanently banned${state.reason ? `: ${state.reason}` : '.'}`,
    };
  }
  if (state.status === 'suspended') {
    const untilLabel = state.until
      ? ` until ${new Date(state.until).toLocaleString()}`
      : '';
    return {
      restricted: true,
      message: `Your account is suspended${untilLabel}${state.reason ? ` (${state.reason})` : ''}.`,
    };
  }
  if (state.status === 'restricted' && state.restrictedActions.includes(action)) {
    const untilLabel = state.until
      ? ` until ${new Date(state.until).toLocaleDateString()}`
      : '';
    return {
      restricted: true,
      message: `This action is restricted on your account${untilLabel}${
        state.reason ? `: ${state.reason}` : '.'
      }`,
    };
  }
  return { restricted: false };
}
