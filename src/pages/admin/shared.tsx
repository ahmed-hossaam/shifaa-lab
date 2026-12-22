import { useCallback, useEffect, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { InlineNotice, LoadingState } from "../../components/ui";

export function useResource<T>(loader: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // The caller supplies the dependency list for its loader.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await loader());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "تعذر تحميل البيانات.");
    } finally {
      setLoading(false);
    }
  }, deps);

  useEffect(() => {
    void run();
  }, [run]);

  return { data, setData, loading, error, reload: run };
}

export function AdminPanel({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="panel table-panel">
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function PanelState({
  loading,
  error,
  empty,
  emptyTitle,
  emptyText,
  onRetry,
  children,
}: {
  loading: boolean;
  error: string;
  empty: boolean;
  emptyTitle: string;
  emptyText: string;
  onRetry: () => void;
  children: ReactNode;
}) {
  if (loading) return <LoadingState label="جارٍ تحميل البيانات..." />;
  if (error) {
    return (
      <InlineNotice tone="error">
        {error}{" "}
        <button type="button" className="text-link" onClick={onRetry}>
          إعادة المحاولة
        </button>
      </InlineNotice>
    );
  }
  if (empty) {
    return (
      <div className="table-empty">
        <b>{emptyTitle}</b>
        <span>{emptyText}</span>
      </div>
    );
  }
  return <>{children}</>;
}

export function TableTools({ children }: { children: ReactNode }) {
  return <div className="table-tools">{children}</div>;
}

export const BOOKING_STATUSES = ["NEW", "UNDER_REVIEW", "CONFIRMED", "COMPLETED", "CANCELLED"];
export const ORDER_STATUSES = [
  "CREATED",
  "SAMPLE_PENDING",
  "IN_PROCESS",
  "RESULTS_READY",
  "APPROVED",
  "RELEASED",
  "CANCELLED",
];
export const SAMPLE_STATUSES = [
  "REGISTERED",
  "COLLECTED",
  "RECEIVED",
  "PROCESSING",
  "COMPLETED",
  "REJECTED",
  "RECOLLECTION_REQUIRED",
];

export function canManage(role: string, allowed: string[]) {
  return allowed.includes(role);
}

export function Modal({
  title,
  onClose,
  children,
  footer,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className={`modal ${wide ? "modal-wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="iconbutton" aria-label="إغلاق" onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/** A destructive action that needs one extra click to confirm. */
export function DeleteButton({
  label = "حذف",
  confirmLabel = "تأكيد الحذف؟",
  onConfirm,
  disabled,
}: {
  label?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  disabled?: boolean;
}) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), 4000);
    return () => window.clearTimeout(timer);
  }, [armed]);

  return (
    <button
      type="button"
      className={`button button-small ${armed ? "button-danger" : "button-light"}`}
      disabled={disabled}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
        }
      }}
    >
      {armed ? confirmLabel : label}
    </button>
  );
}
