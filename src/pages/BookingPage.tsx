import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Check, Clock3, MapPin, ShieldCheck, Trash2 } from "lucide-react";
import { useData } from "../context/DataContext";
import { EmptyState, ErrorState, Field, InlineNotice, LoadingState, PageIntro } from "../components/ui";
import { ApiError, api } from "../utils/api";
import { formatDate, formatPrice } from "../utils/format";
import {
  EGYPTIAN_MOBILE,
  isValidEmail,
  required,
  type FieldErrors,
} from "../utils/validation";
import type { Booking } from "../types";

const timeSlots = ["9 صباحًا - 12 ظهرًا", "12 ظهرًا - 4 مساءً", "4 مساءً - 8 مساءً"];
const steps = ["الفرع والتحاليل", "بياناتك", "مراجعة الطلب"];

function todayInput() {
  const date = new Date();
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function maxDateInput() {
  const date = new Date();
  date.setDate(date.getDate() + 180);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export default function BookingPage() {
  const data = useData();
  const [params] = useSearchParams();
  const [step, setStep] = useState(1);
  const [branchId, setBranchId] = useState(() => params.get("branch") || "");
  const [selected, setSelected] = useState<string[]>(() => {
    const initial: string[] = [];
    if (params.get("test")) initial.push(params.get("test")!);
    if (params.get("offer")) initial.push(params.get("offer")!);
    return initial;
  });
  const [info, setInfo] = useState({
    name: data.patient?.name || "",
    phone: data.patient?.phone || "",
    email: data.patient?.email || "",
    date: "",
    time: "",
    notes: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState("");
  const [busy, setBusy] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [duplicateReference, setDuplicateReference] = useState("");

  useEffect(() => {
    if (!data.patient) return;
    setInfo((current) => ({
      ...current,
      name: current.name || data.patient!.name,
      phone: current.phone || data.patient!.phone,
      email: current.email || data.patient!.email || "",
    }));
  }, [data.patient]);

  const selectedTests = useMemo(
    () => data.tests.filter((test) => selected.includes(test.id)),
    [data.tests, selected],
  );
  const selectedOffers = useMemo(
    () => data.offers.filter((offer) => selected.includes(offer.id)),
    [data.offers, selected],
  );

  const total = useMemo(
    () =>
      selectedTests.reduce((sum, test) => sum + test.price, 0) +
      selectedOffers.reduce((sum, offer) => sum + offer.price, 0),
    [selectedTests, selectedOffers],
  );

  const chosenBranch = data.branches.find((branch) => branch.id === branchId);

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
    setSubmitError("");
  }

  function updateInfo(field: keyof typeof info, value: string) {
    setInfo((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  }

  function validatePatientInfo() {
    const next: FieldErrors = {};
    if (!required(info.name)) next.name = "اكتب الاسم بالكامل.";
    if (!required(info.phone)) next.phone = "رقم الهاتف مطلوب.";
    else if (!EGYPTIAN_MOBILE.test(info.phone.trim())) {
      next.phone = "رقم الهاتف يجب أن يبدأ بـ 01 ويتكون من 11 رقمًا.";
    }
    if (!isValidEmail(info.email)) next.email = "اكتب بريدًا إلكترونيًا صالحًا أو اتركه فارغًا.";
    if (!info.date) next.date = "اختر تاريخ الزيارة.";
    else if (info.date < todayInput()) next.date = "اختر تاريخًا اليوم أو لاحقًا.";
    if (!info.time) next.time = "اختر الفترة المناسبة.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function goToReview() {
    setSubmitError("");
    if (validatePatientInfo()) setStep(3);
  }

  async function submit() {
    if (busy) return;
    if (!chosenBranch) {
      setStep(1);
      setSubmitError("اختر الفرع قبل إرسال الطلب.");
      return;
    }
    if (selected.length === 0) {
      setStep(1);
      setSubmitError("اختر تحليلًا أو باقة واحدة على الأقل.");
      return;
    }
    if (!validatePatientInfo()) {
      setStep(2);
      return;
    }

    setBusy(true);
    setSubmitError("");
    setDuplicateReference("");
    try {
      const created = await api<Booking>("/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          patientName: info.name.trim(),
          phone: info.phone.trim(),
          email: info.email.trim() || undefined,
          branchId,
          date: info.date,
          timeSlot: info.time,
          notes: info.notes.trim() || undefined,
          testIds: selectedTests.map((test) => test.id),
          offerIds: selectedOffers.map((offer) => offer.id),
        }),
      });
      setBooking(created);
      await data.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409 && error.data?.reference) {
        setDuplicateReference(error.data.reference);
        setSubmitError(
          "يوجد طلب مطابق تم استلامه بالفعل. استخدم رقم الطلب التالي للمتابعة بدل إرسال طلب مكرر.",
        );
      } else {
        setSubmitError(error instanceof Error ? error.message : "تعذر إرسال الحجز. حاول مرة أخرى.");
      }
    } finally {
      setBusy(false);
    }
  }

  function resetBooking() {
    setBooking(null);
    setStep(1);
    setSelected([]);
    setBranchId("");
    setInfo({
      name: data.patient?.name || "",
      phone: data.patient?.phone || "",
      email: data.patient?.email || "",
      date: "",
      time: "",
      notes: "",
    });
  }

  if (booking) {
    return (
      <>
        <PageIntro eyebrow="تم الحجز" title="وصلنا طلبك بنجاح" />
        <section className="section">
          <div className="container booking-layout">
            <div className="confirmation">
              <span className="confirm-icon" aria-hidden="true">
                <Check size={34} />
              </span>
              <h2>شكرًا لك يا {booking.patientName}</h2>
              <p>
                رقم طلب الحجز <b className="reference-code">{booking.reference}</b>. احتفظ به
                لمتابعة الطلب.
              </p>
              <div className="confirm-summary">
                <span>
                  <MapPin size={15} aria-hidden="true" /> {booking.branch?.name}
                </span>
                <span>
                  <Clock3 size={15} aria-hidden="true" /> {formatDate(booking.date)} — {booking.timeSlot}
                </span>
                <span>الاختيارات: {(booking.items || []).map((item) => item.name).join("، ")}</span>
              </div>
              <InlineNotice tone="success">
                {data.patient
                  ? "تم حفظ الطلب في حسابك. يمكنك متابعته من بوابة المريض."
                  : "تم حفظ الطلب. سيتواصل معك فريق الفرع لتأكيد الموعد، واحتفظ برقم الحجز للرجوع إليه."}
              </InlineNotice>
              <div className="confirmation-actions">
                {data.patient ? (
                  <Link className="button" to="/portal">
                    متابعة في بوابة المريض
                  </Link>
                ) : (
                  <Link className="button" to="/">
                    العودة للرئيسية
                  </Link>
                )}
                <button type="button" className="button button-light" onClick={resetBooking}>
                  حجز آخر
                </button>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageIntro
        eyebrow="حجز موعد"
        title="موعدك يبدأ من هنا"
        text="اختر الفرع والتحاليل، أدخل بياناتك، ثم راجع الطلب قبل إرساله."
      />
      <section className="section">
        <div className="container booking-layout">
          <ol className="stepper" aria-label="خطوات الحجز">
            {steps.map((label, index) => {
              const value = index + 1;
              return (
                <li
                  key={label}
                  className={step === value ? "active" : step > value ? "done" : ""}
                  aria-current={step === value ? "step" : undefined}
                >
                  <span className="stepper-dot">
                    {step > value ? <Check size={15} aria-hidden="true" /> : value}
                  </span>
                  <small>{label}</small>
                </li>
              );
            })}
          </ol>

          <div className="booking-progress" aria-hidden="true">
            <span style={{ width: `${((step - 1) / (steps.length - 1)) * 100}%` }} />
          </div>

          <div className="form-card booking-card">
            {data.loading ? (
              <LoadingState label="جارٍ تحميل الفروع والتحاليل..." />
            ) : data.error ? (
              <ErrorState message={data.error} onRetry={() => void data.refresh()} />
            ) : data.branches.length === 0 || data.tests.length === 0 ? (
              <EmptyState
                title="الحجز غير متاح الآن"
                text="لا توجد فروع أو تحاليل متاحة حاليًا. حاول تحديث الصفحة بعد قليل."
              />
            ) : (
              <>
                {step === 1 && (
                  <>
                    <h2>الفرع والتحاليل</h2>
                    <Field label="الفرع الأقرب إليك" requiredMark error={errors.branch}>
                      <select value={branchId} onChange={(event) => setBranchId(event.target.value)}>
                        <option value="">اختر الفرع</option>
                        {data.branches.map((branch) => (
                          <option key={branch.id} value={branch.id}>
                            {branch.name} — {branch.address}
                          </option>
                        ))}
                      </select>
                    </Field>

                    <fieldset className="selection-fieldset">
                      <legend>اختر تحليلًا أو باقة</legend>
                      <div className="selection-list">
                        {data.tests.map((test) => (
                          <label className="check-row" key={test.id}>
                            <input
                              type="checkbox"
                              checked={selected.includes(test.id)}
                              onChange={() => toggle(test.id)}
                            />
                            <span>
                              <b>{test.name}</b>
                              <small>
                                {test.category} · {test.duration}
                              </small>
                            </span>
                            <em>{formatPrice(test.price)} جنيه</em>
                          </label>
                        ))}
                        {data.offers
                          .filter((offer) => offer.active)
                          .map((offer) => (
                            <label className="check-row" key={offer.id}>
                              <input
                                type="checkbox"
                                checked={selected.includes(offer.id)}
                                onChange={() => toggle(offer.id)}
                              />
                              <span>
                                <b>{offer.name}</b>
                                <small>باقة تشمل {offer.includes.length} تحاليل</small>
                              </span>
                              <em>{formatPrice(offer.price)} جنيه</em>
                            </label>
                          ))}
                      </div>
                    </fieldset>

                    {selected.length > 0 && (
                      <div className="selected-summary">
                        <div className="selected-summary-head">
                          <b>اختياراتك ({selected.length})</b>
                          <span>{formatPrice(total)} جنيه</span>
                        </div>
                        <ul>
                          {[...selectedTests, ...selectedOffers].map((item) => (
                            <li key={item.id}>
                              <span>{item.name}</span>
                              <button
                                type="button"
                                onClick={() => toggle(item.id)}
                                aria-label={`إزالة ${item.name}`}
                              >
                                <Trash2 size={14} aria-hidden="true" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="button-row">
                      <span className="field-hint">
                        {!branchId
                          ? "اختر الفرع أولًا للمتابعة."
                          : selected.length === 0
                            ? "اختر تحليلًا أو باقة واحدة على الأقل."
                            : `${selected.length} اختيار — الإجمالي ${formatPrice(total)} جنيه`}
                      </span>
                      <button
                        className="button"
                        disabled={!branchId || selected.length === 0}
                        onClick={() => setStep(2)}
                      >
                        التالي <ArrowLeft size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}

                {step === 2 && (
                  <>
                    <h2>بياناتك</h2>
                    <Field label="الاسم بالكامل" requiredMark error={errors.name}>
                      <input
                        value={info.name}
                        onChange={(event) => updateInfo("name", event.target.value)}
                        placeholder="اكتب اسمك"
                        autoComplete="name"
                        aria-invalid={Boolean(errors.name)}
                      />
                    </Field>
                    <Field
                      label="رقم الهاتف"
                      requiredMark
                      error={errors.phone}
                      hint="رقم مصري يبدأ بـ 01 ويتكون من 11 رقمًا."
                    >
                      <input
                        inputMode="tel"
                        value={info.phone}
                        onChange={(event) => updateInfo("phone", event.target.value)}
                        placeholder="01xxxxxxxxx"
                        autoComplete="tel"
                        dir="ltr"
                        aria-invalid={Boolean(errors.phone)}
                      />
                    </Field>
                    <Field label="البريد الإلكتروني" error={errors.email} hint="اختياري">
                      <input
                        type="email"
                        value={info.email}
                        onChange={(event) => updateInfo("email", event.target.value)}
                        placeholder="name@example.com"
                        autoComplete="email"
                        dir="ltr"
                        aria-invalid={Boolean(errors.email)}
                      />
                    </Field>
                    <div className="field-grid">
                      <Field label="تاريخ الزيارة" requiredMark error={errors.date}>
                        <input
                          type="date"
                          min={todayInput()}
                          max={maxDateInput()}
                          value={info.date}
                          onChange={(event) => updateInfo("date", event.target.value)}
                          aria-invalid={Boolean(errors.date)}
                        />
                      </Field>
                      <Field label="الفترة المفضلة" requiredMark error={errors.time}>
                        <select
                          value={info.time}
                          onChange={(event) => updateInfo("time", event.target.value)}
                          aria-invalid={Boolean(errors.time)}
                        >
                          <option value="">اختر الفترة</option>
                          {timeSlots.map((slot) => (
                            <option key={slot}>{slot}</option>
                          ))}
                        </select>
                      </Field>
                    </div>
                    <Field label="ملاحظات إضافية" hint="اختياري">
                      <textarea
                        rows={3}
                        value={info.notes}
                        onChange={(event) => updateInfo("notes", event.target.value)}
                        placeholder="أي تفاصيل تود أن يعرفها فريق الفرع"
                      />
                    </Field>
                    <div className="button-row">
                      <button className="button button-light" onClick={() => setStep(1)}>
                        السابق
                      </button>
                      <button className="button" onClick={goToReview}>
                        مراجعة الطلب <ArrowLeft size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}

                {step === 3 && (
                  <>
                    <h2>راجع طلبك قبل الإرسال</h2>
                    <div className="review-list">
                      <p>
                        <b>الفرع</b>
                        <span>{chosenBranch?.name}</span>
                      </p>
                      <p>
                        <b>التاريخ والفترة</b>
                        <span>
                          {formatDate(info.date)} — {info.time}
                        </span>
                      </p>
                      <p>
                        <b>التحاليل والباقات</b>
                        <span>{[...selectedTests, ...selectedOffers].map((item) => item.name).join("، ")}</span>
                      </p>
                      <p>
                        <b>بيانات المريض</b>
                        <span>
                          {info.name} — <span dir="ltr">{info.phone}</span>
                          {info.email ? ` — ${info.email}` : ""}
                        </span>
                      </p>
                      {info.notes && (
                        <p>
                          <b>ملاحظات</b>
                          <span>{info.notes}</span>
                        </p>
                      )}
                      <p>
                        <b>الإجمالي التقديري</b>
                        <span>{formatPrice(total)} جنيه</span>
                      </p>
                    </div>
                    <InlineNotice>
                      <ShieldCheck size={15} aria-hidden="true" /> السعر تقديري، ويتم تأكيده مع
                      فريق الفرع عند الزيارة.
                    </InlineNotice>
                    {submitError && (
                      <div className="error-msg" role="alert">
                        {submitError}
                        {duplicateReference && (
                          <div className="duplicate-reference">
                            رقم الطلب السابق: <b dir="ltr">{duplicateReference}</b>
                          </div>
                        )}
                      </div>
                    )}
                    <div className="button-row">
                      <button className="button button-light" onClick={() => setStep(2)}>
                        تعديل البيانات
                      </button>
                      <button className="button" disabled={busy} onClick={submit}>
                        {busy ? "جارٍ الإرسال..." : "إرسال طلب الحجز"}
                        <ArrowLeft size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
