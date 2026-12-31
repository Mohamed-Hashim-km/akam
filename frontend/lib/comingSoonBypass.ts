export const COMING_SOON_BYPASS_EMAILS: readonly string[] = [
  "developer.megamind@gmail.com",
  "oconer1246@gmail.com",
];

const BYPASS_EMAIL_SET = new Set(
  COMING_SOON_BYPASS_EMAILS.map((email) => email.trim().toLowerCase()),
);

export function isComingSoonBypassEmail(email?: string | null): boolean {
  if (!email) return false;
  return BYPASS_EMAIL_SET.has(email.trim().toLowerCase());
}
