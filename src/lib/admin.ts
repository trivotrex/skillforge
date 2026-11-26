export const ADMIN_EMAILS = ['na.bonafena@gmail.com'] as const;

/**
 * Returns true if the given email belongs to a platform super-admin.
 * Super-admins can edit any project, role, or profile, and receive all paid
 * features (Pro membership + Project Boosts) at Rp 0.
 */
export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return ADMIN_EMAILS.some((adminEmail) => adminEmail === normalized);
}
