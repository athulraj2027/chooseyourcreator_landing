import type { User } from "./types";

/**
 * What the account still has to confirm. The email is confirmed before the account exists (the code
 * at signup, or Google), so only the phone is left: the user enters their number, then confirms it.
 */
export function needsVerification(user: User | null | undefined) {
  return Boolean(user && !user.phoneVerifiedAt);
}
