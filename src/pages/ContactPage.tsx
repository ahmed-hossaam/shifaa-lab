import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Clock3,
  Loader2,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Send,
} from "lucide-react";
import { api } from "../utils/api";
import { useData } from "../context/DataContext";
import { Field, InlineNotice, PageIntro } from "../components/ui";
import { isValidEgyptianMobile, isValidEmail, type FieldErrors } from "../utils/validation";

const MAIN_PHONE = "02 5550 0100";
const MAIN_PHONE_LINK = "tel:0255500100";
const CONTACT_EMAIL = "hello@shifaa.example";

export default function ContactPage() {
  const { branches, loading: branchesLoading, error: branchesError } = useData();
  const [form, setForm] = useState({ name: "", phone: "", email: "", message: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [submitError, setSubmitError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status !== "sent") return;
    successRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [status]);

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setSubmitError("");
    if (status === "sent") setStatus("idle");
  }

  function validate() {
    const next: FieldErrors = {};
    if (form.name.trim().length < 2) next.name = "اكتب اسمًا من حرفين على الأقل.";
    if (!isValidEgyptianMobile(form.phone)) next.phone = "رقم الهاتف يجب أن يبدأ بـ 01 ويتكون من 11 رقمًا.";
    if (!isValidEmail(form.email)) next.email = "اكتب بريدًا إلكترونيًا صالحًا أو اتركه فارغًا.";
    if (form.message.trim().length < 10) next.message = "اكتب رسالة من 10 أحرف على الأقل.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitError("");
    if (status === "sent") setStatus("idle");
    if (status === "sending") return;
    if (!validate()) {
      window.setTimeout(() => {
        const first = formRef.current?.querySelector<HTMLElement>(
          ".field-invalid input, .field-invalid textarea, .field-invalid select",
        );
        first?.focus();
        first?.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 0);
      return;
    }
    setStatus("sending");
    try {
      await api("/api/public/contact", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || undefined,
          message: form.message.trim(),
        }),
      });
      setStatus("sent");
      setForm({ name: "", phone: "", email: "", message: "" });
    } catch (error) {
      setStatus("idle");
      setSubmitError(error instanceof Error ? error.message : "تعذر إرسال الرسالة. حاول مرة أخرى.");
    }
  }

  return (
    <>
      <PageIntro
        eyebrow="تواصل معنا"
        title="يسعدنا الرد على استفسارك"
        text="أرسل رسالتك وسيتواصل معك فريق الفرع خلال ساعات العمل."
      />
      <section className="section">
        <div className="container contact-layout">
          <form className="form-card" onSubmit={submit} noValidate aria-busy={status === "sending"} ref={formRef}>
            <h2>أرسل استفسارك</h2>
            <p>
              املأ البيانات التالية وسنعود إليك خلال ساعات العمل. الحقول المعلّمة بـ
              <span aria-hidden="true"> *</span> مطلوبة.
            </p>
            <div ref={successRef}>
              {status === "sent" && (
                <InlineNotice tone="success">
                  تم إرسال رسالتك بنجاح. سيتواصل معك فريق الفرع في أقرب وقت.
                </InlineNotice>
              )}
            </div>
            {submitError && <InlineNotice tone="error">{submitError}</InlineNotice>}
            <Field label="الاسم" requiredMark error={errors.name}>
              <input
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                placeholder="اكتب اسمك"
                autoComplete="name"
                maxLength={80}
                required
                aria-invalid={Boolean(errors.name)}
              />
            </Field>
            <Field label="رقم الهاتف" requiredMark error={errors.phone} hint="مثال: 01012345678">
              <input
                value={form.phone}
                onChange={(event) => update("phone", event.target.value)}
                placeholder="01xxxxxxxxx"
                inputMode="tel"
                autoComplete="tel"
                maxLength={11}
                required
                dir="ltr"
                aria-invalid={Boolean(errors.phone)}
              />
            </Field>
            <Field label="البريد الإلكتروني" error={errors.email} hint="اختياري">
              <input
                type="email"
                value={form.email}
                onChange={(event) => update("email", event.target.value)}
                placeholder="name@example.com"
                autoComplete="email"
                maxLength={120}
                dir="ltr"
                aria-invalid={Boolean(errors.email)}
              />
            </Field>
            <Field label="رسالتك" requiredMark error={errors.message}>
              <textarea
                rows={5}
                value={form.message}
                onChange={(event) => update("message", event.target.value)}
                placeholder="كيف يمكننا مساعدتك؟"
                maxLength={2000}
                required
                aria-invalid={Boolean(errors.message)}
              />
            </Field>
            <button className="button" type="submit" disabled={status === "sending"}>
              {status === "sending" ? (
                <>
                  <Loader2 className="spin" size={16} aria-hidden="true" /> جارٍ الإرسال...
                </>
              ) : (
                <>
                  إرسال الرسالة <Send size={16} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <aside className="contact-aside" aria-label="بيانات التواصل والفروع">
            <section className="contact-info" aria-labelledby="contact-info-title">
              <h2 id="contact-info-title">بيانات التواصل</h2>
              <ul className="contact-methods">
                <li>
                  <span className="contact-method-icon" aria-hidden="true">
                    <Phone size={18} />
                  </span>
                  <span className="contact-method-copy">
                    <span className="contact-method-label">اتصل بنا</span>
                    <a className="contact-method-value" href={MAIN_PHONE_LINK} dir="ltr">
                      {MAIN_PHONE}
                    </a>
                  </span>
                </li>
                <li>
                  <span className="contact-method-icon" aria-hidden="true">
                    <Mail size={18} />
                  </span>
                  <span className="contact-method-copy">
                    <span className="contact-method-label">راسلنا</span>
                    <a className="contact-method-value" href={`mailto:${CONTACT_EMAIL}`} dir="ltr">
                      {CONTACT_EMAIL}
                    </a>
                  </span>
                </li>
                <li>
                  <span className="contact-method-icon" aria-hidden="true">
                    <Clock3 size={18} />
                  </span>
                  <span className="contact-method-copy">
                    <span className="contact-method-label">ساعات العمل</span>
                    <span className="contact-method-value">يوميًا، 8 صباحًا – 10 مساءً</span>
                  </span>
                </li>
              </ul>
              <div className="inline-notice info">
                للاستفسارات العاجلة، اتصل بالفرع مباشرة خلال ساعات العمل.
              </div>
            </section>

            <section className="contact-branches" aria-labelledby="contact-branches-title">
              <div className="contact-branches-head">
                <h2 id="contact-branches-title">فروعنا</h2>
                <Link className="text-link" to="/branches">
                  كل الفروع <ArrowLeft size={14} aria-hidden="true" />
                </Link>
              </div>
              {branchesLoading ? (
                <p className="contact-branches-status" role="status">
                  <Loader2 className="spin" size={16} aria-hidden="true" /> جارٍ تحميل الفروع...
                </p>
              ) : branchesError ? (
                <p className="contact-branches-status">
                  تعذر تحميل الفروع الآن. <Link className="text-link" to="/branches">عرض صفحة الفروع</Link>
                </p>
              ) : branches.length === 0 ? (
                <p className="contact-branches-status">
                  لا توجد فروع متاحة حاليًا. <Link className="text-link" to="/branches">عرض صفحة الفروع</Link>
                </p>
              ) : (
                <ul className="contact-branch-list">
                  {branches.map((branch) => (
                    <li key={branch.id}>
                      <b>{branch.name}</b>
                      <span className="contact-branch-address">
                        <MapPin size={14} aria-hidden="true" />
                        {branch.address}
                      </span>
                      <div className="contact-branch-actions">
                        <a href={`tel:${branch.phone.replaceAll(" ", "")}`}>
                          <Phone size={14} aria-hidden="true" />
                          <span dir="ltr">{branch.phone}</span>
                        </a>
                        <a
                          href={`https://maps.google.com/?q=${encodeURIComponent(branch.address)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`الاتجاهات إلى ${branch.name}`}
                        >
                          <Navigation size={14} aria-hidden="true" />
                          الاتجاهات
                        </a>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </section>
    </>
  );
}
