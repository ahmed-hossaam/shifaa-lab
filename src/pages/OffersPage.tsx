import { Link } from "react-router-dom";
import { ArrowLeft, BadgePercent, Check, HeartPulse } from "lucide-react";
import { useData } from "../context/DataContext";
import { EmptyState, ErrorState, LoadingState, PageIntro } from "../components/ui";
import { formatPrice } from "../utils/format";
import { normalizeArabic } from "../utils/normalizeArabic";

/** Strip a trailing quantity such as "× 2" from an included item. */
function itemName(value: string) {
  return value.replace(/[×x]\s*\d+\s*$/i, "").trim();
}

/**
 * Match package contents to catalogue tests without hard-coding prices.
 * The definite article is ignored so "سكر تراكمي" matches "السكر التراكمي".
 */
function matchKey(value: string) {
  return normalizeArabic(value)
    .split(/\s+/)
    .map((word) => word.replace(/^ال/, ""))
    .join(" ");
}

function itemQuantity(value: string) {
  const match = value.match(/[×x]\s*(\d+)/i);
  return match ? Number(match[1]) : 1;
}

export default function OffersPage() {
  const { offers, tests, loading, error, refresh } = useData();
  const activeOffers = offers.filter((offer) => offer.active);

  const testPriceByKey = new Map(tests.map((test) => [matchKey(test.name), test.price]));

  function verifiedSavings(offer: (typeof offers)[number]) {
    let individualTotal = 0;
    for (const item of offer.includes) {
      const price = testPriceByKey.get(matchKey(itemName(item)));
      if (price == null) return null;
      individualTotal += price * itemQuantity(item);
    }
    const savings = individualTotal - offer.price;
    return savings > 0 ? { individualTotal, savings } : null;
  }

  return (
    <>
      <PageIntro
        eyebrow="الباقات"
        title="باقات تجمع أكثر من تحليل في طلب واحد"
        text="راجع مكونات كل باقة وسعرها قبل الحجز. جميع الأسعار بالجنيه المصري."
      />
      <section className="section">
        <div className="container">
          {loading ? (
            <LoadingState label="جارٍ تحميل الباقات..." />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void refresh()} />
          ) : activeOffers.length === 0 ? (
            <EmptyState
              title="لا توجد باقات متاحة حاليًا"
              text="يمكنك حجز التحاليل من الدليل مباشرة، أو التواصل معنا لمعرفة العروض الحالية."
              action={
                <Link className="button button-small" to="/tests">
                  تصفّح التحاليل
                </Link>
              }
            />
          ) : (
            <div className="offer-grid">
              {activeOffers.map((offer) => {
                const savings = verifiedSavings(offer);
                return (
                  <article className="offer-card" key={offer.id}>
                    <span className="offer-symbol" aria-hidden="true">
                      <HeartPulse />
                    </span>
                    <h2>{offer.name}</h2>
                    <p>{offer.description}</p>
                    {offer.includes.length > 0 && (
                      <>
                        <h3 className="offer-list-title">تشمل الباقة</h3>
                        <ul>
                          {offer.includes.map((item) => (
                            <li key={item}>
                              <Check size={15} aria-hidden="true" /> {item}
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                    <div className="offer-footer">
                      {savings && (
                        <p className="offer-savings">
                          <BadgePercent size={15} aria-hidden="true" />
                          توفير {formatPrice(savings.savings)} جنيهًا مقارنة بشراء التحاليل
                          منفصلة ({formatPrice(savings.individualTotal)} جنيهًا)
                        </p>
                      )}
                      <div className="offer-price">
                        {formatPrice(offer.price)} <small>جنيهًا</small>
                      </div>
                      <Link className="button" to={`/booking?offer=${offer.id}`}>
                        احجز الباقة <ArrowLeft size={17} aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
