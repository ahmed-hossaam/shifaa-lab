import { ArrowLeft, CheckCircle2, Clock3, FlaskConical, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useData } from "../context/DataContext";
import { EmptyState, ErrorState, LoadingState } from "../components/ui";
import { formatPrice } from "../utils/format";

export default function HomePage() {
  const { tests, branches, offers, loading, error, refresh } = useData();
  const featuredOffer = offers.find((offer) => offer.active);

  return (
    <>
      <section className="hero hero-journal">
        <div className="container hero-layout">
          <div className="hero-copy">
            <span className="eyebrow">معمل تحاليل طبية</span>
            <h1>
              رعاية أوضح،
              <br />
              <em>من أول تحليل.</em>
            </h1>
            <p>
              تصفح التحاليل والأسعار، احجز في الفرع الأنسب لك، وتابع طلبك ونتائجك من بوابة المريض.
            </p>
            <div className="hero-actions">
              <Link className="button" to="/booking">
                احجز موعدًا <ArrowLeft size={17} aria-hidden="true" />
              </Link>
              <Link className="text-link hero-secondary" to="/tests">
                تصفّح دليل التحاليل <ArrowLeft size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="hero-note">
              <ShieldCheck size={16} aria-hidden="true" />
              معلومات التحضير والأسعار إرشادية، وفريق الفرع يؤكد التفاصيل قبل الزيارة.
            </div>
          </div>
          <figure className="hero-figure">
            <img
              src="/lab-still-life.svg"
              alt="رسم توضيحي لأدوات وأنابيب مختبر"
              width="820"
              height="650"
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
            <figcaption>
              <CheckCircle2 size={15} aria-hidden="true" />
              متابعة منظمة من الحجز حتى النتيجة
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="section task-section" aria-labelledby="task-title">
        <div className="container task-layout">
          <div className="task-intro">
            <h2 id="task-title">كيف يمكننا مساعدتك اليوم؟</h2>
            <p>اختر الخطوة التي تحتاجها، وستجد التفاصيل في مكان واحد.</p>
          </div>
          <div className="task-list">
            <Link to="/booking" className="task-row">
              <span className="task-icon">
                <FlaskConical size={19} aria-hidden="true" />
              </span>
              <span className="task-title">
                <b>احجز زيارة للمعمل</b>
                <small>اختر الفرع والتحاليل والوقت المناسب</small>
              </span>
              <ArrowLeft size={18} aria-hidden="true" />
            </Link>
            <Link to="/branches" className="task-row">
              <span className="task-icon">
                <MapPin size={19} aria-hidden="true" />
              </span>
              <span className="task-title">
                <b>اعرف أقرب فرع</b>
                <small>العناوين ومواعيد العمل وأرقام التواصل</small>
              </span>
              <ArrowLeft size={18} aria-hidden="true" />
            </Link>
            <Link to="/results" className="task-row">
              <span className="task-icon">
                <ShieldCheck size={19} aria-hidden="true" />
              </span>
              <span className="task-title">
                <b>تابع نتيجتك</b>
                <small>سجّل الدخول لعرض النتائج المرتبطة بحسابك</small>
              </span>
              <ArrowLeft size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <section className="section">
          <div className="container">
            <ErrorState message={error} onRetry={() => void refresh()} />
          </div>
        </section>
      )}

      <section className="section tests-section" aria-labelledby="featured-tests-title">
        <div className="container">
          <div className="section-heading editorial-heading">
            <div>
              <h2 id="featured-tests-title">تحاليل يطلبها المرضى كثيرًا</h2>
              <p>راجع وصف التحليل وتعليمات التحضير قبل الحجز.</p>
            </div>
            <Link className="text-link" to="/tests">
              كل التحاليل <ArrowLeft size={16} aria-hidden="true" />
            </Link>
          </div>
          {loading ? (
            <LoadingState label="جارٍ تحميل التحاليل..." />
          ) : tests.length === 0 ? (
            <EmptyState title="لا توجد تحاليل متاحة الآن" text="حاول تحديث الصفحة بعد قليل." />
          ) : (
            <div className="home-test-list">
              {tests.slice(0, 4).map((test) => (
                <article className="home-test-row" key={test.id}>
                  <div className="home-test-name">
                    <div className="home-test-heading">
                      <h3>{test.name}</h3>
                      <span className="home-test-category">{test.category}</span>
                    </div>
                    <p>{test.description}</p>
                  </div>
                  <span className="home-test-time">
                    <Clock3 size={14} aria-hidden="true" />
                    {test.duration}
                  </span>
                  <span className="home-test-price">
                    {formatPrice(test.price)} <small>جنيه</small>
                  </span>
                  <Link
                    to={`/booking?test=${test.id}`}
                    className="home-test-action"
                    aria-label={`احجز ${test.name}`}
                  >
                    <ArrowLeft size={17} aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {featuredOffer && (
        <section className="section offer-feature-section" aria-labelledby="featured-offer-title">
          <div className="container offer-feature">
            <div className="offer-feature-mark" aria-hidden="true">
              <FlaskConical size={32} />
            </div>
            <div className="offer-feature-copy">
              <h2 id="featured-offer-title">{featuredOffer.name}</h2>
              <p>{featuredOffer.description}</p>
              <Link className="text-link" to="/offers">
                مكونات الباقة والأسعار <ArrowLeft size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="offer-feature-price">
              <small>سعر الباقة</small>
              <strong>
                {formatPrice(featuredOffer.price)}
                <span>جنيهًا</span>
              </strong>
              <Link className="button button-light" to={`/booking?offer=${featuredOffer.id}`}>
                احجز الباقة <ArrowLeft size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      )}

      <section className="section branches-section" aria-labelledby="branches-title">
        <div className="container branches-layout">
          <div className="branches-heading">
            <h2 id="branches-title">أقرب إليك</h2>
            <p>تعرّف على مواعيد العمل وتواصل مع الفرع المناسب.</p>
            <Link className="text-link" to="/branches">
              عرض كل الفروع <ArrowLeft size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="home-branch-list">
            {loading ? (
              <LoadingState label="جارٍ تحميل الفروع..." />
            ) : branches.length === 0 ? (
              <EmptyState title="لا توجد فروع متاحة الآن" text="حاول تحديث الصفحة بعد قليل." />
            ) : (
              branches.slice(0, 3).map((branch) => (
                <article className="home-branch-row" key={branch.id}>
                  <div>
                    <h3>{branch.name}</h3>
                    <p>
                      <MapPin size={14} aria-hidden="true" />
                      {branch.address}
                    </p>
                    <p>
                      <Clock3 size={14} aria-hidden="true" />
                      {branch.hours}
                    </p>
                  </div>
                  <a href={`tel:${branch.phone.replaceAll(" ", "")}`} className="branch-call">
                    <Phone size={15} aria-hidden="true" /> اتصل
                  </a>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="section faq-section" aria-labelledby="faq-title">
        <div className="container faq-wrap">
          <div>
            <h2 id="faq-title">أسئلة قبل الزيارة</h2>
            <p>لو عندك سؤال محدد، تواصل معنا وسنوضح لك الخطوة التالية.</p>
            <Link className="text-link" to="/contact">
              اسألنا <ArrowLeft size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="faq-list">
            <details>
              <summary>
                هل أحتاج إلى حجز موعد قبل الزيارة؟<span aria-hidden="true">+</span>
              </summary>
              <p>
                الحجز الإلكتروني يساعد الفرع على الاستعداد لزيارتك. يمكنك أيضًا التواصل مع
                الفرع مباشرة لمعرفة المواعيد المتاحة.
              </p>
            </details>
            <details>
              <summary>
                هل كل التحاليل تحتاج إلى صيام؟<span aria-hidden="true">+</span>
              </summary>
              <p>
                تختلف تعليمات التحضير حسب التحليل والحالة. راجع تعليمات كل تحليل واسأل
                الطبيب أو فريق الفرع عن الإرشادات المناسبة لك.
              </p>
            </details>
            <details>
              <summary>
                كيف أطّلع على نتيجة تحليلي؟<span aria-hidden="true">+</span>
              </summary>
              <p>
                بعد اعتماد النتيجة وإصدارها، تظهر داخل بوابة المريض في حسابك.
              </p>
            </details>
          </div>
        </div>
      </section>
    </>
  );
}
