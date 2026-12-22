import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, FlaskConical, Loader2, RefreshCw, SearchX } from "lucide-react";
import { statusLabel } from "../utils/format";

export function Brand({
  subtitle = "رعاية أقرب إليك",
  compact = false,
}: {
  subtitle?: string;
  compact?: boolean;
}) {
  return (
    <Link to="/" className="brand">
      <span className="brandmark" aria-hidden="true">
        <img src="/shifaa-symbol.svg" alt="" width={24} height={24} />
      </span>
      <span>
        <b>شفاء لاب</b>
        {!compact && <small>{subtitle}</small>}
      </span>
    </Link>
  );
}

export function PageIntro({
  eyebrow,
  title,
  text,
  children,
}: {
  eyebrow?: string;
  title: string;
  text?: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-intro">
      <div className="container">
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {text && <p>{text}</p>}
        {children}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  text,
  variant = "default",
  action,
}: {
  title: string;
  text: string;
  variant?: "default" | "search" | "error";
  action?: ReactNode;
}) {
  const Icon = variant === "search" ? SearchX : variant === "error" ? AlertCircle : FlaskConical;
  return (
    <div className={`empty-state ${variant === "error" ? "empty-error" : ""}`} role={variant === "error" ? "alert" : undefined}>
      <Icon aria-hidden="true" />
      <b>{title}</b>
      <span>{text}</span>
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <EmptyState
      variant="error"
      title="تعذر تحميل البيانات"
      text={message}
      action={
        <button type="button" className="button button-small" onClick={onRetry}>
          <RefreshCw size={15} aria-hidden="true" /> إعادة المحاولة
        </button>
      }
    />
  );
}

export function LoadingState({ label = "جارٍ تحميل البيانات..." }: { label?: string }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <Loader2 className="spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function InlineNotice({
  tone = "info",
  children,
}: {
  tone?: "info" | "success" | "error";
  children: ReactNode;
}) {
  const Icon = tone === "success" ? CheckCircle2 : tone === "error" ? AlertCircle : FlaskConical;
  return (
    <div className={`inline-notice ${tone}`} role={tone === "error" ? "alert" : "status"}>
      <Icon size={17} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

const statusTone: Record<string, string> = {
  NEW: "amber",
  UNDER_REVIEW: "amber",
  CONFIRMED: "blue",
  COMPLETED: "green",
  CANCELLED: "gray",
  CREATED: "amber",
  SAMPLE_PENDING: "amber",
  IN_PROCESS: "blue",
  RESULTS_READY: "blue",
  APPROVED: "green",
  RELEASED: "green",
  DRAFT: "gray",
  PENDING_REVIEW: "amber",
  REJECTED: "red",
  REGISTERED: "amber",
  COLLECTED: "blue",
  RECEIVED: "blue",
  PROCESSING: "blue",
  RECOLLECTION_REQUIRED: "red",
  NEW_MESSAGE: "blue",
  READ: "gray",
  DONE: "green",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`status ${statusTone[status] || "gray"}`}>
      <i aria-hidden="true" />
      {statusLabel(status)}
    </span>
  );
}

export function Field({
  label,
  error,
  hint,
  requiredMark,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  requiredMark?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={`field ${error ? "field-invalid" : ""}`}>
      <span className="field-label">
        {label}
        {requiredMark && <em aria-hidden="true"> *</em>}
      </span>
      {children}
      {hint && !error && <small className="field-hint">{hint}</small>}
      {error && (
        <small className="field-error" role="alert">
          {error}
        </small>
      )}
    </label>
  );
}
