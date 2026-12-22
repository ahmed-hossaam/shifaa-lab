import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { hashPassword, signToken, verifyPassword } from "../lib/auth.js";
import { requireAuth } from "../middleware/auth.js";
import { audit } from "../lib/audit.js";
import { rateLimit } from "../lib/rateLimit.js";

const r = Router();

const loginLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  message: "تمت محاولات دخول كثيرة. حاول مرة أخرى بعد عشر دقائق.",
});

r.post("/staff/login", loginLimiter, async (req, res) => {
  const body = z
    .object({ email: z.string().trim().email(), password: z.string().min(1) })
    .safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "بيانات الدخول غير صحيحة" });

  const user = await prisma.user.findUnique({
    where: { email: body.data.email.toLowerCase() },
  });
  if (!user || !user.active || !(await verifyPassword(body.data.password, user.passwordHash))) {
    return res.status(401).json({ error: "بيانات الدخول غير صحيحة" });
  }

  const token = signToken({
    sub: user.id,
    kind: "user",
    role: user.role,
    email: user.email,
    name: user.name,
  });
  await audit({
    actorId: user.id,
    actorRole: user.role,
    action: "LOGIN",
    entity: "User",
    entityId: user.id,
  });
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

r.post("/patient/register", loginLimiter, async (req, res) => {
  const body = z
    .object({
      name: z.string().trim().min(2).max(120),
      email: z.string().trim().email(),
      phone: z.string().trim().regex(/^01[0-9]{9}$/, "رقم هاتف مصري غير صالح"),
      password: z.string().min(8).max(128),
    })
    .safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({
      error: "راجع البيانات المدخلة.",
      details: body.error.flatten().fieldErrors,
    });
  }

  const email = body.data.email.toLowerCase();
  const existing = await prisma.patient.findUnique({ where: { email } });
  if (existing) return res.status(409).json({ error: "البريد الإلكتروني مستخدم بالفعل" });

  const patient = await prisma.patient.create({
    data: {
      name: body.data.name,
      email,
      phone: body.data.phone,
      passwordHash: await hashPassword(body.data.password),
    },
  });
  const token = signToken({
    sub: patient.id,
    kind: "patient",
    email: patient.email ?? undefined,
    name: patient.name,
  });
  await audit({ action: "PATIENT_REGISTER", entity: "Patient", entityId: patient.id });
  res.status(201).json({
    token,
    patient: { id: patient.id, name: patient.name, email: patient.email, phone: patient.phone },
  });
});

r.post("/patient/login", loginLimiter, async (req, res) => {
  const body = z
    .object({ email: z.string().trim().email(), password: z.string().min(1) })
    .safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "بيانات الدخول غير صحيحة" });

  const patient = await prisma.patient.findUnique({
    where: { email: body.data.email.toLowerCase() },
  });
  if (!patient?.passwordHash || !(await verifyPassword(body.data.password, patient.passwordHash))) {
    return res.status(401).json({ error: "بيانات الدخول غير صحيحة" });
  }

  const token = signToken({
    sub: patient.id,
    kind: "patient",
    email: patient.email ?? undefined,
    name: patient.name,
  });
  res.json({
    token,
    patient: { id: patient.id, name: patient.name, email: patient.email, phone: patient.phone },
  });
});

r.get("/me", requireAuth, async (req, res) => {
  if (req.auth!.kind === "user") {
    const user = await prisma.user.findUnique({
      where: { id: req.auth!.sub },
      select: { id: true, name: true, email: true, role: true, active: true },
    });
    if (!user || !user.active) return res.status(401).json({ error: "Unauthorized" });
    return res.json({ kind: "user", user });
  }

  const patient = await prisma.patient.findUnique({
    where: { id: req.auth!.sub },
    select: { id: true, name: true, email: true, phone: true },
  });
  if (!patient) return res.status(401).json({ error: "Unauthorized" });
  res.json({ kind: "patient", patient });
});

export default r;
