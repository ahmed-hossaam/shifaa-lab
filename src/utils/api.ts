const TOKEN_KEY = "shifaa.token";
const USER_KEY = "shifaa.user";
const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function withBase(path: string) {
  return path.startsWith("http") ? path : `${API_BASE}${path}`;
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuth(token: string, user: unknown) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getStoredUser<T = any>(): T | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(message: string, status: number, data: any) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers || {});
  if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(withBase(path), { ...init, headers });
  } catch {
    throw new ApiError("تعذر الاتصال بالخادم. تحقق من الشبكة وحاول مرة أخرى.", 0, null);
  }

  const text = await response.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    throw new ApiError(data?.error || `فشل الطلب (${response.status})`, response.status, data);
  }

  return data as T;
}

/** Downloads an authenticated file (such as a result PDF) as a blob. */
export async function downloadFile(path: string, filename: string) {
  const token = getToken();
  const response = await fetch(withBase(path), {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    let message = "تعذر تحميل الملف.";
    try {
      const data = await response.json();
      if (data?.error) message = data.error;
    } catch {
      /* keep the generic message */
    }
    throw new ApiError(message, response.status, null);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
