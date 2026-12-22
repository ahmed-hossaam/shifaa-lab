import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { DataProvider } from "./context/DataContext";
import { PublicLayout } from "./components/PublicLayout";
import HomePage from "./pages/HomePage";
import TestsPage from "./pages/TestsPage";
import BranchesPage from "./pages/BranchesPage";
import OffersPage from "./pages/OffersPage";
import AboutPage from "./pages/AboutPage";
import ContactPage from "./pages/ContactPage";
import BookingPage from "./pages/BookingPage";
import ResultsPage from "./pages/ResultsPage";
import PortalPage from "./pages/PortalPage";
import AdminPage from "./pages/admin/AdminPage";
import { keys, readStore, writeStore } from "./utils/storage";

export default function App() {
  const [theme, setTheme] = useState(() =>
    readStore(
      keys.theme,
      window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
    ),
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    writeStore(keys.theme, theme);
  }, [theme]);

  return (
    <DataProvider>
      <Routes>
        <Route path="/admin/*" element={<AdminPage />} />
        <Route
          path="*"
          element={
            <PublicLayout theme={theme} setTheme={setTheme}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/tests" element={<TestsPage />} />
                <Route path="/branches" element={<BranchesPage />} />
                <Route path="/offers" element={<OffersPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/booking" element={<BookingPage />} />
                <Route path="/results" element={<ResultsPage />} />
                <Route path="/portal" element={<PortalPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </PublicLayout>
          }
        />
      </Routes>
    </DataProvider>
  );
}
