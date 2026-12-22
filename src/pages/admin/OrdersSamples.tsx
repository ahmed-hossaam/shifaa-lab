import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { api } from "../../utils/api";
import { formatDateTime, formatPrice, statusLabel } from "../../utils/format";
import { Field, InlineNotice, StatusBadge } from "../../components/ui";
import type { LabOrder, Sample } from "../../types";
import {
  AdminPanel,
  Modal,
  ORDER_STATUSES,
  PanelState,
  SAMPLE_STATUSES,
  TableTools,
  useResource,
} from "./shared";

export function Orders() {
  const { data, setData, loading, error, reload } = useResource<LabOrder[]>(
    () => api<LabOrder[]>("/api/admin/orders"),
    [],
  );
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [sampleFor, setSampleFor] = useState<LabOrder | null>(null);
  const [specimen, setSpecimen] = useState("دم");
  const [sampleNotes, setSampleNotes] = useState("");
  const [sampleError, setSampleError] = useState("");

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (data || []).filter((order) => {
      const matchesStatus = status === "ALL" || order.status === status;
      const matchesQuery =
        !term ||
        order.orderNumber.toLowerCase().includes(term) ||
        (order.patient?.name || "").toLowerCase().includes(term) ||
        (order.patient?.phone || "").includes(term);
      return matchesStatus && matchesQuery;
    });
  }, [data, query, status]);

  async function changeStatus(order: LabOrder, next: string) {
    setBusyId(order.id);
    setNotice("");
    try {
      const updated = await api<LabOrder>(`/api/admin/orders/${order.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: next }),
      });
      setData((current) =>
        current ? current.map((item) => (item.id === order.id ? { ...item, ...updated } : item)) : current,
      );
      setNotice(`تم تحديث حالة الطلب ${order.orderNumber} إلى «${statusLabel(next)}».`);
    } catch (requestError) {
      setNotice(requestError instanceof Error ? requestError.message : "تعذر تحديث الحالة.");
    } finally {
      setBusyId(null);
    }
  }

  async function createSample() {
    if (!sampleFor) return;
    if (!specimen.trim()) {
      setSampleError("اكتب نوع العينة.");
      return;
    }
    setBusyId(sampleFor.id);
    setSampleError("");
    try {
      await api("/api/admin/samples", {
        method: "POST",
        body: JSON.stringify({
          orderId: sampleFor.id,
          specimenType: specimen.trim(),
          notes: sampleNotes.trim() || undefined,
        }),
      });
      setSampleFor(null);
      setSpecimen("دم");
      setSampleNotes("");
      setNotice("تم تسجيل العينة وربطها بالطلب.");
      await reload();
    } catch (requestError) {
      setSampleError(requestError instanceof Error ? requestError.message : "تعذر تسجيل العينة.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>الطلبات المخبرية</h1>
          <p>تابع الطلبات الناتجة عن الحجوزات وسجّل العينات.</p>
        </div>
      </div>

      {notice && <InlineNotice tone={notice.includes("تعذر") ? "error" : "success"}>{notice}</InlineNotice>}

      <AdminPanel
        title="كل الطلبات"
        subtitle={`${rows.length} من ${data?.length || 0} طلب`}
        actions={
          <TableTools>
            <label className="searchbox">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="ابحث برقم الطلب أو المريض"
                aria-label="ابحث في الطلبات"
              />
            </label>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              aria-label="تصفية حسب الحالة"
            >
              <option value="ALL">كل الحالات</option>
              {ORDER_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {statusLabel(value)}
                </option>
              ))}
            </select>
          </TableTools>
        }
      >
        <PanelState
          loading={loading}
          error={error}
          empty={rows.length === 0}
          emptyTitle={data?.length ? "لا توجد نتائج مطابقة" : "لا توجد طلبات بعد"}
          emptyText={
            data?.length
              ? "جرّب تغيير البحث أو الحالة."
              : "حوّل حجزًا مؤكدًا من صفحة الحجوزات ليظهر هنا."
          }
          onRetry={reload}
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>رقم الطلب</th>
                  <th>المريض</th>
                  <th>الفرع</th>
                  <th>التحاليل</th>
                  <th>العينات</th>
                  <th>الحالة</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <span dir="ltr">{order.orderNumber}</span>
                      <small className="cell-sub">{formatDateTime(order.createdAt)}</small>
                    </td>
                    <td>
                      {order.patient?.name || "—"}
                      <small className="cell-sub" dir="ltr">
                        {order.patient?.phone || ""}
                      </small>
                    </td>
                    <td>{order.branch?.name || "—"}</td>
                    <td>
                      {order.items.length}
                      <small className="cell-sub">
                        {formatPrice(order.items.reduce((sum, item) => sum + item.price, 0))} جنيه
                      </small>
                    </td>
                    <td>{order.samples?.length || 0}</td>
                    <td>
                      <StatusBadge status={order.status} />
                    </td>
                    <td>
                      <div className="row-actions">
                        <select
                          value={order.status}
                          disabled={busyId === order.id}
                          aria-label={`حالة الطلب ${order.orderNumber}`}
                          onChange={(event) => void changeStatus(order, event.target.value)}
                        >
                          {ORDER_STATUSES.map((value) => (
                            <option key={value} value={value}>
                              {statusLabel(value)}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="button button-small button-outline"
                          onClick={() => {
                            setSampleFor(order);
                            setSampleError("");
                          }}
                        >
                          تسجيل عينة
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </PanelState>
      </AdminPanel>

      {sampleFor && (
        <Modal
          title={`تسجيل عينة للطلب ${sampleFor.orderNumber}`}
          onClose={() => setSampleFor(null)}
          footer={
            <div className="button-row">
              <button
                type="button"
                className="button"
                disabled={busyId === sampleFor.id}
                onClick={() => void createSample()}
              >
                {busyId === sampleFor.id ? "جارٍ الحفظ..." : "حفظ العينة"}
              </button>
              <button type="button" className="button button-light" onClick={() => setSampleFor(null)}>
                إلغاء
              </button>
            </div>
          }
        >
          <Field label="نوع العينة" requiredMark error={sampleError}>
            <input
              value={specimen}
              onChange={(event) => {
                setSpecimen(event.target.value);
                setSampleError("");
              }}
              placeholder="مثال: دم"
            />
          </Field>
          <Field label="ملاحظات" hint="اختياري">
            <textarea
              rows={3}
              value={sampleNotes}
              onChange={(event) => setSampleNotes(event.target.value)}
              placeholder="أي تفاصيل تخص العينة"
            />
          </Field>
        </Modal>
      )}
    </div>
  );
}

export function Samples() {
  const { data, setData, loading, error, reload } = useResource<Sample[]>(
    () => api<Sample[]>("/api/admin/samples"),
    [],
  );
  const [status, setStatus] = useState("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const rows = (data || []).filter((sample) => status === "ALL" || sample.status === status);

  async function changeStatus(sample: Sample, next: string) {
    setBusyId(sample.id);
    setNotice("");
    try {
      const updated = await api<Sample>(`/api/admin/samples/${sample.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: next }),
      });
      setData((current) =>
        current ? current.map((item) => (item.id === sample.id ? { ...item, ...updated } : item)) : current,
      );
      setNotice(`تم تحديث حالة العينة ${sample.sampleCode} إلى «${statusLabel(next)}».`);
    } catch (requestError) {
      setNotice(requestError instanceof Error ? requestError.message : "تعذر تحديث الحالة.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>العينات</h1>
          <p>سجّل حالة كل عينة من الاستلام حتى اكتمال التحليل.</p>
        </div>
      </div>

      {notice && <InlineNotice tone={notice.includes("تعذر") ? "error" : "success"}>{notice}</InlineNotice>}

      <AdminPanel
        title="كل العينات"
        subtitle={`${rows.length} من ${data?.length || 0} عينة`}
        actions={
          <TableTools>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              aria-label="تصفية حسب الحالة"
            >
              <option value="ALL">كل الحالات</option>
              {SAMPLE_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {statusLabel(value)}
                </option>
              ))}
            </select>
          </TableTools>
        }
      >
        <PanelState
          loading={loading}
          error={error}
          empty={rows.length === 0}
          emptyTitle={data?.length ? "لا توجد نتائج مطابقة" : "لا توجد عينات بعد"}
          emptyText={
            data?.length
              ? "جرّب تغيير الحالة."
              : "سجّل عينة من صفحة الطلبات ليظهر تتبعها هنا."
          }
          onRetry={reload}
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>رقم العينة</th>
                  <th>نوع العينة</th>
                  <th>الطلب</th>
                  <th>المريض</th>
                  <th>الفرع</th>
                  <th>الحالة</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((sample) => (
                  <tr key={sample.id}>
                    <td>
                      <span dir="ltr">{sample.sampleCode}</span>
                      <small className="cell-sub">{formatDateTime(sample.createdAt)}</small>
                    </td>
                    <td>{sample.specimenType}</td>
                    <td dir="ltr">{sample.order?.orderNumber || "—"}</td>
                    <td>{sample.order?.patient?.name || "—"}</td>
                    <td>{sample.order?.branch?.name || "—"}</td>
                    <td>
                      <StatusBadge status={sample.status} />
                    </td>
                    <td>
                      <select
                        value={sample.status}
                        disabled={busyId === sample.id}
                        aria-label={`حالة العينة ${sample.sampleCode}`}
                        onChange={(event) => void changeStatus(sample, event.target.value)}
                      >
                        {SAMPLE_STATUSES.map((value) => (
                          <option key={value} value={value}>
                            {statusLabel(value)}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </PanelState>
      </AdminPanel>
    </div>
  );
}
