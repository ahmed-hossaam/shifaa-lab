import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CalendarDays, Download, FileText, LogOut, Mail, Phone, ShieldCheck, UserRound } from "lucide-react";
import { useData } from "../context/DataContext";
import { EmptyState, ErrorState, Field, InlineNotice, LoadingState, PageIntro, StatusBadge } from "../components/ui";
import { api, downloadFile } from "../utils/api";
import { formatDate } from "../utils/format";
import { isValidEgyptianMobile, isValidEmail, type FieldErrors } from "../utils/validation";
import type { Booking, LabResult } from "../types";

type PortalTab = "login" | "register";

export default function PortalPage() {
  const data = useData();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<PortalTab>(params.get("tab") === "register" ? "register" : "login");
  const [login, setLogin] = useState({ email: "", password: "" });
  const [register, setRegister] = useState({ name: "", email: "", phone: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [authError, setAuthError] = useState("");
  const [busy, setBusy] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [results, setResults] = useState<LabResult[]>([]);
  const [portalLoading, setPortalLoading] = useState(false);
  const [portalError, setPortalError] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [expandedBooking, setExpandedBooking] = useState<string | null>(null);

  function changeTab(next: PortalTab) {
    setTab(next);
    setErrors({});
    setAuthError("");
    setParams(next === "register" ? { tab: "register" } : {}, { replace: true });
  }

  async function loadPortal() {
    if (!data.patient) return;
    setPortalLoading(true);
    setPortalError("");
    try {
      const [nextBookings, nextResults] = await Promise.all([
        api<Booking[]>("/api/patient/bookings"),
        api<LabResult[]>("/api/patient/results"),
      ]);
      setBookings(nextBookings);
      setResults(nextResults);
    } catch (error) {
      setPortalError(error instanceof Error ? error.message : "تعذر تحميل بيانات الحساب.");
    } finally {
      setPortalLoading(false);
    }
  }

  useEffect(() => {
    void loadPortal();
  }, [data.patient?.id]);

  function validateLogin() {
    const next: FieldErrors = {};
    if (!login.email.trim()) next.loginEmail = "البريد الإلكتروني مطلوب.";
    else if (!isValidEmail(login.email)) next.loginEmail = "اكتب بريدًا إلكترونيًا صالحًا.";
    if (!login.password) next.loginPassword = "كلمة المرور مطلوبة.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function validateRegister() {
    const next: FieldErrors = {};
    if (register.name.trim().length < 2) next.name = "اكتب الاسم بالكامل.";
    if (!isValidEmail(register.email) || !register.email.trim()) next.email = "اكتب بريدًا إلكترونيًا صالحًا.";
    if (!isValidEgyptianMobile(register.phone)) next.phone = "رقم الهاتف يجب أن يبدأ بـ 01 ويتكون من 11 رقمًا.";
    if (register.password.length < 8) next.password = "كلمة المرور يجب أن تكون 8 أحرف على الأقل.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function doLogin(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !validateLogin()) return;
    setBusy(true);
    setAuthError("");
    try {
      await data.loginPatient(login.email.trim(), login.password);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "تعذر تسجيل الدخول.");
    } finally {
      setBusy(false);
    }
  }

  async function doRegister(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !validateRegister()) return;
    setBusy(true);
    setAuthError("");
    try {
      await data.registerPatient(
        register.name.trim(),
        register.email.trim(),
        register.phone.trim(),
        register.password,
      );
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "تعذر إنشاء الحساب.");
    } finally {
      setBusy(false);
    }
  }

  async function download(result: LabResult) {
    setDownloadError("");
    try {
      await downloadFile(`/api/patient/results/${result.id}/report`, `${result.resultCode}.pdf`);
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : "تعذر تحميل التقرير.");
    }
  }

  if (!data.sessionReady) {
    return (
      <section className="section">
        <div className="container">
          <LoadingState label="جارٍ التحقق من الجلسة..." />
        </div>
      </section>
    );
  }

  if (!data.patient) {
    return (
      <>
        <PageIntro
          eyebrow="بوابة المريض"
          title="حسابك الصحي في مكان واحد"
          text="سجّل الدخول لمتابعة حجوزاتك والاطلاع على النتائج المعتمدة."
        />
        <section className="section">
          <div className="container portal-auth">
            <div className="form-card">
              <div className="tab-switch" role="tablist" aria-label="دخول أو حساب جديد">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "login"}
                  className={tab === "login" ? "active" : ""}
                  onClick={() => changeTab("login")}
                >
                  تسجيل الدخول
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "register"}
                  className={tab === "register" ? "active" : ""}
                  onClick={() => changeTab("register")}
                >
                  حساب جديد
                </button>
              </div>

              {tab === "login" ? (
                <form onSubmit={doLogin} noValidate>
                  <Field label="البريد الإلكتروني" requiredMark error={errors.loginEmail}>
                    <input
                      type="email"
                      value={login.email}
                      onChange={(event) => {
                        setLogin({ ...login, email: event.target.value });
                        setErrors((current) => ({ ...current, loginEmail: "" }));
                      }}
                      autoComplete="email"
                      dir="ltr"
                      aria-invalid={Boolean(errors.loginEmail)}
                    />
                  </Field>
                  <Field label="كلمة المرور" requiredMark error={errors.loginPassword}>
                    <input
                      type="password"
                      value={login.password}
                      onChange={(event) => {
                        setLogin({ ...login, password: event.target.value });
                        setErrors((current) => ({ ...current, loginPassword: "" }));
                      }}
                      autoComplete="current-password"
                      aria-invalid={Boolean(errors.loginPassword)}
                    />
                  </Field>
                  {authError && <InlineNotice tone="error">{authError}</InlineNotice>}
                  <button className="button" disabled={busy}>
                    {busy ? "جارٍ الدخول..." : "دخول"}
                  </button>
                </form>
              ) : (
                <form onSubmit={doRegister} noValidate>
                  <Field label="الاسم" requiredMark error={errors.name}>
                    <input
                      value={register.name}
                      onChange={(event) => {
                        setRegister({ ...register, name: event.target.value });
                        setErrors((current) => ({ ...current, name: "" }));
                      }}
                      autoComplete="name"
                      aria-invalid={Boolean(errors.name)}
                    />
                  </Field>
                  <Field label="البريد الإلكتروني" requiredMark error={errors.email}>
                    <input
                      type="email"
                      value={register.email}
                      onChange={(event) => {
                        setRegister({ ...register, email: event.target.value });
                        setErrors((current) => ({ ...current, email: "" }));
                      }}
                      autoComplete="email"
                      dir="ltr"
                      aria-invalid={Boolean(errors.email)}
                    />
                  </Field>
                  <Field label="رقم الهاتف" requiredMark error={errors.phone}>
                    <input
                      value={register.phone}
                      onChange={(event) => {
                        setRegister({ ...register, phone: event.target.value });
                        setErrors((current) => ({ ...current, phone: "" }));
                      }}
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="01xxxxxxxxx"
                      dir="ltr"
                      aria-invalid={Boolean(errors.phone)}
                    />
                  </Field>
                  <Field
                    label="كلمة المرور"
                    requiredMark
                    error={errors.password}
                    hint="8 أحرف على الأقل."
                  >
                    <input
                      type="password"
                      value={register.password}
                      onChange={(event) => {
                        setRegister({ ...register, password: event.target.value });
                        setErrors((current) => ({ ...current, password: "" }));
                      }}
                      autoComplete="new-password"
                      aria-invalid={Boolean(errors.password)}
                    />
                  </Field>
                  {authError && <InlineNotice tone="error">{authError}</InlineNotice>}
                  <button className="button" disabled={busy}>
                    {busy ? "جارٍ إنشاء الحساب..." : "إنشاء حساب"}
                  </button>
                </form>
              )}
            </div>
            <aside className="security-note">
              <ShieldCheck size={26} aria-hidden="true" />
              <h2>بياناتك خاصة بك</h2>
              <p>
                يعرض الحساب الحجوزات والنتائج المرتبطة به فقط. لا يمكن الوصول إلى بيانات
                مريض آخر من خلال البوابة.
              </p>
            </aside>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageIntro
        eyebrow="بوابة المريض"
        title={`مرحبًا، ${data.patient.name}`}
        text="تابع حجوزاتك ونتائجك المعتمدة من مكان واحد."
      >
        <button type="button" className="button button-light button-small" onClick={data.logout}>
          <LogOut size={15} aria-hidden="true" /> تسجيل الخروج
        </button>
      </PageIntro>
      <section className="section">
        <div className="container">
          <div className="profile-strip">
            <div>
              <UserRound size={18} aria-hidden="true" />
              <span>{data.patient.name}</span>
            </div>
            <div>
              <Mail size={16} aria-hidden="true" />
              <span dir="ltr">{data.patient.email || "—"}</span>
            </div>
            <div>
              <Phone size={16} aria-hidden="true" />
              <span dir="ltr">{data.patient.phone}</span>
            </div>
          </div>

          {portalLoading ? (
            <LoadingState label="جارٍ تحميل بيانات حسابك..." />
          ) : portalError ? (
            <ErrorState message={portalError} onRetry={() => void loadPortal()} />
          ) : (
            <div className="dashboard-grid portal-grid">
              <section className="panel" aria-labelledby="my-bookings-title">
                <div className="panel-heading">
                  <div>
                    <h2 id="my-bookings-title">حجوزاتي</h2>
                    <p>{bookings.length} طلب حجز</p>
                  </div>
                  <Link to="/booking" className="button button-small">
                    حجز جديد
                  </Link>
                </div>
                {bookings.length === 0 ? (
                  <EmptyState
                    title="لا توجد حجوزات بعد"
                    text="ابدأ بحجز أول موعد لك، وستظهر تفاصيله هنا."
                    action={
                      <Link className="button button-small" to="/booking">
                        احجز موعدًا
                      </Link>
                    }
                  />
                ) : (
                  <div className="booking-list">
                    {bookings.map((booking) => (
                      <article className="booking-row" key={booking.id}>
                        <div className="booking-row-main">
                          <div>
                            <b className="reference-code">{booking.reference}</b>
                            <small>
                              <CalendarDays size={13} aria-hidden="true" /> {formatDate(booking.date)} ·{" "}
                              {booking.timeSlot}
                            </small>
                          </div>
                          <StatusBadge status={booking.status} />
                        </div>
                        <div className="booking-row-meta">
                          <span>{booking.branch?.name || "—"}</span>
                          <span>{(booking.items || []).map((item) => item.name).join("، ")}</span>
                        </div>
                        <button
                          type="button"
                          className="text-link"
                          onClick={() =>
                            setExpandedBooking(expandedBooking === booking.id ? null : booking.id)
                          }
                          aria-expanded={expandedBooking === booking.id}
                        >
                          {expandedBooking === booking.id ? "إخفاء التفاصيل" : "تفاصيل الحجز"}
                        </button>
                        {expandedBooking === booking.id && (
                          <dl className="booking-details">
                            <div>
                              <dt>الفرع</dt>
                              <dd>{booking.branch?.name || "—"}</dd>
                            </div>
                            <div>
                              <dt>العنوان</dt>
                              <dd>{booking.branch?.address || "—"}</dd>
                            </div>
                            <div>
                              <dt>رقم الطلب المخبري</dt>
                              <dd dir="ltr">{booking.order?.orderNumber || "لم يُنشأ بعد"}</dd>
                            </div>
                            <div>
                              <dt>حالة الطلب</dt>
                              <dd>{booking.order ? <StatusBadge status={booking.order.status} /> : "—"}</dd>
                            </div>
                            {booking.notes && (
                              <div>
                                <dt>ملاحظات</dt>
                                <dd>{booking.notes}</dd>
                              </div>
                            )}
                          </dl>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <section className="panel" aria-labelledby="my-results-title">
                <div className="panel-heading">
                  <div>
                    <h2 id="my-results-title">نتائجي المعتمدة</h2>
                    <p>{results.length} نتيجة صادرة</p>
                  </div>
                  <Link to="/results" className="text-link">
                    عرض الكل
                  </Link>
                </div>
                {downloadError && <InlineNotice tone="error">{downloadError}</InlineNotice>}
                {results.length === 0 ? (
                  <EmptyState
                    title="لا توجد نتائج معتمدة"
                    text="ستظهر النتائج هنا بعد اعتمادها وإصدارها من فريق المعمل."
                  />
                ) : (
                  <div className="result-list compact">
                    {results.map((result) => (
                      <div className="recent-item" key={result.id}>
                        <span className="avatar" aria-hidden="true">
                          <FileText size={16} />
                        </span>
                        <div>
                          <b>{result.resultCode}</b>
                          <small>
                            {result.order?.orderNumber || ""} ·{" "}
                            {formatDate(result.releasedAt || result.createdAt)}
                          </small>
                        </div>
                        {result.reportFile && (
                          <button
                            type="button"
                            className="button button-small button-outline"
                            onClick={() => void download(result)}
                          >
                            <Download size={14} aria-hidden="true" /> PDF
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
