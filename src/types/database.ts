export type ApplicationRequirementKey = 'cv' | 'portfolio' | 'github' | 'linkedin';

export type ProjectCategory = string;

export type ProjectStatus = 'Open' | 'Closed';
export type RoleStatus = 'Open' | 'Filled';
export type ApplicationStatus =
  | 'Pending'
  | 'Shortlisted'
  | 'Interviewing'
  | 'Accepted'
  | 'Declined'
  | 'Rejected'
  | 'Withdrawn';
export type InvitationStatus = 'Pending' | 'Accepted' | 'Declined';

export type SubscriptionTier = 'free' | 'plus' | 'pro';
export type AccountModerationStatus =
  | 'active'
  | 'warned'
  | 'restricted'
  | 'suspended'
  | 'banned';

export type RestrictedAction = 'post_project' | 'apply_role' | 'send_message';

export interface ModerationLogEntry {
  id: string;
  target_user_id: string;
  admin_id: string;
  action: 'warn' | 'restrict' | 'suspend' | 'ban' | 'restore';
  reason_code: string;
  reason_text: string;
  duration_hours?: number | null;
  restricted_actions?: RestrictedAction[] | null;
  expires_at?: string | null;
  created_at: string;
  target_user?: Pick<Profile, 'id' | 'full_name' | 'college_email'> | null;
}

export type CommitteeRequestStatus = 'pending' | 'approved' | 'declined';

export interface CommitteeRequest {
  id: string;
  user_id: string;
  committee_name: string;
  organization_type: string;
  university_id?: string | null;
  description: string;
  proof_url?: string | null;
  status: CommitteeRequestStatus;
  admin_reason?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  created_at: string;
  requester?: Pick<Profile, 'id' | 'full_name' | 'college_email' | 'avatar_url'> | null;
  university?: University | null;
}

export type AnnouncementTone = 'info' | 'warning' | 'success' | 'urgent';

export interface SiteAnnouncement {
  id: string;
  title: string;
  body: string;
  tone: AnnouncementTone;
  link_label?: string | null;
  link_href?: string | null;
  is_pinned: boolean;
  is_active: boolean;
  expires_at?: string | null;
  created_by?: string | null;
  created_at: string;
}

export interface University {
  id: string;
  name: string;
  short_name: string;
  domains: string[];
  city: string;
  logo_url?: string;
  badge_color?: string;
}

export interface NotificationPreferences {
  email_shortlist: boolean;
  email_messages: boolean;
  email_invites: boolean;
  email_weekly_digest: boolean;
}

export interface ProjectVouch {
  id: string;
  project_id: string;
  role_id?: string | null;
  voucher_id: string;
  vouchee_id: string;
  vouched_skills: string[];
  reliability_rating: number;
  comment?: string | null;
  created_at: string;
}

export interface TrustSummary {
  trustScore: number | null;
  vouchCount: number;
  verifiedSkills: Array<{ skill: string; count: number }>;
  skillAccuracyPct: number;
}

export interface Profile {
  id: string;
  full_name: string;
  college_email?: string;
  university_id?: string;
  university?: University;
  major: string;
  faculty?: string;
  cohort_year: number;
  skill_tags: string[];
  bio: string | null;
  portfolio_url?: string | null;
  avatar_url?: string;
  banner_url?: string;
  whatsapp_number?: string;
  telegram_handle?: string;
  linkedin_url?: string;
  github_url?: string;
  cv_url?: string | null;
  is_available_for_workmates?: boolean;
  subscription_tier?: SubscriptionTier;
  subscription_expires_at?: string | null;
  subscription_updated_at?: string | null;
  notification_preferences?: NotificationPreferences | null;
  trust_score?: number | null;
  vouch_count?: number;
  verified_skills?: Array<{ skill: string; count: number }>;
  account_status?: AccountModerationStatus;
  moderation_reason?: string | null;
  moderation_until?: string | null;
  warning_count?: number;
  last_warned_at?: string | null;
  restricted_actions?: RestrictedAction[] | null;
  is_verified_committee?: boolean;
  committee_name?: string | null;
  created_at?: string;
}

export type PaymentStatus =
  | 'pending'
  | 'paid'
  | 'settled'
  | 'expired'
  | 'failed'
  | 'cancelled';

