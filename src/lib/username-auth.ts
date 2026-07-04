// Firebase Authentication only supports email/phone identifiers — there is no native
// "username" login. Staff accounts use a synthetic, invisible-to-the-user email built
// from their username so the existing email/password provider can be reused as-is.
// Usernames must be unique across the whole platform (Firebase enforces unique emails
// project-wide); Firebase's own "email already exists" error surfaces a username clash.
const STAFF_EMAIL_DOMAIN = 'staff.restauranthub.local';

const USERNAME_PATTERN = /^[a-z0-9_.]{3,30}$/;

export function isValidUsername(username: string): boolean {
  return USERNAME_PATTERN.test(username);
}

export function usernameToEmail(username: string): string {
  return `${username.trim().toLowerCase()}@${STAFF_EMAIL_DOMAIN}`;
}

// Login accepts either a real email (admin/owner accounts) or a username (staff
// accounts) in the same input field — an '@' distinguishes a literal email address
// from a bare username that needs conversion.
export function resolveLoginIdentifier(input: string): string {
  const trimmed = input.trim();
  return trimmed.includes('@') ? trimmed : usernameToEmail(trimmed);
}

// Reverses usernameToEmail for display purposes. Returns null for real email addresses
// (founding admin/owner accounts, which aren't username-based) so the UI can distinguish
// "username-based staff account" from "real email account".
export function emailToUsername(email: string): string | null {
  const suffix = `@${STAFF_EMAIL_DOMAIN}`;
  return email.endsWith(suffix) ? email.slice(0, -suffix.length) : null;
}
