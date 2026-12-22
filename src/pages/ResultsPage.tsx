import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download, FileText, ShieldCheck } from "lucide-react";
import { useData } from "../context/DataContext";
import { EmptyState, ErrorState, InlineNotice, LoadingState, PageIntro, StatusBadge } from "../components/ui";
import { api, downloadFile } from "../utils/api";
import { formatDate } from "../utils/format";
import type { LabResult } from "../types";

export default function ResultsPage() {
  const { patient } = useData();
  const [results, setResults] = useState<LabResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [openResult, setOpenResult] = useState<string | null>(null);

  async function load() {
    if (!patient) return;
    setLoading(true);
    setError("");
    try {
      const list = await api<LabResult[]>("/api/patient/results");
      setResults(list);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "تعذر تحميل النتائج.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [patient?.id]);

  async function download(result: LabResult) {
    setDownloadError("");
    try {
      await downloadFile(`/api/patient/results/${result.id}/report`, `${result.resultCode}.pdf`);
    } catch (requestError) {
      setDownloadError(requestError instanceof Error ? requestError.message : "تعذر تحميل التقرير.");
    }
  }

  if (!patient) {
    return (
      <>
        <PageIntro
          eyebrow="نتائج التحاليل"
          title="نتيجتك في مكان آمن"
          text="سجّل الدخول إلى بوابة المريض لعرض النتائج المرتبطة بحسابك."
        />
        <section className="section">
          <div className="container results-layout">
            <div className="security-note">
              <ShieldCheck size={26} aria-hidden="true" />
              <h2>النتائج متاحة بعد تسجيل الدخول</h2>
              <p>
                لا نعرض النتائج بالبحث برقم الطلب فقط، حتى لا يطّلع شخص آخر على بيانات
                طبية لا تخصه. سجّل الدخول بالحساب المرتبط بالحجز.
              </p>
              <div className="confirmation-actions">
                <Link className="button" to="/portal">
                  تسجيل الدخول
                </Link>
                <Link className="button button-light" to="/portal?tab=register">
                  إنشاء حساب
                </Link>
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
        eyebrow="نتائج التحاليل"
        title="النتائج المعتمدة"
        text="تظهر هنا النتائج التي اعتمدها فريق المعمل وأصدرها لحسابك."
      />
      <section className="section">
        <div className="container results-layout">
          {loading ? (
            <LoadingState label="جارٍ تحميل نتائجك..." />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void load()} />
          ) : results.length === 0 ? (
            <EmptyState
              title="لا توجد نتائج معتمدة بعد"
              text="ستظهر النتيجة هنا بعد اعتمادها وإصدارها. يمكنك متابعة حالة الطلب من بوابة المريض."
              action={
                <Link className="button button-small" to="/portal">
                  بوابة المريض
                </Link>
              }
            />
          ) : (
            <>
              {downloadError && <InlineNotice tone="error">{downloadError}</InlineNotice>}
              <div className="result-list">
                {results.map((result) => (
                  <article className="result-card" key={result.id}>
                    <div className="result-card-head">
                      <div>
                        <h2>{result.resultCode}</h2>
                        <p>
                          {result.order?.orderNumber || "—"} · {formatDate(result.releasedAt || result.createdAt)}
                        </p>
                      </div>
                      <StatusBadge status={result.status} />
                    </div>
                    <div className="result-card-actions">
                      <button
                        type="button"
                        className="button button-small button-outline"
                        onClick={() => setOpenResult(openResult === result.id ? null : result.id)}
                        aria-expanded={openResult === result.id}
                      >
                        <FileText size={15} aria-hidden="true" />
                        {openResult === result.id ? "إخفاء التفاصيل" : "عرض التفاصيل"}
                      </button>
                      {result.reportFile && (
                        <button
                          type="button"
                          className="button button-small"
                          onClick={() => void download(result)}
                        >
                          <Download size={15} aria-hidden="true" /> تحميل PDF
                        </button>
                      )}
                    </div>
                    {openResult === result.id && (
                      <div className="result-report">
                        {result.notes && <p className="result-notes">{result.notes}</p>}
                        <div className="table-scroll">
                          <table>
                            <thead>
                              <tr>
                                <th>التحليل</th>
                                <th>النتيجة</th>
                                <th>الوحدة</th>
                                <th>المرجع</th>
                                <th>الحالة</th>
                              </tr>
                            </thead>
                            <tbody>
                              {result.items.map((item, index) => (
                                <tr key={`${result.id}-${index}`}>
                                  <td>{item.testName}</td>
                                  <td>{item.value}</td>
                                  <td>{item.unit || "—"}</td>
                                  <td>{item.referenceRange || "—"}</td>
                                  <td>{item.flag || item.status || "—"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <p className="result-footer">
                          لأي استفسار طبي، راجع طبيبك المختص.
                        </p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
