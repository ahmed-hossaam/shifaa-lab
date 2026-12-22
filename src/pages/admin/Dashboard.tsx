import { Link } from "react-router-dom";
import {
  Beaker,
  CalendarCheck2,
  ClipboardList,
  FlaskConical,
  Mail,
  MapPin,
  Users,
} from "lucide-react";
import { api } from "../../utils/api";
import { formatDate, formatNumber } from "../../utils/format";
import { StatusBadge } from "../../components/ui";
import type { DashboardStats } from "../../types";
import { AdminPanel, PanelState, useResource } from "./shared";

export default function Dashboard() {
  const { data, loading, error, reload } = useResource<DashboardStats>(
    () => api<DashboardStats>("/api/admin/dashboard"),
    [],
  );

  const cards = data
    ? [
        { label: "حجوزات", value: data.bookings, icon: CalendarCheck2, to: "/admin/bookings" },
        { label: "طلبات", value: data.orders, icon: ClipboardList, to: "/admin/orders" },
        { label: "عينات قيد العمل", value: data.pendingSamples, icon: Beaker, to: "/admin/samples" },
        { label: "نتائج بانتظار المراجعة", value: data.pendingResults, icon: FlaskConical, to: "/admin/results" },
        { label: "مرضى", value: data.patients, icon: Users, to: "/admin/patients" },
        { label: "رسائل جديدة", value: data.newMessages, icon: Mail, to: "/admin/messages" },
      ]
    : [];

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>نظرة عامة</h1>
          <p>ملخص الحجوزات والطلبات والنتائج في المعمل.</p>
        </div>
      </div>

      <PanelState loading={loading} error={error} empty={false} emptyTitle="" emptyText="" onRetry={reload}>
        {data && (
          <>
            <div className="metric-grid">
              {cards.map((card) => {
                const Icon = card.icon;
                return (
                  <Link to={card.to} className="metric-card" key={card.label}>
                    <span className="metric-top">
                      <span className="metric-icon">
                        <Icon size={17} aria-hidden="true" />
                      </span>
                      <small>{card.label}</small>
                    </span>
                    <b>{formatNumber(card.value)}</b>
                  </Link>
                );
              })}
            </div>

            <div className="admin-summary-row">
              <span>
                <MapPin size={15} aria-hidden="true" /> {formatNumber(data.branches)} فرع نشط
              </span>
              <span>
                <FlaskConical size={15} aria-hidden="true" /> {formatNumber(data.tests)} تحليل متاح
              </span>
              <span>
                <Beaker size={15} aria-hidden="true" /> {formatNumber(data.approvedResults)} نتيجة معتمدة
              </span>
            </div>

            <AdminPanel
              title="أحدث الحجوزات"
              subtitle="آخر الطلبات الواردة من الموقع"
              actions={
                <Link className="text-link" to="/admin/bookings">
                  عرض الكل
                </Link>
              }
            >
              {data.recentBookings.length === 0 ? (
                <div className="table-empty">
                  <b>لا توجد حجوزات بعد</b>
                  <span>ستظهر هنا الحجوزات الجديدة فور وصولها.</span>
                </div>
              ) : (
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>رقم الحجز</th>
                        <th>المريض</th>
                        <th>الفرع</th>
                        <th>موعد الزيارة</th>
                        <th>الحالة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentBookings.map((booking) => (
                        <tr key={booking.id}>
                          <td dir="ltr">{booking.reference}</td>
                          <td>{booking.patientName}</td>
                          <td>{booking.branch?.name || "—"}</td>
                          <td>{formatDate(booking.date)}</td>
                          <td>
                            <StatusBadge status={booking.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </AdminPanel>
          </>
        )}
      </PanelState>
    </div>
  );
}
