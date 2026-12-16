import type { User } from "./types";

/**
 * What the account still has to confirm. The email is confirmed with a code sent at signup (Google
 * accounts arrive with it already verified). The phone is a separate step after that: the user
 * enters their number, then confirms it with a code.
 */
export function pendingVerification(user: User | null | undefined) {
  return {
    email: Boolean(user?.email && !user.emailVerifiedAt),
    phone: Boolean(user && !user.phoneVerifiedAt),
  };
}

export function needsVerification(user: User | null | undefined) {
  const p = pendingVerification(user);
  return p.email || p.phone;
}

/** Set right after signup (the server already sent the email code), so /verify does not ask for a new one at once. */
export const CODES_SENT_KEY = "cyc.verify.sent";
