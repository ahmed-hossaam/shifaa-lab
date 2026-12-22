import { useMemo, useState } from "react";
import { Search, Plus } from "lucide-react";
import { api } from "../../utils/api";
import { formatDate, formatDateTime, statusLabel } from "../../utils/format";
import { Field, InlineNotice, StatusBadge } from "../../components/ui";
import type { ContactMessage, User } from "../../types";
import { AdminPanel, Modal, PanelState, TableTools, useResource } from "./shared";

type AdminPatient = {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  createdAt: string;
  bookings?: { id: string; reference: string; status: string; date: string }[];
  orders?: { id: string; orderNumber: string; status: string; createdAt: string }[];
};

type AuditEntry = {
  id: string;
  action: string;
  entity: string;
  entityId?: string | null;
  actorRole?: string | null;
  detail?: string | null;
  createdAt: string;
  actor?: { name: string; email: string } | null;
};

const ACTION_LABELS: Record<string, string> = {
  LOGIN: "تسجيل دخول",
  BOOKING_CREATED: "حجز جديد",
  BOOKING_STATUS_UPDATED: "تحديث حالة حجز",
  BOOKING_CONVERTED_TO_ORDER: "تحويل حجز إلى طلب",
  ORDER_STATUS_UPDATED: "تحديث حالة طلب",
  SAMPLE_CREATED: "تسجيل عينة",
  SAMPLE_STATUS_UPDATED: "تحديث حالة عينة",
  RESULT_CREATED: "إنشاء نتيجة",
  RESULT_UPDATED: "تعديل نتيجة",
  RESULT_APPROVED: "اعتماد نتيجة",
  RESULT_RELEASED: "إصدار نتيجة",
  RESULT_REPORT_UPLOADED: "رفع تقرير نتيجة",
  TEST_CREATED: "إضافة تحليل",
  TEST_UPDATED: "تعديل تحليل",
  TEST_DEACTIVATED: "إخفاء تحليل",
  BRANCH_CREATED: "إضافة فرع",
  BRANCH_UPDATED: "تعديل فرع",
  BRANCH_DEACTIVATED: "إخفاء فرع",
  OFFER_CREATED: "إضافة باقة",
  OFFER_UPDATED: "تعديل باقة",
  OFFER_DEACTIVATED: "إخفاء باقة",
  USER_CREATED: "إضافة موظف",
  USER_UPDATED: "تعديل موظف",
  CONTACT_MESSAGE_CREATED: "رسالة تواصل",
  CONTACT_MESSAGE_UPDATED: "تحديث رسالة",
  PATIENT_REGISTER: "تسجيل مريض جديد",
};

