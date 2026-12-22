import { useMemo, useState } from "react";
import { Download, FileText, Plus, Trash2, Upload } from "lucide-react";
import { api, downloadFile } from "../../utils/api";
import { formatDateTime, formatDate } from "../../utils/format";
import { Field, InlineNotice, StatusBadge } from "../../components/ui";
import type { LabOrder, LabResult } from "../../types";
import { AdminPanel, Modal, PanelState, useResource } from "./shared";

type ResultDraft = {
  orderId: string;
  notes: string;
  items: { testName: string; value: string; unit: string; referenceRange: string; flag: string }[];
};

const emptyItem = { testName: "", value: "", unit: "", referenceRange: "", flag: "" };

export default function Results() {
  const { data, loading, error, reload } = useResource<LabResult[]>(
    () => api<LabResult[]>("/api/admin/results"),
    [],
  );
  const orders = useResource<LabOrder[]>(() => api<LabOrder[]>("/api/admin/orders"), []);
  const [filter, setFilter] = useState("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState<ResultDraft | null>(null);
  const [draftError, setDraftError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const rows = useMemo(
    () => (data || []).filter((result) => filter === "ALL" || result.status === filter),
    [data, filter],
  );

  const ordersWithoutResult = useMemo(() => {
    const resultOrderIds = new Set((data || []).map((result) => result.order?.orderNumber));
    return (orders.data || []).filter((order) => !resultOrderIds.has(order.orderNumber));
  }, [orders.data, data]);

  async function run(id: string, action: () => Promise<unknown>, message: string) {
    setBusyId(id);
    setNotice("");
    try {
      await action();
      setNotice(message);
      await reload();
    } catch (requestError) {
      setNotice(requestError instanceof Error ? requestError.message : "تعذر تنفيذ الإجراء.");
    } finally {
      setBusyId(null);
    }
  }

  function startCreate() {
    setDraft({
      orderId: ordersWithoutResult[0]?.id || "",
      notes: "",
      items: [{ ...emptyItem }],
    });
    setDraftError("");
  }

  async function saveDraft() {
    if (!draft) return;
    if (!draft.orderId) {
      setDraftError("اختر الطلب المرتبط بالنتيجة.");
      return;
    }
    const items = draft.items.filter((item) => item.testName.trim() && item.value.trim());
    if (items.length === 0) {
      setDraftError("أضف بندًا واحدًا على الأقل باسم تحليل وقيمة.");
      return;
    }
    setBusyId("draft");
    setDraftError("");
    try {
      await api("/api/admin/results", {
        method: "POST",
        body: JSON.stringify({
          orderId: draft.orderId,
          notes: draft.notes.trim() || undefined,
          items: items.map((item) => ({
            testName: item.testName.trim(),
            value: item.value.trim(),
            unit: item.unit.trim() || undefined,
            referenceRange: item.referenceRange.trim() || undefined,
            flag: item.flag.trim() || undefined,
          })),
        }),
      });
      setDraft(null);
      setNotice("تم إنشاء مسودة النتيجة. راجعها ثم اعتمدها وأصدرها.");
      await reload();
    } catch (requestError) {
      setDraftError(requestError instanceof Error ? requestError.message : "تعذر حفظ النتيجة.");
    } finally {
      setBusyId(null);
    }
  }

  async function uploadReport(result: LabResult, file: File) {
    const formData = new FormData();
    formData.append("file", file);
    await run(
      result.id,
      () =>
        api(`/api/admin/results/${result.id}/report`, {
          method: "POST",
          body: formData,
        }),
      "تم رفع تقرير PDF.",
    );
  }

  async function downloadReport(result: LabResult) {
    try {
      await downloadFile(`/api/admin/results/${result.id}/report`, `${result.resultCode}.pdf`);
    } catch (requestError) {
      setNotice(requestError instanceof Error ? requestError.message : "تعذر تحميل التقرير.");
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>النتائج</h1>
          <p>أنشئ النتائج، اعتمدها، ثم أصدرها لبوابة المريض.</p>
        </div>
        <button type="button" className="button" onClick={startCreate} disabled={ordersWithoutResult.length === 0}>
          <Plus size={16} aria-hidden="true" /> نتيجة جديدة
        </button>
      </div>

      {notice && <InlineNotice tone={notice.includes("تعذر") ? "error" : "success"}>{notice}</InlineNotice>}

      <AdminPanel
        title="كل النتائج"
        subtitle={`${rows.length} من ${data?.length || 0} نتيجة`}
        actions={
          <select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="تصفية النتائج">
            <option value="ALL">كل الحالات</option>
            <option value="DRAFT">مسودة</option>
            <option value="PENDING_REVIEW">بانتظار المراجعة</option>
            <option value="APPROVED">معتمدة</option>
            <option value="RELEASED">مُصدرة</option>
            <option value="REJECTED">مرفوضة</option>
          </select>
        }
      >
        <PanelState
          loading={loading || orders.loading}
          error={error || orders.error}
          empty={rows.length === 0}
          emptyTitle={data?.length ? "لا توجد نتائج مطابقة" : "لا توجد نتائج بعد"}
          emptyText={
            data?.length
              ? "جرّب تغيير عامل التصفية."
              : ordersWithoutResult.length === 0
                ? "أنشئ طلبًا مخبريًا أولًا من صفحة الحجوزات."
                : "اضغط «نتيجة جديدة» لتسجيل أول نتيجة."
          }
          onRetry={reload}
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>كود النتيجة</th>
                  <th>الطلب</th>
                  <th>المريض</th>
                  <th>عدد البنود</th>
                  <th>الحالة</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((result) => (
                  <tr key={result.id}>
                    <td>
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => setOpenId(openId === result.id ? null : result.id)}
                        aria-expanded={openId === result.id}
                      >
                        <span dir="ltr">{result.resultCode}</span>
                      </button>
                      <small className="cell-sub">{formatDateTime(result.createdAt)}</small>
                    </td>
                    <td dir="ltr">{result.order?.orderNumber || "—"}</td>
                    <td>{result.patient?.name || "—"}</td>
                    <td>{result.items.length}</td>
                    <td>
                      <StatusBadge status={result.status} />
                    </td>
                    <td>
                      <div className="row-actions">
                        {result.status === "DRAFT" || result.status === "PENDING_REVIEW" ? (
                          <button
                            type="button"
                            className="button button-small button-outline"
                            disabled={busyId === result.id}
                            onClick={() =>
                              void run(
                                result.id,
                                () =>
                                  api(`/api/admin/results/${result.id}/approve`, { method: "POST" }),
                                `تم اعتماد النتيجة ${result.resultCode}.`,
                              )
                            }
                          >
                            اعتماد
                          </button>
                        ) : null}
                        {result.status === "APPROVED" ? (
                          <button
                            type="button"
                            className="button button-small"
                            disabled={busyId === result.id}
                            onClick={() =>
                              void run(
                                result.id,
                                () =>
                                  api(`/api/admin/results/${result.id}/release`, { method: "POST" }),
                                `تم إصدار النتيجة ${result.resultCode} لبوابة المريض.`,
                              )
                            }
                          >
                            إصدار للمريض
                          </button>
                        ) : null}
                        <label className="button button-small button-light upload-button">
                          <Upload size={14} aria-hidden="true" /> PDF
                          <input
                            type="file"
                            accept="application/pdf"
                            className="sr-only"
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              event.target.value = "";
                              if (file) void uploadReport(result, file);
                            }}
                          />
                        </label>
                        {result.reportFile && (
                          <button
                            type="button"
                            className="button button-small button-light"
                            onClick={() => void downloadReport(result)}
                          >
                            <Download size={14} aria-hidden="true" /> تحميل
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {openId && (
            <div className="inline-detail">
              {(() => {
                const result = (data || []).find((item) => item.id === openId);
                if (!result) return null;
                return (
                  <>
                    <h3>بنود النتيجة {result.resultCode}</h3>
                    <div className="table-scroll">
                      <table>
                        <thead>
                          <tr>
                            <th>التحليل</th>
                            <th>القيمة</th>
                            <th>الوحدة</th>
                            <th>المدى المرجعي</th>
                            <th>ملاحظة</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.items.map((item, index) => (
                            <tr key={index}>
                              <td>{item.testName}</td>
                              <td>{item.value}</td>
                              <td>{item.unit || "—"}</td>
                              <td>{item.referenceRange || "—"}</td>
                              <td>{item.flag || item.status || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {result.notes && <p className="detail-note">ملاحظات: {result.notes}</p>}
                    <p className="detail-note">
                      أُنشئت: {formatDate(result.createdAt)}
                      {result.releasedAt ? ` — صدرت: ${formatDate(result.releasedAt)}` : ""}
                    </p>
                  </>
                );
              })()}
            </div>
          )}
        </PanelState>
      </AdminPanel>

      {draft && (
        <Modal
          title="نتيجة جديدة"
          onClose={() => setDraft(null)}
          wide
          footer={
            <div className="button-row">
              <button type="button" className="button" disabled={busyId === "draft"} onClick={() => void saveDraft()}>
                {busyId === "draft" ? "جارٍ الحفظ..." : "حفظ المسودة"}
              </button>
              <button type="button" className="button button-light" onClick={() => setDraft(null)}>
                إلغاء
              </button>
            </div>
          }
        >
          {draftError && <InlineNotice tone="error">{draftError}</InlineNotice>}
          <Field label="الطلب المخبري" requiredMark>
            <select
              value={draft.orderId}
              onChange={(event) => setDraft({ ...draft, orderId: event.target.value })}
            >
              <option value="">اختر الطلب</option>
              {ordersWithoutResult.map((order) => (
                <option key={order.id} value={order.id}>
                  {order.orderNumber} — {order.patient?.name || ""}
                </option>
              ))}
            </select>
          </Field>

          <div className="result-items-editor">
            <div className="editor-head">
              <h3>بنود النتيجة</h3>
              <button
                type="button"
                className="button button-small button-light"
                onClick={() => setDraft({ ...draft, items: [...draft.items, { ...emptyItem }] })}
              >
                <Plus size={14} aria-hidden="true" /> بند
              </button>
            </div>
            {draft.items.map((item, index) => (
              <div className="editor-row" key={index}>
                <input
                  placeholder="اسم التحليل"
                  aria-label={`اسم التحليل ${index + 1}`}
                  value={item.testName}
                  onChange={(event) => {
                    const items = [...draft.items];
                    items[index] = { ...item, testName: event.target.value };
                    setDraft({ ...draft, items });
                  }}
                />
                <input
                  placeholder="القيمة"
                  aria-label={`القيمة ${index + 1}`}
                  value={item.value}
                  onChange={(event) => {
                    const items = [...draft.items];
                    items[index] = { ...item, value: event.target.value };
                    setDraft({ ...draft, items });
                  }}
                />
                <input
                  placeholder="الوحدة"
                  aria-label={`الوحدة ${index + 1}`}
                  value={item.unit}
                  onChange={(event) => {
                    const items = [...draft.items];
                    items[index] = { ...item, unit: event.target.value };
                    setDraft({ ...draft, items });
                  }}
                />
                <input
                  placeholder="المدى المرجعي"
                  aria-label={`المدى المرجعي ${index + 1}`}
                  value={item.referenceRange}
                  onChange={(event) => {
                    const items = [...draft.items];
                    items[index] = { ...item, referenceRange: event.target.value };
                    setDraft({ ...draft, items });
                  }}
                />
                <button
                  type="button"
                  className="iconbutton"
                  aria-label={`حذف البند ${index + 1}`}
                  onClick={() => setDraft({ ...draft, items: draft.items.filter((_, i) => i !== index) })}
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <Field label="ملاحظات" hint="اختياري">
            <textarea
              rows={3}
              value={draft.notes}
              onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
            />
          </Field>
        </Modal>
      )}
    </div>
  );
}
