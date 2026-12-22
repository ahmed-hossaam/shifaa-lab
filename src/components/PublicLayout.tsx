import { useEffect, useState, type ReactNode } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { ArrowLeft, Clock3, LogOut, Menu, Moon, Phone, ShieldCheck, Sun, User, X } from "lucide-react";
import { useData } from "../context/DataContext";
import { Brand } from "./ui";

const navigation = [
  ["الرئيسية", "/"],
  ["التحاليل", "/tests"],
  ["الفروع", "/branches"],
  ["الباقات", "/offers"],
  ["عن المعمل", "/about"],
  ["تواصل معنا", "/contact"],
] as const;

export function PublicLayout({
  theme,
  setTheme,
  children,
}: {
  theme: string;
  setTheme: (value: string) => void;
  children: ReactNode;
}) {
  const { patient, logout } = useData();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div className="site">
      <a className="skip-link" href="#main-content">
        تخطي إلى المحتوى
      </a>
      <header className="header">
        <div className="container navrow">
          <Brand />
          <nav
            id="public-navigation"
            aria-label="التنقل الرئيسي"
            className={`navlinks ${menuOpen ? "show" : ""}`}
          >
            {navigation.map(([label, url]) => (
              <NavLink key={url} to={url} end={url === "/"}>
                {label}
              </NavLink>
            ))}
            <div className="navlinks-mobile-actions">
              <Link to="/booking" className="button">
                احجز موعدك
              </Link>
              <Link to="/results" className="button button-light">
                نتائج التحاليل
              </Link>
            </div>
          </nav>
          <div className="navactions">
            <button
              className="iconbutton"
              type="button"
              title={theme === "light" ? "تفعيل الوضع الداكن" : "تفعيل الوضع الفاتح"}
              aria-label={theme === "light" ? "تفعيل الوضع الداكن" : "تفعيل الوضع الفاتح"}
              aria-pressed={theme === "dark"}
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            >
              {theme === "light" ? <Moon size={19} aria-hidden="true" /> : <Sun size={19} aria-hidden="true" />}
            </button>
            {patient ? (
              <>
                <Link className="button button-small button-outline" to="/portal" aria-label="بوابة المريض">
                  <User size={15} aria-hidden="true" /> <span>بوابتي</span>
                </Link>
                {location.pathname !== "/portal" && (
                  <button
                    className="iconbutton logout-button"
                    type="button"
                    aria-label="تسجيل الخروج"
                    title="تسجيل الخروج"
                    onClick={logout}
                  >
                    <LogOut size={18} aria-hidden="true" />
                  </button>
                )}
              </>
            ) : (
              <Link className="button button-small" to="/booking">
                احجز موعدك <ArrowLeft size={16} aria-hidden="true" />
              </Link>
            )}
            <button
              className="iconbutton mobile-toggle"
              type="button"
              aria-label={menuOpen ? "إغلاق القائمة" : "فتح القائمة"}
              aria-expanded={menuOpen}
              aria-controls="public-navigation"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
          </div>
        </div>
        <div className="demo-strip">
          <ShieldCheck size={14} aria-hidden="true" />
          <span>هذه نسخة تجريبية لعرض المشروع، وتستخدم بيانات توضيحية.</span>
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
        {children}
      </main>

      <footer className="footer">
        <div className="container footer-main">
          <div className="footer-brand">
            <Brand />
            <p>احجز تحاليلك، اعرف أقرب فرع، وتابع نتائجك من مكان واحد.</p>
          </div>
          <div>
            <h2>روابط سريعة</h2>
            {navigation.slice(1, 5).map(([label, url]) => (
              <Link key={url} to={url}>
                {label}
              </Link>
            ))}
          </div>
          <div>
            <h2>خدمات المرضى</h2>
            <Link to="/booking">احجز موعدك</Link>
            <Link to="/results">نتائج التحاليل</Link>
            <Link to="/portal">بوابة المريض</Link>
          </div>
          <div>
            <h2>التواصل</h2>
            <p>
              <Phone size={15} aria-hidden="true" /> <a href="tel:0255500100">02 5550 0100</a>
            </p>
            <p>
              <Clock3 size={15} aria-hidden="true" /> يوميًا، 8 صباحًا – 10 مساءً
            </p>
            <Link className="admin-link" to="/admin">
              دخول الموظفين
            </Link>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© 2026 شفاء لاب</span>
        </div>
      </footer>
    </div>
  );
}
