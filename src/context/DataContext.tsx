import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Booking, Branch, LabResult, Offer, Patient, Test, User } from "../types";
import { ApiError, api, clearAuth, getStoredUser, setAuth } from "../utils/api";

type StoredSession =
  | { kind: "user"; user: User }
  | { kind: "patient"; patient: Patient };

type Data = {
  tests: Test[];
  branches: Branch[];
  offers: Offer[];
  bookings: Booking[];
  results: LabResult[];
  staff: User | null;
  patient: Patient | null;
  sessionReady: boolean;
  loading: boolean;
  error: string | null;
  adminLoading: boolean;
  adminError: string | null;
  refresh: () => Promise<void>;
  refreshAdmin: () => Promise<void>;
  loginStaff: (email: string, password: string) => Promise<void>;
  loginPatient: (email: string, password: string) => Promise<void>;
  registerPatient: (name: string, email: string, phone: string, password: string) => Promise<void>;
  logout: () => void;
};

const C = createContext<Data | null>(null);

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "تعذر تحميل البيانات. حاول مرة أخرى.";
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [tests, setTests] = useState<Test[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [results, setResults] = useState<LabResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [sessionReady, setSessionReady] = useState(false);

  const stored = getStoredUser<StoredSession>();
  const [staff, setStaff] = useState<User | null>(stored?.kind === "user" ? stored.user : null);
  const [patient, setPatient] = useState<Patient | null>(
    stored?.kind === "patient" ? stored.patient : null,
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextTests, nextBranches, nextOffers] = await Promise.all([
        api<Test[]>("/api/public/tests"),
        api<Branch[]>("/api/public/branches"),
        api<Offer[]>("/api/public/offers"),
      ]);
      setTests(nextTests);
      setBranches(nextBranches);
      setOffers(nextOffers);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAdmin = useCallback(async () => {
    if (!staff) return;
    setAdminLoading(true);
    setAdminError(null);
    try {
      const [nextBookings, nextResults] = await Promise.all([
        api<Booking[]>("/api/admin/bookings"),
        api<LabResult[]>("/api/admin/results"),
      ]);
      setBookings(nextBookings);
      setResults(nextResults);
    } catch (requestError) {
      setAdminError(errorMessage(requestError));
    } finally {
      setAdminLoading(false);
    }
  }, [staff]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (staff) void refreshAdmin();
  }, [staff, refreshAdmin]);

  useEffect(() => {
    let cancelled = false;

    async function validateSession() {
      const session = getStoredUser<StoredSession>();
      if (!session) {
        setSessionReady(true);
        return;
      }
      try {
        await api("/api/auth/me");
      } catch (requestError) {
        if (!cancelled && requestError instanceof ApiError && requestError.status === 401) {
          clearAuth();
          setStaff(null);
          setPatient(null);
        }
      } finally {
        if (!cancelled) setSessionReady(true);
      }
    }

    void validateSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const loginStaff = async (email: string, password: string) => {
    const data = await api<{ token: string; user: User }>("/api/auth/staff/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setAuth(data.token, { kind: "user", user: data.user });
    setStaff(data.user);
    setPatient(null);
    setSessionReady(true);
  };

  const loginPatient = async (email: string, password: string) => {
    const data = await api<{ token: string; patient: Patient }>("/api/auth/patient/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setAuth(data.token, { kind: "patient", patient: data.patient });
    setPatient(data.patient);
    setStaff(null);
    setSessionReady(true);
  };

  const registerPatient = async (name: string, email: string, phone: string, password: string) => {
    const data = await api<{ token: string; patient: Patient }>("/api/auth/patient/register", {
      method: "POST",
      body: JSON.stringify({ name, email, phone, password }),
    });
    setAuth(data.token, { kind: "patient", patient: data.patient });
    setPatient(data.patient);
    setStaff(null);
    setSessionReady(true);
  };

  const logout = () => {
    clearAuth();
    setStaff(null);
    setPatient(null);
    setBookings([]);
    setResults([]);
  };

  return (
    <C.Provider
      value={{
        tests,
        branches,
        offers,
        bookings,
        results,
        staff,
        patient,
        sessionReady,
        loading,
        error,
        adminLoading,
        adminError,
        refresh,
        refreshAdmin,
        loginStaff,
        loginPatient,
        registerPatient,
        logout,
      }}
    >
      {children}
    </C.Provider>
  );
}

export function useData() {
  const data = useContext(C);
  if (!data) throw new Error("DataProvider is missing");
  return data;
}
