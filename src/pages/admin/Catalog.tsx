import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { api } from "../../utils/api";
import { formatPrice } from "../../utils/format";
import { Field, InlineNotice } from "../../components/ui";
import type { Branch, Offer, Test } from "../../types";
import { AdminPanel, DeleteButton, Modal, PanelState, TableTools, useResource } from "./shared";

/* ------------------------------- Tests ------------------------------- */

type TestDraft = {
  id?: string;
  code: string;
  name: string;
  category: string;
  description: string;
  price: string;
  prep: string;
  fasting: string;
  duration: string;
  specimen: string;
  active: boolean;
};

const emptyTest: TestDraft = {
  code: "",
  name: "",
  category: "",
  description: "",
  price: "",
  prep: "",
  fasting: "",
  duration: "",
  specimen: "",
  active: true,
};

export function Tests() {
  const { data, loading, error, reload } = useResource<Test[]>(
    () => api<Test[]>("/api/admin/tests"),
    [],
  );
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<TestDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [draftError, setDraftError] = useState("");

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (data || []).filter(
      (test) =>
        !term ||
        test.name.toLowerCase().includes(term) ||
        test.category.toLowerCase().includes(term) ||
        (test.code || "").toLowerCase().includes(term),
    );
  }, [data, query]);

  function startEdit(test?: Test) {
    setDraft(
      test
        ? {
            id: test.id,
            code: test.code || "",
            name: test.name,
            category: test.category,
            description: test.description,
            price: String(test.price),
            prep: test.prep,
            fasting: test.fasting,
            duration: test.duration,
            specimen: test.specimen || "",
            active: test.active ?? true,
          }
        : { ...emptyTest },
    );
    setDraftError("");
  }

  async function save() {
    if (!draft) return;
    if (!draft.name.trim() || !draft.category.trim()) {
      setDraftError("اسم التحليل والتصنيف مطلوبان.");
      return;
    }
    const price = Number(draft.price);
    if (!Number.isFinite(price) || price < 0) {
      setDraftError("اكتب سعرًا صحيحًا أكبر من أو يساوي صفر.");
      return;
    }

    setBusy(true);
    setDraftError("");
    try {
      const body = JSON.stringify({
        code: draft.code.trim() || null,
        name: draft.name.trim(),
        category: draft.category.trim(),
        description: draft.description.trim(),
        price: Math.round(price),
        prep: draft.prep.trim(),
        fasting: draft.fasting.trim(),
        duration: draft.duration.trim(),
        specimen: draft.specimen.trim() || null,
        active: draft.active,
      });
      if (draft.id) {
        await api(`/api/admin/tests/${draft.id}`, { method: "PUT", body });
        setNotice(`تم تحديث «${draft.name.trim()}».`);
      } else {
        await api("/api/admin/tests", { method: "POST", body });
        setNotice(`تمت إضافة «${draft.name.trim()}» إلى الدليل.`);
      }
      setDraft(null);
      await reload();
    } catch (requestError) {
      setDraftError(requestError instanceof Error ? requestError.message : "تعذر حفظ التحليل.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(test: Test) {
    try {
      await api(`/api/admin/tests/${test.id}`, { method: "DELETE" });
      setNotice(`تم إخفاء «${test.name}» من الدليل.`);
      await reload();
    } catch (requestError) {
      setNotice(requestError instanceof Error ? requestError.message : "تعذر حذف التحليل.");
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>التحاليل</h1>
          <p>أضف التحاليل والأسعار وتعليمات التحضير الظاهرة للمرضى.</p>
        </div>
        <button type="button" className="button" onClick={() => startEdit()}>
          <Plus size={16} aria-hidden="true" /> تحليل جديد
        </button>
      </div>

      {notice && <InlineNotice>{notice}</InlineNotice>}

      <AdminPanel
        title="دليل التحاليل"
        subtitle={`${rows.length} تحليل`}
        actions={
          <TableTools>
            <label className="searchbox">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="ابحث بالاسم أو التصنيف"
                aria-label="ابحث في التحاليل"
              />
            </label>
          </TableTools>
        }
      >
        <PanelState
          loading={loading}
          error={error}
          empty={rows.length === 0}
          emptyTitle={data?.length ? "لا توجد نتائج مطابقة" : "الدليل فارغ"}
          emptyText={data?.length ? "جرّب كلمة بحث أخرى." : "أضف أول تحليل ليظهر للمرضى."}
          onRetry={reload}
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>التحليل</th>
                  <th>التصنيف</th>
                  <th>السعر</th>
                  <th>المدة</th>
                  <th>الحالة</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((test) => (
                  <tr key={test.id}>
                    <td>
                      {test.name}
                      <small className="cell-sub" dir="ltr">
                        {test.code || "—"}
                      </small>
                    </td>
                    <td>{test.category}</td>
                    <td>{formatPrice(test.price)} جنيه</td>
                    <td>{test.duration || "—"}</td>
                    <td>{test.active ? "ظاهر" : "مخفي"}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="button button-small button-light"
                          onClick={() => startEdit(test)}
                        >
                          تعديل
                        </button>
                        {test.active && <DeleteButton label="إخفاء" onConfirm={() => void remove(test)} />}
                      </div>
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
          title={draft.id ? "تعديل التحليل" : "تحليل جديد"}
          onClose={() => setDraft(null)}
          wide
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
          <div className="field-grid">
            <Field label="اسم التحليل" requiredMark>
              <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            </Field>
            <Field label="الكود" hint="اختياري، مثل CBC">
              <input
                dir="ltr"
                value={draft.code}
                onChange={(event) => setDraft({ ...draft, code: event.target.value })}
              />
            </Field>
            <Field label="التصنيف" requiredMark>
              <input
                value={draft.category}
                onChange={(event) => setDraft({ ...draft, category: event.target.value })}
                placeholder="مثال: تحاليل الدم"
              />
            </Field>
            <Field label="السعر (جنيه)" requiredMark>
              <input
                inputMode="numeric"
                value={draft.price}
                onChange={(event) => setDraft({ ...draft, price: event.target.value })}
              />
            </Field>
            <Field label="المدة التقديرية">
              <input
                value={draft.duration}
                onChange={(event) => setDraft({ ...draft, duration: event.target.value })}
                placeholder="مثال: خلال 24 ساعة"
              />
            </Field>
            <Field label="العينة">
              <input
                value={draft.specimen}
                onChange={(event) => setDraft({ ...draft, specimen: event.target.value })}
                placeholder="مثال: دم"
              />
            </Field>
          </div>
          <Field label="الوصف">
            <textarea
              rows={2}
              value={draft.description}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })}
            />
          </Field>
          <div className="field-grid">
            <Field label="تعليمات التحضير">
              <textarea
                rows={2}
                value={draft.prep}
                onChange={(event) => setDraft({ ...draft, prep: event.target.value })}
              />
            </Field>
            <Field label="تعليمات الصيام">
              <textarea
                rows={2}
                value={draft.fasting}
                onChange={(event) => setDraft({ ...draft, fasting: event.target.value })}
              />
            </Field>
          </div>
          <label className="check-inline">
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(event) => setDraft({ ...draft, active: event.target.checked })}
            />
            <span>إظهار التحليل للمرضى</span>
          </label>
        </Modal>
      )}
    </div>
  );
}

