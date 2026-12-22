import { ArrowLeft, CalendarCheck2, ClipboardCheck, FlaskConical, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { PageIntro } from "../components/ui";

const features = [
  {
    icon: FlaskConical,
    title: "دليل تحاليل قابل للبحث",
    text: "راجع وصف كل تحليل ونوع العينة وتعليمات التحضير.",
  },
  {
    icon: CalendarCheck2,
    title: "حجز موعد في الفرع",
    text: "اختر الفرع والتاريخ والفترة المناسبة، ثم راجع ملخص الطلب.",
  },
  {
    icon: ClipboardCheck,
    title: "متابعة الطلب والنتائج",
    text: "تابع حالة الطلب واطّلع على النتائج بعد اعتمادها وإصدارها.",
  },
];

const steps = [
  {
    title: "اختر التحليل",
    text: "راجع الوصف والعينة وتعليمات التحضير قبل الحجز.",
  },
  {
    title: "احجز موعدًا",
    text: "حدد الفرع والتاريخ والفترة المناسبة لزيارتك.",
  },
  {
    title: "زور الفرع",
    text: "سجّل طلبك وسيتم إرشادك لإجراء سحب العينة.",
  },
  {
    title: "تابع النتيجة",
    text: "ستظهر في بوابة المريض بعد اعتمادها وإصدارها.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro
        eyebrow="عن المعمل"
        title="تجربة أوضح للتحاليل الطبية"
        text="جمعنا خطوات الحجز ومعلومات التحاليل ومتابعة النتائج في مكان واحد."
      />
      <section className="section">
        <div className="container about-layout">
          <div className="about-art" aria-hidden="true">
            <span className="about-big">ش</span>
            <span className="about-seal">
              <ShieldCheck size={26} />
              <small>
                بيانات
                <br />
                محمية
              </small>
            </span>
          </div>
          <div className="about-copy">
            <h2>معلومات واضحة قبل الزيارة</h2>
            <p className="about-lead">
              تعرض شفاء لاب التحاليل المتاحة مع نوع العينة وتعليمات التحضير ومدة النتيجة
              التقديرية. يمكنك اختيار الفرع المناسب وحجز موعد، ثم متابعة حالة الطلب من بوابة
              المريض.
            </p>
            <p>
              النتائج لا تظهر في بوابة المريض إلا بعد اعتمادها وإصدارها من فريق المعمل.
              الحساب مرتبط ببيانات المريض المسجلة فقط.
            </p>
            <ul className="about-points">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <li key={feature.title}>
                    <span className="about-point-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <span>
                      <b>{feature.title}</b>
                      <small>{feature.text}</small>
                    </span>
                  </li>
                );
              })}
            </ul>
            <div className="about-cta">
              <Link className="button" to="/booking">
                ابدأ بحجز موعد <ArrowLeft size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-soft" aria-labelledby="visit-steps-title">
        <div className="container">
          <div className="section-heading">
            <h2 id="visit-steps-title">كيف تبدأ زيارتك؟</h2>
            <p>أربع خطوات من اختيار التحليل حتى الاطلاع على النتيجة.</p>
          </div>
          <ol className="steps-list">
            {steps.map((step, index) => (
              <li key={step.title}>
                <span className="step-number" aria-hidden="true">
                  {index + 1}
                </span>
                <div>
                  <b>{step.title}</b>
                  <span>{step.text}</span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