export interface PaymentTransaction {
  id: string;
  order_id: string;
  gateway_invoice_id?: string | null;
  user_id: string;
  plan_tier: Exclude<SubscriptionTier, 'free'> | 'boost' | 'card_style';
  payment_type?: 'subscription' | 'project_boost' | 'card_style';
  project_id?: string | null;
  amount_idr: number;
  final_amount_idr?: number | null;
  currency?: string;
  payment_method?: string;
  payment_url?: string | null;
  qr_string?: string | null;
  status: PaymentStatus;
  expires_at?: string | null;
  customer_consent_at?: string;
  metadata?: Record<string, unknown> | null;
  raw_webhook_payload?: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export type CompetitionMajorDivision =
  | 'IT & Tech'
  | 'Business & Management (IBM)'
  | 'Design & Creative (VCD)'
  | 'Communication & Media'
  | 'Research & Academic';

export type CompetitionTrustTier = 'verified' | 'community';

export interface CompetitionRundownItem {
  stage: string;
  date: string;
}

export interface CompetitionMeta {
  major_division: CompetitionMajorDivision;
  sub_track: string;
  trust_tier: CompetitionTrustTier;
  trust_reason: string;
  prize_pool: string;
  registration_fee: string;
  team_capacity: string;
  location_label: string;
  near_uc?: boolean;
  rundown: CompetitionRundownItem[];
  registration_url?: string;
  organizer_name: string;
  contact?: string;
  keywords: string[];
}

export interface Project {
  id: string;
  creator_id: string;
  university_id?: string;
  university?: University;
  title: string;
  description: string;
  category: ProjectCategory;
  status: ProjectStatus;
  is_cross_campus?: boolean;
  application_deadline?: string;
  time_commitment?: string;
  team_size?: number;
  filled_roles_count?: number;
  cover_seed?: string;
  banner_url?: string | null;
  poster_url?: string | null;
  cta_label?: string | null;
  cta_url?: string | null;
  competition_meta?: CompetitionMeta | null;
  owner_tier?: SubscriptionTier;
  is_pro_highlighted?: boolean;
  is_boosted?: boolean;
  boosted_until?: string | null;
  boost_count?: number;
  is_official?: boolean;
  official_label?: string | null;
  is_pinned?: boolean;
  card_theme?: string | null;
  card_effects?: string[] | null;
  required_applicant_fields?: ApplicationRequirementKey[] | null;
  created_at: string;
  creator?: Profile;
}

export interface RoleNeeded {
  id: string;
  project_id: string;
  role_title: string;
  required_skills: string[];
  status: RoleStatus;
  open_slots?: number;
  created_at: string;
}

export interface Application {
  id: string;
  role_id: string;
  applicant_id: string;
  message: string;
  status: ApplicationStatus;
  applicant_tier?: SubscriptionTier;
  created_at: string;
  updated_at?: string;
}

export interface Invitation {
  id: string;
  project_id: string;
  role_id: string;
  candidate_id: string;
  inviter_id: string;
  custom_message?: string;
  status: InvitationStatus;
  created_at: string;
  project?: Project;
  role?: RoleNeeded;
  candidate?: Profile;
  inviter?: Profile;
}

export interface ProjectWithRoles extends Project {
  roles: RoleNeeded[];
}

export interface ApplicationWithDetails extends Application {
  role?: RoleNeeded;
  project?: Project;
  applicant?: Profile;
}

export interface ApplicationMessage {
  id: string;
  application_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  sender?: Profile;
}

export type ChatMessageType = 'text' | 'system' | 'attachment';

export type ChatReportReason =
  | 'scam_phishing'
  | 'harassment'
  | 'spam'
  | 'unpaid_misleading_scope';

export type OptimisticDeliveryState = 'sending' | 'sent' | 'seen' | 'failed';

export interface ChatAttachmentMeta {
  path: string;
  name: string;
  mime: string;
  size: number;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  application_id?: string | null;
  sender_id: string | null;
  message_type: ChatMessageType;
  content: string;
  attachment_path?: string | null;
  attachment_name?: string | null;
  attachment_mime?: string | null;
  attachment_size?: number | null;
  metadata?: Record<string, unknown>;
  created_at: string;
  sender?: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'college_email'> | null;
  /** Client-only optimistic UI metadata */
  client_temp_id?: string;
  delivery_state?: OptimisticDeliveryState;
  error_message?: string;
}

export interface ConversationParticipant {
  conversation_id: string;
  user_id: string;
  role: 'owner' | 'applicant' | 'member';
  is_active: boolean;
  last_read_at?: string | null;
  joined_at: string;
  profile?: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'major' | 'university_id' | 'whatsapp_number'> | null;
}

export interface ConversationThreadSummary {
  id: string;
  application_id: string | null;
  project_id: string | null;
  role_id: string | null;
  last_message_at: string | null;
  last_message_preview: string | null;
  created_at: string;
  updated_at: string;
  unread_count: number;
  my_last_read_at: string | null;
  other_last_read_at: string | null;
  is_owner: boolean;
  is_blocked: boolean;
  blocked_by_me: boolean;
  other_participant: Pick<
    Profile,
    'id' | 'full_name' | 'avatar_url' | 'major' | 'whatsapp_number' | 'college_email'
  > | null;
  project: Pick<Project, 'id' | 'title' | 'creator_id' | 'status' | 'university_id'> & {
    university?: Pick<University, 'id' | 'name' | 'short_name'> | null;
  } | null;
  role: Pick<RoleNeeded, 'id' | 'role_title' | 'status'> | null;
  application: Pick<Application, 'id' | 'applicant_id' | 'status' | 'message' | 'created_at' | 'updated_at'> | null;
}

export interface ChatReport {
  id: string;
  conversation_id: string;
  message_id?: string | null;
  reporter_id: string;
  reported_user_id?: string | null;
  reason: ChatReportReason;
  details?: string | null;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  created_at: string;
}

export interface BlockedUser {
  id: string;
  blocker_id: string;
  blocked_id: string;
  reason?: string | null;
  created_at: string;
}

export interface AdminAuditLog {
  id: string;
  admin_id: string;
  conversation_id: string;
  report_id?: string | null;
  action: string;
  accessed_at: string;
}

export interface SmartMatchResult {
  scorePercentage: number;
  matchedCount: number;
  totalCount: number;
  matchedSkills: string[];
  missingSkills: string[];
  matchLevel: 'perfect' | 'strong' | 'moderate' | 'low' | 'none';
  majorBonus?: boolean;
  recommendationReason?: string;
}
