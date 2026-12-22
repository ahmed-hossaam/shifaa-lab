import { useMemo, useState } from "react";
import { CalendarDays, Phone, Search } from "lucide-react";
import { api } from "../../utils/api";
import { formatDate, formatDateTime, formatPrice, statusLabel } from "../../utils/format";
import { InlineNotice, StatusBadge } from "../../components/ui";
import type { Booking } from "../../types";
import {
  AdminPanel,
  BOOKING_STATUSES,
  PanelState,
  TableTools,
  useResource,
} from "./shared";

export default function Bookings() {
  const { data, setData, loading, error, reload } = useResource<Booking[]>(
    () => api<Booking[]>("/api/admin/bookings"),
    [],
  );
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  const [openId, setOpenId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (data || []).filter((booking) => {
      const matchesStatus = status === "ALL" || booking.status === status;
      const matchesQuery =
        !term ||
        booking.reference.toLowerCase().includes(term) ||
        booking.patientName.toLowerCase().includes(term) ||
        booking.phone.includes(term);
      return matchesStatus && matchesQuery;
    });
  }, [data, query, status]);

  async function changeStatus(booking: Booking, next: string) {
    setBusyId(booking.id);
    setNotice("");
    try {
      const updated = await api<Booking>(`/api/admin/bookings/${booking.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: next }),
      });
      setData((current) =>
        current ? current.map((item) => (item.id === booking.id ? { ...item, ...updated } : item)) : current,
      );
      setNotice(`تم تحديث حالة ${booking.reference} إلى «${statusLabel(next)}».`);
    } catch (requestError) {
      setNotice(requestError instanceof Error ? requestError.message : "تعذر تحديث الحالة.");
    } finally {
      setBusyId(null);
    }
  }

  async function convert(booking: Booking) {
    setBusyId(booking.id);
    setNotice("");
    try {
      await api(`/api/admin/bookings/${booking.id}/convert-order`, { method: "POST" });
      setNotice(`تم تحويل الحجز ${booking.reference} إلى طلب مخبري.`);
      await reload();
    } catch (requestError) {
      setNotice(requestError instanceof Error ? requestError.message : "تعذر تحويل الحجز.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>الحجوزات</h1>
          <p>راجع طلبات الحجز، أكّدها، وحوّلها إلى طلبات مخبرية.</p>
        </div>
      </div>

      {notice && <InlineNotice tone={notice.includes("تعذر") ? "error" : "success"}>{notice}</InlineNotice>}

      <AdminPanel
        title="كل الحجوزات"
        subtitle={`${rows.length} من ${data?.length || 0} حجز`}
        actions={
          <TableTools>
            <label className="searchbox">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="ابحث بالرقم أو الاسم أو الهاتف"
                aria-label="ابحث في الحجوزات"
              />
            </label>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              aria-label="تصفية حسب الحالة"
            >
              <option value="ALL">كل الحالات</option>
              {BOOKING_STATUSES.map((value) => (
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
          emptyTitle={data?.length ? "لا توجد نتائج مطابقة" : "لا توجد حجوزات بعد"}
          emptyText={data?.length ? "جرّب تغيير البحث أو الحالة." : "ستظهر هنا الحجوزات الواردة من الموقع."}
          onRetry={reload}
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>رقم الحجز</th>
                  <th>المريض</th>
                  <th>الفرع</th>
                  <th>الموعد</th>
                  <th>الاختيارات</th>
                  <th>الحالة</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((booking) => (
                  <tr key={booking.id}>
                    <td>
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => setOpenId(openId === booking.id ? null : booking.id)}
                        aria-expanded={openId === booking.id}
                      >
                        <span dir="ltr">{booking.reference}</span>
                      </button>
                      <small className="cell-sub">{formatDateTime(booking.createdAt)}</small>
                    </td>
                    <td>
                      {booking.patientName}
                      <small className="cell-sub" dir="ltr">
                        {booking.phone}
                      </small>
                    </td>
                    <td>{booking.branch?.name || "—"}</td>
                    <td>
                      {formatDate(booking.date)}
                      <small className="cell-sub">{booking.timeSlot}</small>
                    </td>
                    <td>
                      {(booking.items || []).length}
                      <small className="cell-sub">
                        {formatPrice((booking.items || []).reduce((sum, item) => sum + item.price, 0))} جنيه
                      </small>
                    </td>
                    <td>
                      <StatusBadge status={booking.status} />
                    </td>
                    <td>
                      <div className="row-actions">
                        <select
                          value={booking.status}
                          disabled={busyId === booking.id}
                          aria-label={`حالة الحجز ${booking.reference}`}
                          onChange={(event) => void changeStatus(booking, event.target.value)}
                        >
                          {BOOKING_STATUSES.map((value) => (
                            <option key={value} value={value}>
                              {statusLabel(value)}
                            </option>
                          ))}
                        </select>
                        {!booking.order && (
                          <button
                            type="button"
                            className="button button-small button-outline"
                            disabled={busyId === booking.id}
                            onClick={() => void convert(booking)}
                          >
                            تحويل لطلب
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
                const booking = (data || []).find((item) => item.id === openId);
                if (!booking) return null;
                return (
                  <>
                    <h3>تفاصيل الحجز {booking.reference}</h3>
                    <dl className="detail-grid">
                      <div>
                        <dt>المريض</dt>
                        <dd>{booking.patientName}</dd>
                      </div>
                      <div>
                        <dt>الهاتف</dt>
                        <dd dir="ltr">
                          <Phone size={13} aria-hidden="true" /> {booking.phone}
                        </dd>
                      </div>
                      <div>
                        <dt>البريد</dt>
                        <dd dir="ltr">{booking.email || "—"}</dd>
                      </div>
                      <div>
                        <dt>الفرع</dt>
                        <dd>
                          {booking.branch?.name || "—"} — {booking.branch?.address || ""}
                        </dd>
                      </div>
                      <div>
                        <dt>الموعد</dt>
                        <dd>
                          <CalendarDays size={13} aria-hidden="true" /> {formatDate(booking.date)} · {booking.timeSlot}
                        </dd>
                      </div>
                      <div>
                        <dt>الطلب المخبري</dt>
                        <dd dir="ltr">{booking.order?.orderNumber || "لم يُنشأ بعد"}</dd>
                      </div>
                    </dl>
                    <p className="detail-list-title">الاختيارات</p>
                    <ul className="detail-list">
                      {(booking.items || []).map((item, index) => (
                        <li key={item.id || index}>
                          <span>{item.name}</span>
                          <span>{formatPrice(item.price)} جنيه</span>
                        </li>
                      ))}
                    </ul>
                    {booking.notes && <p className="detail-note">ملاحظات: {booking.notes}</p>}
                  </>
                );
              })()}
            </div>
          )}
        </PanelState>
      </AdminPanel>
    </div>
  );
}
