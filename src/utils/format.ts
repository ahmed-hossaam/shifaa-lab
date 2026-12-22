/**
 * Formatting helpers for the whole app.
 *
 * The interface is Arabic-first, but numbers, prices and dates use Latin
 * digits everywhere so references, prices and phone numbers stay easy to
 * read and copy. `ar-EG-u-nu-latn` gives Egyptian Arabic month names while
 * keeping Latin numerals.
 */
const AR_LOCALE = "ar-EG-u-nu-latn";

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(AR_LOCALE, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(AR_LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

/** Latin digits, comma thousands separator: 1250 -> "1,250". */
export function formatNumber(value: number) {
  return new Intl.NumberFormat(AR_LOCALE, { maximumFractionDigits: 0 }).format(value);
}

export function formatPrice(value: number) {
  return formatNumber(value);
}

/** Status labels shared by the portal and the staff dashboard. */
export const STATUS_LABELS: Record<string, string> = {
  NEW: "جديد",
  UNDER_REVIEW: "قيد المراجعة",
  CONFIRMED: "مؤكد",
  COMPLETED: "مكتمل",
  CANCELLED: "ملغي",
  CREATED: "تم الإنشاء",
  SAMPLE_PENDING: "بانتظار العينة",
  IN_PROCESS: "قيد المعالجة",
  RESULTS_READY: "النتائج جاهزة",
  APPROVED: "معتمد",
  RELEASED: "مُصدر",
  DRAFT: "مسودة",
  PENDING_REVIEW: "بانتظار المراجعة",
  REJECTED: "مرفوض",
  REGISTERED: "مسجلة",
  COLLECTED: "تم الجمع",
  RECEIVED: "مستلمة",
  PROCESSING: "قيد المعالجة",
  RECOLLECTION_REQUIRED: "تتطلب إعادة جمع",
  READ: "مقروءة",
  DONE: "تم الرد",
  ADMIN: "مدير النظام",
  MANAGER: "مدير",
  RECEPTIONIST: "استقبال",
  TECHNICIAN: "فني مختبر",
  REVIEWER: "مراجع نتائج",
};

export function statusLabel(value: string) {
  return STATUS_LABELS[value] || value;
}