export function Patients() {
  const { data, loading, error, reload } = useResource<AdminPatient[]>(
    () => api<AdminPatient[]>("/api/admin/patients"),
    [],
  );
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (data || []).filter(
      (patient) =>
        !term ||
        patient.name.toLowerCase().includes(term) ||
        patient.phone.includes(term) ||
        (patient.email || "").toLowerCase().includes(term),
    );
  }, [data, query]);

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>المرضى</h1>
          <p>عرض سريع لحسابات المرضى وآخر حجوزاتهم.</p>
        </div>
      </div>

      <AdminPanel
        title="الحسابات"
        subtitle={`${rows.length} من ${data?.length || 0} مريض`}
        actions={
          <TableTools>
            <label className="searchbox">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="ابحث بالاسم أو الهاتف"
                aria-label="ابحث في المرضى"
              />
            </label>
          </TableTools>
        }
      >
        <PanelState
          loading={loading}
          error={error}
          empty={rows.length === 0}
          emptyTitle={data?.length ? "لا توجد نتائج مطابقة" : "لا يوجد مرضى بعد"}
          emptyText={
            data?.length
              ? "جرّب كلمة بحث أخرى."
              : "تُنشأ حسابات المرضى عند التسجيل في البوابة أو تحويل حجز إلى طلب."
          }
          onRetry={reload}
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>الاسم</th>
                  <th>الهاتف</th>
                  <th>البريد</th>
                  <th>آخر حجز</th>
                  <th>مسجل منذ</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((patient) => (
                  <tr key={patient.id}>
                    <td>{patient.name}</td>
                    <td dir="ltr">{patient.phone}</td>
                    <td dir="ltr">{patient.email || "—"}</td>
                    <td>
                      {patient.bookings?.[0] ? (
                        <>
                          <span dir="ltr">{patient.bookings[0].reference}</span>
                          <small className="cell-sub">
                            {formatDate(patient.bookings[0].date)} · {statusLabel(patient.bookings[0].status)}
                          </small>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>{formatDate(patient.createdAt)}</td>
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

const ROLES = ["ADMIN", "MANAGER", "RECEPTIONIST", "TECHNICIAN", "REVIEWER"] as const;

export function UsersAdmin() {
  const { data, loading, error, reload } = useResource<User[]>(
    () => api<User[]>("/api/admin/users"),
    [],
  );
  const [draft, setDraft] = useState<{ id?: string; name: string; email: string; role: string; password: string; active: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [draftError, setDraftError] = useState("");

  function startCreate() {
    setDraft({ name: "", email: "", role: "RECEPTIONIST", password: "", active: true });
    setDraftError("");
  }

  async function save() {
    if (!draft) return;
    if (!draft.name.trim()) {
      setDraftError("اسم الموظف مطلوب.");
      return;
    }
    if (draft.password && draft.password.length < 8) {
      setDraftError("كلمة المرور يجب أن تكون 8 أحرف على الأقل.");
      return;
    }
    setBusy(true);
    setDraftError("");
    try {
      if (draft.id) {
        const body: Record<string, unknown> = {
          name: draft.name.trim(),
          role: draft.role,
          active: draft.active,
        };
        if (draft.password) body.password = draft.password;
        await api(`/api/admin/users/${draft.id}`, { method: "PATCH", body: JSON.stringify(body) });
        setNotice(`تم تحديث بيانات «${draft.name.trim()}».`);
      } else {
        if (!draft.email.trim()) {
          setDraftError("البريد الإلكتروني مطلوب.");
          return;
        }
        if (!draft.password) {
          setDraftError("كلمة المرور مطلوبة لحساب جديد.");
          return;
        }
        await api("/api/admin/users", {
          method: "POST",
          body: JSON.stringify({
            name: draft.name.trim(),
            email: draft.email.trim(),
            password: draft.password,
            role: draft.role,
            active: draft.active,
          }),
        });
        setNotice(`تمت إضافة «${draft.name.trim()}» إلى فريق العمل.`);
      }
      setDraft(null);
      await reload();
    } catch (requestError) {
      setDraftError(requestError instanceof Error ? requestError.message : "تعذر حفظ بيانات الموظف.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>الموظفون</h1>
          <p>إدارة حسابات فريق المعمل وصلاحياتهم.</p>
        </div>
        <button type="button" className="button" onClick={startCreate}>
          <Plus size={16} aria-hidden="true" /> موظف جديد
        </button>
      </div>

      {notice && <InlineNotice>{notice}</InlineNotice>}

      <AdminPanel title="حسابات الفريق" subtitle={`${data?.length || 0} حساب`}>
        <PanelState
          loading={loading}
          error={error}
          empty={(data || []).length === 0}
          emptyTitle="لا توجد حسابات"
          emptyText="أضف أول حساب لفريق العمل."
          onRetry={reload}
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>الاسم</th>
                  <th>البريد</th>
                  <th>الدور</th>
                  <th>الحالة</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {(data || []).map((user) => (
                  <tr key={user.id}>
                    <td>{user.name}</td>
                    <td dir="ltr">{user.email}</td>
                    <td>{statusLabel(user.role)}</td>
                    <td>{user.active === false ? "معطل" : "نشط"}</td>
                    <td>
                      <button
                        type="button"
                        className="button button-small button-light"
                        onClick={() => {
                          setDraft({
                            id: user.id,
                            name: user.name,
                            email: user.email,
                            role: user.role,
                            password: "",
                            active: user.active !== false,
                          });
                          setDraftError("");
                        }}
                      >
                        تعديل
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </PanelState>
      </AdminPanel>

      {draft && (
        <Modal
          title={draft.id ? "تعديل حساب" : "موظف جديد"}
          onClose={() => setDraft(null)}
          footer={
            <div className="button-row">
              <button type="button" className="button" disabled={busy} onClick={() => void save()}>
                {busy ? "جارٍ الحفظ..." : "حفظ"}
              </button>
              <button type="button" className="button button-light" onClick={() => setDraft(null)}>
                إلغاء
              </button>
            </div>
          }
        >
          {draftError && <InlineNotice tone="error">{draftError}</InlineNotice>}
          <Field label="الاسم" requiredMark>
            <input
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              placeholder="مثال: سارة محمود"
            />
          </Field>
          <Field label="البريد الإلكتروني" requiredMark>
            <input
              type="email"
              dir="ltr"
              value={draft.email}
              disabled={Boolean(draft.id)}
              onChange={(event) => setDraft({ ...draft, email: event.target.value })}
              placeholder="name@example.com"
            />
          </Field>
          <Field label="الدور" requiredMark>
            <select value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value })}>
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {statusLabel(role)}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label={draft.id ? "كلمة مرور جديدة" : "كلمة المرور"}
            requiredMark={!draft.id}
            hint={draft.id ? "اتركها فارغة للإبقاء على كلمة المرور الحالية." : "8 أحرف على الأقل."}
          >
            <input
              type="password"
              value={draft.password}
              onChange={(event) => setDraft({ ...draft, password: event.target.value })}
              autoComplete="new-password"
            />
          </Field>
          <label className="check-inline">
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(event) => setDraft({ ...draft, active: event.target.checked })}
            />
            <span>الحساب نشط</span>
          </label>
        </Modal>
      )}
    </div>
  );
}

export function Messages() {
  const { data, setData, loading, error, reload } = useResource<ContactMessage[]>(
    () => api<ContactMessage[]>("/api/admin/contact-messages"),
    [],
  );
  const [filter, setFilter] = useState("ALL");
  const [notice, setNotice] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const rows = (data || []).filter((message) => filter === "ALL" || message.status === filter);

  async function changeStatus(message: ContactMessage, status: "NEW" | "READ" | "DONE") {
    try {
      const updated = await api<ContactMessage>(`/api/admin/contact-messages/${message.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setData((current) =>
        current ? current.map((item) => (item.id === message.id ? { ...item, ...updated } : item)) : current,
      );
      setNotice("تم تحديث حالة الرسالة.");
    } catch (requestError) {
      setNotice(requestError instanceof Error ? requestError.message : "تعذر تحديث الرسالة.");
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>الرسائل</h1>
          <p>رسائل التواصل الواردة من الموقع.</p>
        </div>
      </div>

      {notice && <InlineNotice>{notice}</InlineNotice>}

      <AdminPanel
        title="صندوق الرسائل"
        subtitle={`${rows.length} من ${data?.length || 0} رسالة`}
        actions={
          <select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="تصفية الرسائل">
            <option value="ALL">الكل</option>
            <option value="NEW">جديدة</option>
            <option value="READ">مقروءة</option>
            <option value="DONE">تم الرد</option>
          </select>
        }
      >
        <PanelState
          loading={loading}
          error={error}
          empty={rows.length === 0}
          emptyTitle={data?.length ? "لا توجد رسائل مطابقة" : "لا توجد رسائل بعد"}
          emptyText={
            data?.length ? "جرّب تغيير عامل التصفية." : "ستظهر هنا الرسائل المرسلة من صفحة التواصل."
          }
          onRetry={reload}
        >
          <div className="message-list">
            {rows.map((message) => (
              <article className={`message-card ${message.status === "NEW" ? "unread" : ""}`} key={message.id}>
                <div className="message-head">
                  <div>
                    <b>{message.name}</b>
                    <small dir="ltr">{message.phone}</small>
                  </div>
                  <div className="row-actions">
                    <StatusBadge status={message.status} />
                    <select
                      value={message.status}
                      aria-label={`حالة رسالة ${message.name}`}
                      onChange={(event) =>
                        void changeStatus(message, event.target.value as "NEW" | "READ" | "DONE")
                      }
                    >
                      <option value="NEW">جديدة</option>
                      <option value="READ">مقروءة</option>
                      <option value="DONE">تم الرد</option>
                    </select>
                  </div>
                </div>
                <p className={openId === message.id ? "" : "clamp-2"}>{message.message}</p>
                <div className="message-foot">
                  <span>{formatDateTime(message.createdAt)}</span>
                  <div className="row-actions">
                    {message.email && (
                      <a className="text-link" href={`mailto:${message.email}`} dir="ltr">
                        {message.email}
                      </a>
                    )}
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => setOpenId(openId === message.id ? null : message.id)}
                      aria-expanded={openId === message.id}
                    >
                      {openId === message.id ? "إخفاء" : "عرض كامل"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </PanelState>
      </AdminPanel>
    </div>
  );
}

export function Audit() {
  const { data, loading, error, reload } = useResource<AuditEntry[]>(
    () => api<AuditEntry[]>("/api/admin/audit"),
    [],
  );
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (data || []).filter(
      (entry) =>
        !term ||
        (ACTION_LABELS[entry.action] || entry.action).toLowerCase().includes(term) ||
        entry.entity.toLowerCase().includes(term) ||
        (entry.actor?.name || "").toLowerCase().includes(term),
    );
  }, [data, query]);

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>سجل التدقيق</h1>
          <p>آخر الإجراءات الحساسة داخل النظام.</p>
        </div>
      </div>

      <AdminPanel
        title="آخر 200 إجراء"
        subtitle={`${rows.length} سجل`}
        actions={
          <TableTools>
            <label className="searchbox">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="ابحث في السجل"
                aria-label="ابحث في سجل التدقيق"
              />
            </label>
          </TableTools>
        }
      >
        <PanelState
          loading={loading}
          error={error}
          empty={rows.length === 0}
          emptyTitle={data?.length ? "لا توجد نتائج مطابقة" : "السجل فارغ"}
          emptyText={data?.length ? "جرّب كلمة بحث أخرى." : "ستظهر هنا الإجراءات عند استخدام النظام."}
          onRetry={reload}
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>الإجراء</th>
                  <th>الكيان</th>
                  <th>المنفذ</th>
                  <th>التاريخ</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((entry) => (
                  <tr key={entry.id}>
                    <td>{ACTION_LABELS[entry.action] || entry.action}</td>
                    <td>
                      {entry.entity}
                      {entry.entityId && (
                        <small className="cell-sub" dir="ltr">
                          {entry.entityId.slice(0, 10)}…
                        </small>
                      )}
                    </td>
                    <td>{entry.actor?.name || entry.actorRole || "النظام"}</td>
                    <td>{formatDateTime(entry.createdAt)}</td>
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
