/** Field rules shared by the forms. Each returns an error message, or null when the value is fine. */
export const checkEmail = (v: string) => {
  const s = v.trim();
  if (!s) return "Email is required";
  return /^\S+@\S+\.\S+$/.test(s) ? null : "Enter a valid email address, like name@example.com";
};
export const checkPassword = (v: string) => (v ? (v.length < 8 ? "Use at least 8 characters" : null) : "Password is required");
export const checkRequired = (label: string) => (v: string) => (v.trim() ? null : `${label} is required`);
/** Optional field: only checked once something is typed. */
export const checkPhone = (v: string) => (!v.trim() || /^\+?[1-9]\d{7,14}$/.test(v.trim()) ? null : "Use international format, e.g. +919876543210");

/** Moves focus to the first field marked invalid (call right after setting errors). */
export const focusFirstInvalid = () => setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 30);
export const checkPhoneRequired = (v: string) => (v.trim() ? checkPhone(v) : "Phone number is required");
export const checkOtp = (label: string) => (v: string) => (/^\d{6}$/.test(v.trim()) ? null : `Enter the 6-digit ${label} code`);
