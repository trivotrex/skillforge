const DEFAULT_ADMIN_EMAILS = ['na.bonafena@gmail.com'] as const;

function parseAdminList(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

export const ADMIN_EMAILS: readonly string[] = Array.from(
  new Set([
    ...DEFAULT_ADMIN_EMAILS,
    ...parseAdminList(process.env.NEXT_PUBLIC_ADMIN_EMAILS),
    ...parseAdminList(typeof process !== 'undefined' ? process.env.ADMIN_EMAILS : undefined),
  ])
);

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
