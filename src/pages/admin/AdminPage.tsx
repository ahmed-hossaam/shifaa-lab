import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import {
  Activity,
  Beaker,
  CalendarCheck2,
  ClipboardList,
  FileText,
  FlaskConical,
  LayoutDashboard,
  Mail,
  MapPin,
  Menu,
  Package,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { useData } from "../../context/DataContext";
import { Brand, Field, InlineNotice, LoadingState } from "../../components/ui";
import Dashboard from "./Dashboard";
import Bookings from "./Bookings";
import { Orders, Samples } from "./OrdersSamples";
import Results from "./Results";
import { Branches, Offers, Tests } from "./Catalog";
import { Audit, Messages, Patients, UsersAdmin } from "./People";

const navigation = [
  { label: "نظرة عامة", path: "/admin", icon: LayoutDashboard },
  { label: "الحجوزات", path: "/admin/bookings", icon: CalendarCheck2 },
  { label: "الطلبات", path: "/admin/orders", icon: ClipboardList },
  { label: "العينات", path: "/admin/samples", icon: Beaker },
  { label: "النتائج", path: "/admin/results", icon: FileText },
  { label: "التحاليل", path: "/admin/tests", icon: FlaskConical },
  { label: "الفروع", path: "/admin/branches", icon: MapPin },
  { label: "الباقات", path: "/admin/offers", icon: Package },
  { label: "المرضى", path: "/admin/patients", icon: Users },
  { label: "الرسائل", path: "/admin/messages", icon: Mail, roles: ["ADMIN", "MANAGER", "RECEPTIONIST"] },
  { label: "الموظفون", path: "/admin/users", icon: UserCog, roles: ["ADMIN"] },
  { label: "سجل التدقيق", path: "/admin/audit", icon: Activity, roles: ["ADMIN", "MANAGER"] },
];

export default function AdminPage() {
  const data = useData();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  if (!data.sessionReady) {
    return (
      <div className="admin-loading-page">
        <LoadingState label="جارٍ التحقق من الجلسة..." />
      </div>
    );
  }

  if (!data.staff) {
    return (
      <div className="admin-login">
        <form
          className="form-card"
          onSubmit={async (event) => {
            event.preventDefault();
            if (busy) return;
            setBusy(true);
            setLoginError("");
            try {
              await data.loginStaff(email.trim(), password);
            } catch (error) {
              setLoginError(error instanceof Error ? error.message : "تعذر تسجيل الدخول.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <Brand subtitle="لوحة إدارة المعمل" />
          <h1>دخول الموظفين</h1>
          <p>هذه المساحة مخصصة لفريق المعمل. استخدم بيانات الحساب التي زودك بها مدير النظام.</p>
          <Field label="البريد الإلكتروني" requiredMark>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              dir="ltr"
              required
            />
          </Field>
          <Field label="كلمة المرور" requiredMark>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </Field>
          {loginError && <InlineNotice tone="error">{loginError}</InlineNotice>}
          <button className="button" disabled={busy}>
            {busy ? "جارٍ الدخول..." : "دخول"}
          </button>
          <Link className="back-link" to="/">
            العودة إلى الموقع
          </Link>
        </form>
      </div>
    );
  }

  const role = data.staff.role;
  const visibleNavigation = navigation.filter((item) => !item.roles || item.roles.includes(role));
  const current = visibleNavigation.find((item) => item.path === location.pathname)?.label || "نظرة عامة";

  return (
    <div className="admin-shell">
      {menuOpen && (
        <button
          type="button"
          className="admin-overlay"
          aria-label="إغلاق القائمة"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside className={`admin-sidebar ${menuOpen ? "open" : ""}`}>
        <div className="admin-sidebar-head">
          <Brand subtitle="إدارة المعمل" />
          <button
            type="button"
            className="iconbutton admin-sidebar-close"
            aria-label="إغلاق القائمة"
            onClick={() => setMenuOpen(false)}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="قائمة الإدارة">
          {visibleNavigation.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                end={item.path === "/admin"}
                to={item.path}
                className="admin-navlink"
              >
                <Icon size={18} aria-hidden="true" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
        <div className="sidebar-foot">
          <span className="online-dot" aria-hidden="true" />
          <span className="sidebar-user">
            <b>{data.staff.name}</b>
            <small>{roleLabel(role)}</small>
          </span>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="iconbutton admin-menu-toggle"
            aria-label="فتح قائمة الإدارة"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu aria-hidden="true" />
          </button>
          <div className="admin-breadcrumb">
            <span>لوحة الإدارة</span>
            <span className="breadcrumb-sep" aria-hidden="true">
              /
            </span>
            <b>{current}</b>
          </div>
          <div className="admin-user">
            <span className="avatar" aria-hidden="true" title={data.staff.name}>
              {data.staff.name.charAt(0)}
            </span>
            <button type="button" className="button button-light button-small" onClick={data.logout}>
              خروج
            </button>
          </div>
        </header>

        <main className="admin-content">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="bookings" element={<Bookings />} />
            <Route path="orders" element={<Orders />} />
            <Route path="samples" element={<Samples />} />
            <Route path="results" element={<Results />} />
            <Route path="tests" element={<Tests />} />
            <Route path="branches" element={<Branches />} />
            <Route path="offers" element={<Offers />} />
            <Route path="patients" element={<Patients />} />
            <Route
              path="messages"
              element={
                <RequireRole roles={["ADMIN", "MANAGER", "RECEPTIONIST"]}>
                  <Messages />
                </RequireRole>
              }
            />
            <Route
              path="users"
              element={
                <RequireRole roles={["ADMIN"]}>
                  <UsersAdmin />
                </RequireRole>
              }
            />
            <Route
              path="audit"
              element={
                <RequireRole roles={["ADMIN", "MANAGER"]}>
                  <Audit />
                </RequireRole>
              }
            />
            <Route path="*" element={<Dashboard />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function roleLabel(role: string) {
  const labels: Record<string, string> = {
    ADMIN: "مدير النظام",
    MANAGER: "مدير",
    RECEPTIONIST: "استقبال",
    TECHNICIAN: "فني مختبر",
    REVIEWER: "مراجع نتائج",
  };
  return labels[role] || role;
}

function RequireRole({ roles, children }: { roles: string[]; children: ReactNode }) {
  const { staff } = useData();
  if (!staff) return null;
  if (!roles.includes(staff.role)) return <Navigate to="/admin" replace />;
  return <>{children}</>;
}