/* ------------------------------ Branches ------------------------------ */

type BranchDraft = {
  id?: string;
  name: string;
  address: string;
  phone: string;
  hours: string;
  services: string;
  active: boolean;
};

const emptyBranch: BranchDraft = { name: "", address: "", phone: "", hours: "", services: "", active: true };

export function Branches() {
  const { data, loading, error, reload } = useResource<Branch[]>(
    () => api<Branch[]>("/api/admin/branches"),
    [],
  );
  const [draft, setDraft] = useState<BranchDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [draftError, setDraftError] = useState("");

  function startEdit(branch?: Branch) {
    setDraft(
      branch
        ? {
            id: branch.id,
            name: branch.name,
            address: branch.address,
            phone: branch.phone,
            hours: branch.hours,
            services: branch.services.join("\n"),
            active: branch.active ?? true,
          }
        : { ...emptyBranch },
    );
    setDraftError("");
  }

  async function save() {
    if (!draft) return;
    if (!draft.name.trim() || !draft.address.trim() || !draft.phone.trim() || !draft.hours.trim()) {
      setDraftError("اسم الفرع والعنوان والهاتف والمواعيد مطلوبة.");
      return;
    }
    setBusy(true);
    setDraftError("");
    try {
      const body = JSON.stringify({
        name: draft.name.trim(),
        address: draft.address.trim(),
        phone: draft.phone.trim(),
        hours: draft.hours.trim(),
        services: draft.services
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean),
        active: draft.active,
      });
      if (draft.id) {
        await api(`/api/admin/branches/${draft.id}`, { method: "PUT", body });
        setNotice(`تم تحديث «${draft.name.trim()}».`);
      } else {
        await api("/api/admin/branches", { method: "POST", body });
        setNotice(`تمت إضافة «${draft.name.trim()}».`);
      }
      setDraft(null);
      await reload();
    } catch (requestError) {
      setDraftError(requestError instanceof Error ? requestError.message : "تعذر حفظ الفرع.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(branch: Branch) {
    try {
      await api(`/api/admin/branches/${branch.id}`, { method: "DELETE" });
      setNotice(`تم إخفاء «${branch.name}» من الموقع.`);
      await reload();
    } catch (requestError) {
      setNotice(requestError instanceof Error ? requestError.message : "تعذر حذف الفرع.");
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>الفروع</h1>
          <p>حدّث العناوين والمواعيد وخدمات كل فرع.</p>
        </div>
        <button type="button" className="button" onClick={() => startEdit()}>
          <Plus size={16} aria-hidden="true" /> فرع جديد
        </button>
      </div>

      {notice && <InlineNotice>{notice}</InlineNotice>}

      <PanelState
        loading={loading}
        error={error}
        empty={(data || []).length === 0}
        emptyTitle="لا توجد فروع بعد"
        emptyText="أضف أول فرع ليظهر للمرضى."
        onRetry={reload}
      >
        <div className="admin-card-grid">
          {(data || []).map((branch) => (
            <article className="panel branch-admin-card" key={branch.id}>
              <div className="panel-heading">
                <div>
                  <h2>{branch.name}</h2>
                  <p>{branch.active ? "ظاهر للمرضى" : "مخفي"}</p>
                </div>
                <div className="row-actions">
                  <button type="button" className="button button-small button-light" onClick={() => startEdit(branch)}>
                    تعديل
                  </button>
                  {branch.active && <DeleteButton label="إخفاء" onConfirm={() => void remove(branch)} />}
                </div>
              </div>
              <dl className="detail-grid">
                <div>
                  <dt>العنوان</dt>
                  <dd>{branch.address}</dd>
                </div>
                <div>
                  <dt>الهاتف</dt>
                  <dd dir="ltr">{branch.phone}</dd>
                </div>
                <div>
                  <dt>المواعيد</dt>
                  <dd>{branch.hours}</dd>
                </div>
              </dl>
              {branch.services.length > 0 && (
                <ul className="tag-list">
                  {branch.services.map((service) => (
                    <li key={service}>{service}</li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>
      </PanelState>

      {draft && (
        <Modal
          title={draft.id ? "تعديل الفرع" : "فرع جديد"}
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
          <Field label="اسم الفرع" requiredMark>
            <input
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              placeholder="مثال: فرع مدينة نصر"
            />
          </Field>
          <Field label="العنوان" requiredMark>
            <input
              value={draft.address}
              onChange={(event) => setDraft({ ...draft, address: event.target.value })}
              placeholder="مثال: شارع عباس العقاد، مدينة نصر، القاهرة"
            />
          </Field>
          <div className="field-grid">
            <Field label="الهاتف" requiredMark hint="رقم أرضي أو محمول مع رمز المنطقة.">
              <input
                dir="ltr"
                value={draft.phone}
                onChange={(event) => setDraft({ ...draft, phone: event.target.value })}
                placeholder="02 5550 0105"
              />
            </Field>
            <Field label="المواعيد" requiredMark>
              <input
                value={draft.hours}
                onChange={(event) => setDraft({ ...draft, hours: event.target.value })}
                placeholder="مثال: يوميًا من 8 صباحًا إلى 10 مساءً"
              />
            </Field>
          </div>
          <Field label="الخدمات" hint="اكتب كل خدمة في سطر منفصل.">
            <textarea
              rows={5}
              value={draft.services}
              onChange={(event) => setDraft({ ...draft, services: event.target.value })}
              placeholder={"سحب عينات الدم\nتحاليل الهرمونات\nخدمة زيارة منزلية"}
            />
          </Field>
          <label className="check-inline">
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(event) => setDraft({ ...draft, active: event.target.checked })}
            />
            <span>إظهار الفرع للمرضى</span>
          </label>
        </Modal>
      )}
    </div>
  );
}

/* ------------------------------- Offers ------------------------------- */

type OfferDraft = {
  id?: string;
  name: string;
  description: string;
  price: string;
  includes: string;
  active: boolean;
};

const emptyOffer: OfferDraft = { name: "", description: "", price: "", includes: "", active: true };

export function Offers() {
  const { data, loading, error, reload } = useResource<Offer[]>(
    () => api<Offer[]>("/api/admin/offers"),
    [],
  );
  const [draft, setDraft] = useState<OfferDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [draftError, setDraftError] = useState("");

  function startEdit(offer?: Offer) {
    setDraft(
      offer
        ? {
            id: offer.id,
            name: offer.name,
            description: offer.description,
            price: String(offer.price),
            includes: offer.includes.join("\n"),
            active: offer.active,
          }
        : { ...emptyOffer },
    );
    setDraftError("");
  }

  async function save() {
    if (!draft) return;
    if (!draft.name.trim()) {
      setDraftError("اسم الباقة مطلوب.");
      return;
    }
    const price = Number(draft.price);
    if (!Number.isFinite(price) || price < 0) {
      setDraftError("اكتب سعرًا صحيحًا أكبر من أو يساوي صفر.");
      return;
    }
    setBusy(true);
    setDraftError("");
    try {
      const body = JSON.stringify({
        name: draft.name.trim(),
        description: draft.description.trim(),
        price: Math.round(price),
        includes: draft.includes
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean),
        active: draft.active,
      });
      if (draft.id) {
        await api(`/api/admin/offers/${draft.id}`, { method: "PUT", body });
        setNotice(`تم تحديث «${draft.name.trim()}».`);
      } else {
        await api("/api/admin/offers", { method: "POST", body });
        setNotice(`تمت إضافة «${draft.name.trim()}».`);
      }
      setDraft(null);
      await reload();
    } catch (requestError) {
      setDraftError(requestError instanceof Error ? requestError.message : "تعذر حفظ الباقة.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(offer: Offer) {
    try {
      await api(`/api/admin/offers/${offer.id}`, { method: "DELETE" });
      setNotice(`تم إخفاء «${offer.name}».`);
      await reload();
    } catch (requestError) {
      setNotice(requestError instanceof Error ? requestError.message : "تعذر حذف الباقة.");
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>الباقات</h1>
          <p>أنشئ باقات تجمع أكثر من تحليل بسعر واحد.</p>
        </div>
        <button type="button" className="button" onClick={() => startEdit()}>
          <Plus size={16} aria-hidden="true" /> باقة جديدة
        </button>
      </div>

      {notice && <InlineNotice>{notice}</InlineNotice>}

      <PanelState
        loading={loading}
        error={error}
        empty={(data || []).length === 0}
        emptyTitle="لا توجد باقات بعد"
        emptyText="أضف أول باقة ليظهر للمرضى."
        onRetry={reload}
      >
        <div className="admin-card-grid">
          {(data || []).map((offer) => (
            <article className="panel branch-admin-card" key={offer.id}>
              <div className="panel-heading">
                <div>
                  <h2>{offer.name}</h2>
                  <p>
                    {formatPrice(offer.price)} جنيه · {offer.active ? "ظاهرة" : "مخفية"}
                  </p>
                </div>
                <div className="row-actions">
                  <button type="button" className="button button-small button-light" onClick={() => startEdit(offer)}>
                    تعديل
                  </button>
                  {offer.active && <DeleteButton label="إخفاء" onConfirm={() => void remove(offer)} />}
                </div>
              </div>
              {offer.description && <p>{offer.description}</p>}
              {offer.includes.length > 0 && (
                <ul className="tag-list">
                  {offer.includes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>
      </PanelState>

      {draft && (
        <Modal
          title={draft.id ? "تعديل الباقة" : "باقة جديدة"}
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
          <Field label="اسم الباقة" requiredMark>
            <input
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              placeholder="مثال: باقة الاطمئنان"
            />
          </Field>
          <Field label="الوصف">
            <textarea
              rows={2}
              value={draft.description}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })}
              placeholder="وصف مختصر لمحتوى الباقة ومن تستهدفها."
            />
          </Field>
          <Field label="السعر (جنيه)" requiredMark>
            <input
              inputMode="numeric"
              value={draft.price}
              onChange={(event) => setDraft({ ...draft, price: event.target.value })}
              placeholder="مثال: 690"
            />
          </Field>
          <Field label="مكونات الباقة" hint="اكتب كل مكوّن في سطر منفصل، وأضف × 2 للكمية المكررة.">
            <textarea
              rows={4}
              value={draft.includes}
              onChange={(event) => setDraft({ ...draft, includes: event.target.value })}
              placeholder={"صورة دم كاملة\nسكر تراكمي\nمخزون الحديد"}
            />
          </Field>
          <label className="check-inline">
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(event) => setDraft({ ...draft, active: event.target.checked })}
            />
            <span>إظهار الباقة للمرضى</span>
          </label>
        </Modal>
      )}
    </div>
  );
}
