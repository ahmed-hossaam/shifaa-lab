import express from "express";
import cors from "cors";
import { env, allowedOrigins } from "./lib/env.js";
import authRoutes from "./routes/auth.js";
import publicRoutes from "./routes/public.js";
import bookingRoutes from "./routes/bookings.js";
import adminRoutes from "./routes/admin.js";
import patientRoutes from "./routes/patient.js";

const app = express();

app.disable("x-powered-by");
if (env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Origin is not allowed by CORS"));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/patient", patientRoutes);

app.use("/api", (_req, res) => res.status(404).json({ error: "المسار غير موجود" }));

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err?.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "حجم الملف أكبر من الحد المسموح (10 ميجابايت)." });
  }
  if (err?.code === "P2002") {
    return res.status(409).json({ error: "هذه القيمة مستخدمة بالفعل." });
  }
  if (env.NODE_ENV !== "test") console.error(err);
  const status = typeof err?.status === "number" ? err.status : 500;
  return res.status(status).json({
    error: status < 500 ? err.message || "طلب غير صالح" : "حدث خطأ غير متوقع. حاول مرة أخرى.",
  });
});

export default app;
