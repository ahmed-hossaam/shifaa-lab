import { Link } from "react-router-dom";
import { ArrowLeft, Check, Clock3, MapPin, Navigation, Phone } from "lucide-react";
import { useData } from "../context/DataContext";
import { EmptyState, ErrorState, LoadingState, PageIntro } from "../components/ui";

export default function BranchesPage() {
  const { branches, loading, error, refresh } = useData();

  return (
    <>
      <PageIntro
        eyebrow="فروعنا"
        title="اختر الفرع الأقرب إليك"
        text="العناوين ومواعيد العمل وخدمات كل فرع في مكان واحد."
      />
      <section className="section">
        <div className="container">
          {loading ? (
            <LoadingState label="جارٍ تحميل الفروع..." />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void refresh()} />
          ) : branches.length === 0 ? (
            <EmptyState
              title="لا توجد فروع متاحة حاليًا"
              text="لم تُضف فروع إلى الدليل بعد. تواصل معنا لمعرفة الخدمات المتاحة."
            />
          ) : (
            <div className="branch-grid">
              {branches.map((branch) => (
                <article className="branch-card" key={branch.id}>
                  <div className="branch-card-head">
                    <h2>{branch.name}</h2>
                    <span className="availability">
                      <Check size={13} aria-hidden="true" /> مفتوح
                    </span>
                  </div>
                  <p>
                    <MapPin size={16} aria-hidden="true" />
                    <span>{branch.address}</span>
                  </p>
                  <p>
                    <Clock3 size={16} aria-hidden="true" />
                    <span>{branch.hours}</span>
                  </p>
                  <p>
                    <Phone size={16} aria-hidden="true" />
                    <a href={`tel:${branch.phone.replaceAll(" ", "")}`} dir="ltr">
                      {branch.phone}
                    </a>
                  </p>
                  {branch.services?.length > 0 && (
                    <div className="branch-services">
                      <h3>الخدمات المتاحة</h3>
                      <ul>
                        {branch.services.map((service) => (
                          <li key={service}>
                            <Check size={14} aria-hidden="true" /> {service}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="card-actions">
                    <Link className="button" to={`/booking?branch=${branch.id}`}>
                      احجز في الفرع <ArrowLeft size={16} aria-hidden="true" />
                    </Link>
                    <a
                      className="button button-light branch-directions"
                      href={`https://maps.google.com/?q=${encodeURIComponent(branch.address)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`الاتجاهات إلى ${branch.name}`}
                    >
                      <Navigation size={16} aria-hidden="true" /> الاتجاهات
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
