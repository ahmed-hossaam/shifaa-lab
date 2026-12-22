import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  Check,
  Clock3,
  Droplet,
  Filter,
  FlaskConical,
  Gauge,
  Search,
  ShieldAlert,
  Sun,
  Utensils,
  Waypoints,
  X,
} from "lucide-react";
import { useData } from "../context/DataContext";
import { EmptyState, ErrorState, LoadingState, PageIntro } from "../components/ui";
import { normalizeArabic } from "../utils/normalizeArabic";
import { formatPrice } from "../utils/format";
import type { Test } from "../types";

function categoryIcon(category: string) {
  if (category.includes("الدم")) return Droplet;
  if (category.includes("السكر")) return Gauge;
  if (category.includes("الهرمون")) return Waypoints;
  if (category.includes("الفيتامين")) return Sun;
  if (category.includes("الالتهاب")) return ShieldAlert;
  if (category.includes("الكبد")) return Activity;
  return FlaskConical;
}

function TestCard({ test }: { test: Test }) {
  const [open, setOpen] = useState(false);
  const Icon = categoryIcon(test.category);
  const panelId = `test-details-${test.id}`;

  return (
    <article className="test-card">
      <div className="test-card-top">
        <span className="test-icon" aria-hidden="true">
          <Icon size={19} />
        </span>
        <span className="tag">{test.category}</span>
        <span className="availability">
          <Check size={13} aria-hidden="true" /> متاح
        </span>
      </div>
      <h2>{test.name}</h2>
      <p>{test.description}</p>
      <div className="test-facts">
        <span>
          <Droplet size={14} aria-hidden="true" /> {test.specimen || "حسب التعليمات"}
        </span>
        <span>
          <Utensils size={14} aria-hidden="true" /> {test.fasting || "حسب الطبيب"}
        </span>
        <span>
          <Clock3 size={14} aria-hidden="true" /> {test.duration || "حسب التحليل"}
        </span>
      </div>
      <div className="test-footer">
        <div className="test-price">
          {formatPrice(test.price)} <small>جنيه</small>
        </div>
        <div className="test-actions">
          <Link className="button button-small" to={`/booking?test=${test.id}`}>
            احجز التحليل <ArrowLeft size={15} aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="button button-light button-small"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "إخفاء التفاصيل" : "التجهيز والتفاصيل"}
          </button>
        </div>
      </div>
      {open && (
        <div className="test-details-panel" id={panelId}>
          <dl>
            <div>
              <dt>العينة</dt>
              <dd>{test.specimen || "حسب تعليمات الفرع"}</dd>
            </div>
            <div>
              <dt>التجهيز</dt>
              <dd>{test.prep || "لا توجد تجهيزات خاصة."}</dd>
            </div>
            <div>
              <dt>الصيام</dt>
              <dd>{test.fasting || "حسب تعليمات الطبيب."}</dd>
            </div>
            <div>
              <dt>المدة التقديرية</dt>
              <dd>{test.duration || "تختلف حسب التحليل."}</dd>
            </div>
          </dl>
          <small>معلومات إرشادية — اتبع تعليمات المختص أو طبيبك.</small>
        </div>
      )}
    </article>
  );
}

export default function TestsPage() {
  const { tests, loading, error, refresh } = useData();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("الكل");

  const categories = useMemo(
    () => ["الكل", ...Array.from(new Set(tests.map((test) => test.category)))],
    [tests],
  );

  const filtered = useMemo(() => {
    const normalizedQuery = normalizeArabic(query.trim());
    return tests.filter((test) => {
      const inCategory = category === "الكل" || test.category === category;
      const matchesQuery =
        !normalizedQuery ||
        normalizeArabic(`${test.name} ${test.description} ${test.category}`).includes(normalizedQuery);
      return inCategory && matchesQuery;
    });
  }, [tests, query, category]);

  const isFiltering = query.trim().length > 0 || category !== "الكل";

  function resetFilters() {
    setQuery("");
    setCategory("الكل");
  }

  return (
    <>
      <PageIntro
        eyebrow="دليل التحاليل"
        title="تعرّف على التحليل قبل الحجز"
        text="ابحث باسم التحليل أو التصنيف، وراجع العينة وتعليمات التحضير والسعر."
      />
      <section className="section">
        <div className="container">
          <div className="catalog-tools">
            <label className="searchbox">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="ابحث باسم التحليل"
                aria-label="ابحث باسم التحليل"
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => setQuery("")}
                  aria-label="مسح البحث"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </label>
            <label className="select-wrap">
              <Filter size={16} aria-hidden="true" />
              <span className="sr-only">تصنيف التحليل</span>
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                {categories.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>

          {!loading && !error && tests.length > 0 && (
            <div className="catalog-summary">
              <span>
                {filtered.length} {filtered.length === 1 ? "تحليل" : "تحليل"}
              </span>
              {isFiltering && (
                <button type="button" className="text-link" onClick={resetFilters}>
                  مسح الفلاتر
                </button>
              )}
            </div>
          )}

          {loading ? (
            <LoadingState label="جارٍ تحميل دليل التحاليل..." />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void refresh()} />
          ) : tests.length === 0 ? (
            <EmptyState
              title="لا توجد تحاليل متاحة حاليًا"
              text="لم يُضف أي تحليل إلى الدليل بعد. يمكنك التواصل مع الفرع لمعرفة المتاح."
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              variant="search"
              title="لا توجد نتائج مطابقة"
              text="جرّب كلمة بحث مختلفة أو أعد ضبط التصنيف."
              action={
                <button type="button" className="button button-small" onClick={resetFilters}>
                  مسح الفلاتر
                </button>
              }
            />
          ) : (
            <div className="test-grid">
              {filtered.map((test) => (
                <TestCard key={test.id} test={test} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
