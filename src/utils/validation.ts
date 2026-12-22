export const EGYPTIAN_MOBILE = /^01[0-9]{9}$/;

export function isValidEgyptianMobile(value: string) {
  return EGYPTIAN_MOBILE.test(value.trim());
}

export function isValidEmail(value: string) {
  if (!value.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function required(value: string) {
  return value.trim().length > 0;
}

export type FieldErrors = Record<string, string>;

export function firstError(errors: FieldErrors): string {
  return Object.values(errors)[0] || "";
}
