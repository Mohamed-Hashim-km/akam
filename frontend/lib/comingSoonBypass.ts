export const COMING_SOON_BYPASS_EMAILS: readonly string[] = [
  "developer.megamind@gmail.com",
  "oconer1246@gmail.com",
  "hashimhx3@gmail.com",
  "dummy3@example.test"
];

export const COMING_SOON_BYPASS_ROLES: readonly string[] = [
  "EDITOR",
  "ADMIN",
  "MODERATOR",
];

const BYPASS_EMAIL_SET = new Set(
  COMING_SOON_BYPASS_EMAILS.map((email) => email.trim().toLowerCase()),
);

const BYPASS_ROLE_SET = new Set(
  COMING_SOON_BYPASS_ROLES.map((role) => role.trim().toUpperCase()),
);

export function isComingSoonBypassEmail(email?: string | null): boolean {
  if (!email) return false;
  return BYPASS_EMAIL_SET.has(email.trim().toLowerCase());
}

export function isComingSoonBypassRole(role?: string | null): boolean {
  if (!role) return false;
  return BYPASS_ROLE_SET.has(role.trim().toUpperCase());
}

export function isComingSoonBypassUser(
  user?: { email?: string | null; role?: string | null } | null,
): boolean {
  if (!user) return false;
  return isComingSoonBypassEmail(user.email) || isComingSoonBypassRole(user.role);
}
