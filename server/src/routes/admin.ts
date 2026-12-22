import { Router } from "express";
import { z } from "zod";
import multer from "multer";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { audit } from "../lib/audit.js";
import { makeRef } from "../lib/ids.js";
import { hashPassword } from "../lib/auth.js";
import { sendReport, storeReport } from "../lib/reports.js";

const r = Router();
r.use(requireAuth, requireRole("ADMIN", "MANAGER", "RECEPTIONIST", "TECHNICIAN", "REVIEWER"));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === "application/pdf") cb(null, true);
    else cb(new Error("يُسمح بملفات PDF فقط."));
  },
});

const roleGate = (...roles: Array<"ADMIN" | "MANAGER" | "RECEPTIONIST" | "TECHNICIAN" | "REVIEWER">) =>
  requireRole(...roles);

const patientSelect = {
  id: true,
  name: true,
  phone: true,
  email: true,
  createdAt: true,
} as const;

const listSelect = { id: true, name: true } as const;

function parseList(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

// Dashboard
r.get("/dashboard", async (_req, res) => {
  const [bookings, orders, pendingSamples, pendingResults, approvedResults, patients, tests, branches, newMessages] =
    await Promise.all([
      prisma.booking.count(),
      prisma.labOrder.count(),
      prisma.sample.count({
        where: { status: { in: ["REGISTERED", "COLLECTED", "RECEIVED", "PROCESSING"] } },
      }),
      prisma.result.count({ where: { status: { in: ["DRAFT", "PENDING_REVIEW"] } } }),
      prisma.result.count({ where: { status: { in: ["APPROVED", "RELEASED"] } } }),
      prisma.patient.count(),
      prisma.test.count({ where: { active: true } }),
      prisma.branch.count({ where: { active: true } }),
      prisma.contactMessage.count({ where: { status: "NEW" } }),
    ]);

  const recentBookings = await prisma.booking.findMany({
    take: 8,
    orderBy: { createdAt: "desc" },
    include: { branch: { select: listSelect } },
  });

  res.json({
    bookings,
    orders,
    pendingSamples,
    pendingResults,
    approvedResults,
    patients,
    tests,
    branches,
    newMessages,
    recentBookings,
  });
});

// Bookings
r.get("/bookings", async (_req, res) => {
  const bookings = await prisma.booking.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      branch: { select: listSelect },
      items: true,
      patient: { select: patientSelect },
      order: { select: { id: true, orderNumber: true, status: true } },
    },
  });
  res.json(bookings);
});

r.patch("/bookings/:id/status", roleGate("ADMIN", "MANAGER", "RECEPTIONIST"), async (req, res) => {
  const body = z
    .object({ status: z.enum(["NEW", "UNDER_REVIEW", "CONFIRMED", "COMPLETED", "CANCELLED"]) })
    .safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "حالة غير صالحة" });

  const existing = await prisma.booking.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "الحجز غير موجود" });

  const booking = await prisma.booking.update({
    where: { id: existing.id },
    data: { status: body.data.status },
  });
  await prisma.notification.create({
    data: {
      type: "BOOKING_STATUS",
      recipient: booking.phone,
      message: `تم تحديث حالة الحجز ${booking.reference} إلى ${booking.status}`,
      patientId: booking.patientId,
      bookingId: booking.id,
      status: "SIMULATED",
    },
  });
  await audit({
    actorId: req.auth!.sub,
    actorRole: req.auth!.role,
    action: "BOOKING_STATUS_UPDATED",
    entity: "Booking",
    entityId: booking.id,
    detail: { from: existing.status, to: booking.status },
  });
  res.json(booking);
});

r.post("/bookings/:id/convert-order", roleGate("ADMIN", "MANAGER", "RECEPTIONIST"), async (req, res) => {
  const booking = await prisma.booking.findUnique({
    where: { id: String(req.params.id) },
    include: { items: true, order: true },
  });
  if (!booking) return res.status(404).json({ error: "الحجز غير موجود" });
  if (booking.order) return res.status(409).json({ error: "تم تحويل هذا الحجز بالفعل." });

  let patientId = booking.patientId;
  if (!patientId) {
    const email = booking.email?.toLowerCase() || null;
    let patient = email ? await prisma.patient.findUnique({ where: { email } }) : null;
    if (!patient) {
      patient = await prisma.patient.create({
        data: { name: booking.patientName, phone: booking.phone, email },
      });
    }
    patientId = patient.id;
    await prisma.booking.update({ where: { id: booking.id }, data: { patientId } });
  }

  const order = await prisma.labOrder.create({
    data: {
      orderNumber: makeRef("ORD"),
      bookingId: booking.id,
      patientId,
      branchId: booking.branchId,
      status: "CREATED",
      items: {
        create: booking.items.map((item) => ({
          testId: item.testId,
          name: item.name,
          price: item.price,
        })),
      },
    },
    include: { items: true },
  });
  await prisma.booking.update({ where: { id: booking.id }, data: { status: "CONFIRMED" } });
  await audit({
    actorId: req.auth!.sub,
    actorRole: req.auth!.role,
    action: "BOOKING_CONVERTED_TO_ORDER",
    entity: "LabOrder",
    entityId: order.id,
    detail: { bookingId: booking.id },
  });
  res.status(201).json(order);
});

// Orders
r.get("/orders", async (_req, res) => {
  const orders = await prisma.labOrder.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      patient: { select: patientSelect },
      branch: { select: listSelect },
      items: true,
      samples: true,
      results: { select: { id: true, resultCode: true, status: true } },
      booking: { select: { reference: true } },
    },
  });
  res.json(orders);
});

r.patch("/orders/:id/status", roleGate("ADMIN", "MANAGER", "RECEPTIONIST", "TECHNICIAN"), async (req, res) => {
  const body = z
    .object({
      status: z.enum(["CREATED", "SAMPLE_PENDING", "IN_PROCESS", "RESULTS_READY", "APPROVED", "RELEASED", "CANCELLED"]),
    })
    .safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "حالة غير صالحة" });

  const existing = await prisma.labOrder.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "الطلب غير موجود" });

  const order = await prisma.labOrder.update({
    where: { id: existing.id },
    data: { status: body.data.status },
  });
  await audit({
    actorId: req.auth!.sub,
    actorRole: req.auth!.role,
    action: "ORDER_STATUS_UPDATED",
    entity: "LabOrder",
    entityId: order.id,
    detail: { from: existing.status, to: order.status },
  });
  res.json(order);
});

// Samples
r.get("/samples", async (_req, res) => {
  const samples = await prisma.sample.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      order: {
        include: {
          patient: { select: patientSelect },
          branch: { select: listSelect },
        },
      },
    },
  });
  res.json(samples);
});

r.post("/samples", roleGate("ADMIN", "MANAGER", "RECEPTIONIST", "TECHNICIAN"), async (req, res) => {
  const body = z
    .object({ orderId: z.string(), specimenType: z.string().trim().min(1).max(80), notes: z.string().max(500).optional() })
    .safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "بيانات العينة غير صالحة" });

  const order = await prisma.labOrder.findUnique({ where: { id: body.data.orderId } });
  if (!order) return res.status(404).json({ error: "الطلب غير موجود" });

  const sample = await prisma.sample.create({
    data: {
      sampleCode: makeRef("SMP"),
      orderId: body.data.orderId,
      specimenType: body.data.specimenType,
      notes: body.data.notes,
    },
  });
  await prisma.labOrder.update({ where: { id: order.id }, data: { status: "SAMPLE_PENDING" } });
  await audit({
    actorId: req.auth!.sub,
    actorRole: req.auth!.role,
    action: "SAMPLE_CREATED",
    entity: "Sample",
    entityId: sample.id,
    detail: { orderId: order.id },
  });
  res.status(201).json(sample);
});

r.patch("/samples/:id/status", roleGate("ADMIN", "MANAGER", "TECHNICIAN", "RECEPTIONIST"), async (req, res) => {
  const body = z
    .object({
      status: z.enum([
        "REGISTERED",
        "COLLECTED",
        "RECEIVED",
        "PROCESSING",
        "COMPLETED",
        "REJECTED",
        "RECOLLECTION_REQUIRED",
      ]),
    })
    .safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "حالة غير صالحة" });

  const existing = await prisma.sample.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "العينة غير موجودة" });

  const data: { status: typeof body.data.status; collectedAt?: Date; receivedAt?: Date } = {
    status: body.data.status,
  };
  if (body.data.status === "COLLECTED") data.collectedAt = new Date();
  if (body.data.status === "RECEIVED") data.receivedAt = new Date();

  const sample = await prisma.sample.update({ where: { id: existing.id }, data });
  await audit({
    actorId: req.auth!.sub,
    actorRole: req.auth!.role,
    action: "SAMPLE_STATUS_UPDATED",
    entity: "Sample",
    entityId: sample.id,
    detail: { from: existing.status, to: sample.status },
  });
  res.json(sample);
});

// Results
r.get("/results", async (_req, res) => {
  const results = await prisma.result.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      patient: { select: patientSelect },
      order: { select: { orderNumber: true, branch: { select: listSelect } } },
      items: true,
      approvedBy: { select: { id: true, name: true, role: true } },
    },
  });
  res.json(results);
});

r.post("/results", roleGate("ADMIN", "MANAGER", "TECHNICIAN", "REVIEWER"), async (req, res) => {
  const body = z
    .object({
      orderId: z.string(),
      notes: z.string().max(1000).optional(),
      items: z
        .array(
          z.object({
            testName: z.string().trim().min(1),
            value: z.string().trim().min(1),
            unit: z.string().optional(),
            referenceRange: z.string().optional(),
            flag: z.string().optional(),
            status: z.string().optional(),
          }),
        )
        .min(1),
    })
    .safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "بيانات النتيجة غير صالحة" });

  const order = await prisma.labOrder.findUnique({ where: { id: body.data.orderId } });
  if (!order) return res.status(404).json({ error: "الطلب غير موجود" });

  const result = await prisma.result.create({
    data: {
      resultCode: makeRef("RES"),
      orderId: order.id,
      patientId: order.patientId,
      status: "DRAFT",
      notes: body.data.notes,
      items: { create: body.data.items },
    },
    include: { items: true },
  });
  await prisma.labOrder.update({ where: { id: order.id }, data: { status: "RESULTS_READY" } });
  await audit({
    actorId: req.auth!.sub,
    actorRole: req.auth!.role,
    action: "RESULT_CREATED",
    entity: "Result",
    entityId: result.id,
    detail: { orderId: order.id },
  });
  res.status(201).json(result);
});

r.patch("/results/:id", roleGate("ADMIN", "MANAGER", "TECHNICIAN", "REVIEWER"), async (req, res) => {
  const body = z
    .object({
      notes: z.string().max(1000).optional(),
      status: z.enum(["DRAFT", "PENDING_REVIEW", "REJECTED"]).optional(),
      items: z
        .array(
          z.object({
            testName: z.string().trim().min(1),
            value: z.string().trim().min(1),
            unit: z.string().optional(),
            referenceRange: z.string().optional(),
            flag: z.string().optional(),
            status: z.string().optional(),
          }),
        )
        .optional(),
    })
    .safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "بيانات النتيجة غير صالحة" });

  const existing = await prisma.result.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "النتيجة غير موجودة" });
  if (existing.status === "APPROVED" || existing.status === "RELEASED") {
    return res.status(409).json({ error: "لا يمكن تعديل نتيجة معتمدة أو صادرة." });
  }

  const data: {
    notes?: string;
    status?: "DRAFT" | "PENDING_REVIEW" | "REJECTED";
    items?: { deleteMany: object; create: typeof body.data.items };
  } = {};
  if (body.data.notes !== undefined) data.notes = body.data.notes;
  if (body.data.status) data.status = body.data.status;
  if (body.data.items) data.items = { deleteMany: {}, create: body.data.items };

  const result = await prisma.result.update({
    where: { id: existing.id },
    data,
    include: { items: true },
  });
  await audit({
    actorId: req.auth!.sub,
    actorRole: req.auth!.role,
    action: "RESULT_UPDATED",
    entity: "Result",
    entityId: result.id,
  });
  res.json(result);
});

r.post("/results/:id/approve", roleGate("ADMIN", "MANAGER", "REVIEWER"), async (req, res) => {
  const existing = await prisma.result.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "النتيجة غير موجودة" });
  if (existing.status === "RELEASED") return res.status(409).json({ error: "النتيجة صادرة بالفعل." });

  const result = await prisma.result.update({
    where: { id: existing.id },
    data: { status: "APPROVED", approvedAt: new Date(), approvedById: req.auth!.sub },
    include: { items: true },
  });
  await prisma.labOrder.update({ where: { id: existing.orderId }, data: { status: "APPROVED" } });
  await audit({
    actorId: req.auth!.sub,
    actorRole: req.auth!.role,
    action: "RESULT_APPROVED",
    entity: "Result",
    entityId: result.id,
  });
  res.json(result);
});

r.post("/results/:id/release", roleGate("ADMIN", "MANAGER", "REVIEWER"), async (req, res) => {
  const existing = await prisma.result.findUnique({
    where: { id: String(req.params.id) },
    include: { patient: { select: patientSelect } },
  });
  if (!existing) return res.status(404).json({ error: "النتيجة غير موجودة" });
  if (existing.status !== "APPROVED") {
    return res.status(409).json({ error: "يجب اعتماد النتيجة قبل إصدارها." });
  }

  const result = await prisma.result.update({
    where: { id: existing.id },
    data: { status: "RELEASED", releasedAt: new Date() },
    include: { patient: { select: patientSelect }, items: true },
  });
  await prisma.labOrder.update({ where: { id: existing.orderId }, data: { status: "RELEASED" } });
  await prisma.notification.create({
    data: {
      type: "RESULT_AVAILABLE",
      recipient: result.patient.phone,
      message: `نتيجتك ${result.resultCode} متاحة الآن`,
      patientId: result.patientId,
      status: "SIMULATED",
    },
  });
  await audit({
    actorId: req.auth!.sub,
    actorRole: req.auth!.role,
    action: "RESULT_RELEASED",
    entity: "Result",
    entityId: result.id,
  });
  res.json(result);
});

r.post(
  "/results/:id/report",
  roleGate("ADMIN", "MANAGER", "REVIEWER", "TECHNICIAN"),
  upload.single("file"),
  async (req, res) => {
    const existing = await prisma.result.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) return res.status(404).json({ error: "النتيجة غير موجودة" });
    if (!req.file) return res.status(400).json({ error: "ملف PDF مطلوب" });
    if (req.file.buffer.subarray(0, 5).toString() !== "%PDF-") {
      return res.status(400).json({ error: "الملف ليس مستند PDF صالحًا." });
    }

    const stored = await storeReport(req.file);
    const result = await prisma.result.update({
      where: { id: existing.id },
      data: { reportFile: stored.reference },
    });
    await audit({
      actorId: req.auth!.sub,
      actorRole: req.auth!.role,
      action: "RESULT_REPORT_UPLOADED",
      entity: "Result",
      entityId: result.id,
      detail: { file: stored.filename },
    });
    res.json(result);
  },
);

r.get("/results/:id/report", roleGate("ADMIN", "MANAGER", "REVIEWER", "TECHNICIAN"), async (req, res) => {
  const result = await prisma.result.findUnique({ where: { id: String(req.params.id) } });
  if (!result || !(await sendReport(result.reportFile, res))) {
    return res.status(404).json({ error: "التقرير غير موجود" });
  }
});

// Tests
r.get("/tests", async (_req, res) =>
  res.json(
    await prisma.test.findMany({
      orderBy: { createdAt: "desc" },
      include: { branches: { include: { branch: { select: listSelect } } } },
    }),
  ),
);

const testSchema = z.object({
  code: z.string().trim().max(30).nullable().optional(),
  name: z.string().trim().min(1).max(160),
  category: z.string().trim().min(1).max(80),
  description: z.string().trim().max(1000).default(""),
  price: z.coerce.number().int().nonnegative(),
  prep: z.string().trim().max(1000).default(""),
  fasting: z.string().trim().max(300).default(""),
  duration: z.string().trim().max(120).default(""),
  specimen: z.string().trim().max(80).nullable().optional(),
  active: z.boolean().default(true),
});

r.post("/tests", roleGate("ADMIN", "MANAGER"), async (req, res) => {
  const body = testSchema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "بيانات التحليل غير صالحة" });
  try {
    const test = await prisma.test.create({ data: body.data });
    await audit({
      actorId: req.auth!.sub,
      actorRole: req.auth!.role,
      action: "TEST_CREATED",
      entity: "Test",
      entityId: test.id,
    });
    res.status(201).json(test);
  } catch {
    return res.status(409).json({ error: "كود التحليل مستخدم بالفعل." });
  }
});

r.put("/tests/:id", roleGate("ADMIN", "MANAGER"), async (req, res) => {
  const body = testSchema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "بيانات التحليل غير صالحة" });
  try {
    const test = await prisma.test.update({ where: { id: String(req.params.id) }, data: body.data });
    await audit({
      actorId: req.auth!.sub,
      actorRole: req.auth!.role,
      action: "TEST_UPDATED",
      entity: "Test",
      entityId: test.id,
    });
    res.json(test);
  } catch {
    return res.status(404).json({ error: "التحليل غير موجود أو الكود مستخدم بالفعل." });
  }
});

r.delete("/tests/:id", roleGate("ADMIN", "MANAGER"), async (req, res) => {
  // Soft delete keeps historical booking/order items readable.
  try {
    await prisma.test.update({ where: { id: String(req.params.id) }, data: { active: false } });
  } catch {
    return res.status(404).json({ error: "التحليل غير موجود" });
  }
  await audit({
    actorId: req.auth!.sub,
    actorRole: req.auth!.role,
    action: "TEST_DEACTIVATED",
    entity: "Test",
    entityId: String(req.params.id),
  });
  res.json({ ok: true });
});

// Branches
r.get("/branches", async (_req, res) => {
  const branches = await prisma.branch.findMany({ orderBy: { createdAt: "desc" } });
  res.json(branches.map((branch) => ({ ...branch, services: parseList(branch.services) })));
});

const branchSchema = z.object({
  name: z.string().trim().min(1).max(120),
  address: z.string().trim().min(1).max(300),
  phone: z.string().trim().min(1).max(40),
  hours: z.string().trim().min(1).max(200),
  services: z.array(z.string().trim().min(1).max(120)).max(20).default([]),
  active: z.boolean().default(true),
});

r.post("/branches", roleGate("ADMIN", "MANAGER"), async (req, res) => {
  const body = branchSchema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "بيانات الفرع غير صالحة" });
  const branch = await prisma.branch.create({
    data: { ...body.data, services: JSON.stringify(body.data.services) },
  });
  await audit({
    actorId: req.auth!.sub,
    actorRole: req.auth!.role,
    action: "BRANCH_CREATED",
    entity: "Branch",
    entityId: branch.id,
  });
  res.status(201).json({ ...branch, services: body.data.services });
});

r.put("/branches/:id", roleGate("ADMIN", "MANAGER"), async (req, res) => {
  const body = branchSchema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "بيانات الفرع غير صالحة" });
  try {
    const branch = await prisma.branch.update({
      where: { id: String(req.params.id) },
      data: { ...body.data, services: JSON.stringify(body.data.services) },
    });
    await audit({
      actorId: req.auth!.sub,
      actorRole: req.auth!.role,
      action: "BRANCH_UPDATED",
      entity: "Branch",
      entityId: branch.id,
    });
    res.json({ ...branch, services: body.data.services });
  } catch {
    return res.status(404).json({ error: "الفرع غير موجود" });
  }
});

r.delete("/branches/:id", roleGate("ADMIN", "MANAGER"), async (req, res) => {
  try {
    await prisma.branch.update({ where: { id: String(req.params.id) }, data: { active: false } });
  } catch {
    return res.status(404).json({ error: "الفرع غير موجود" });
  }
  await audit({
    actorId: req.auth!.sub,
    actorRole: req.auth!.role,
    action: "BRANCH_DEACTIVATED",
    entity: "Branch",
    entityId: String(req.params.id),
  });
  res.json({ ok: true });
});

// Offers
r.get("/offers", async (_req, res) => {
  const offers = await prisma.offer.findMany({ orderBy: { createdAt: "desc" } });
  res.json(offers.map((offer) => ({ ...offer, includes: parseList(offer.includes) })));
});

const offerSchema = z.object({
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(1000).default(""),
  price: z.coerce.number().int().nonnegative(),
  includes: z.array(z.string().trim().min(1).max(160)).max(30).default([]),
  active: z.boolean().default(true),
});

r.post("/offers", roleGate("ADMIN", "MANAGER"), async (req, res) => {
  const body = offerSchema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "بيانات الباقة غير صالحة" });
  const offer = await prisma.offer.create({
    data: { ...body.data, includes: JSON.stringify(body.data.includes) },
  });
  await audit({
    actorId: req.auth!.sub,
    actorRole: req.auth!.role,
    action: "OFFER_CREATED",
    entity: "Offer",
    entityId: offer.id,
  });
  res.status(201).json({ ...offer, includes: body.data.includes });
});

r.put("/offers/:id", roleGate("ADMIN", "MANAGER"), async (req, res) => {
  const body = offerSchema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "بيانات الباقة غير صالحة" });
  try {
    const offer = await prisma.offer.update({
      where: { id: String(req.params.id) },
      data: { ...body.data, includes: JSON.stringify(body.data.includes) },
    });
    await audit({
      actorId: req.auth!.sub,
      actorRole: req.auth!.role,
      action: "OFFER_UPDATED",
      entity: "Offer",
      entityId: offer.id,
    });
    res.json({ ...offer, includes: body.data.includes });
  } catch {
    return res.status(404).json({ error: "الباقة غير موجودة" });
  }
});

r.delete("/offers/:id", roleGate("ADMIN", "MANAGER"), async (req, res) => {
  try {
    await prisma.offer.update({ where: { id: String(req.params.id) }, data: { active: false } });
  } catch {
    return res.status(404).json({ error: "الباقة غير موجودة" });
  }
  await audit({
    actorId: req.auth!.sub,
    actorRole: req.auth!.role,
    action: "OFFER_DEACTIVATED",
    entity: "Offer",
    entityId: String(req.params.id),
  });
  res.json({ ok: true });
});

// Patients
r.get("/patients", async (_req, res) =>
  res.json(
    await prisma.patient.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        ...patientSelect,
        bookings: {
          take: 5,
          orderBy: { createdAt: "desc" },
          select: { id: true, reference: true, status: true, date: true },
        },
        orders: {
          take: 5,
          orderBy: { createdAt: "desc" },
          select: { id: true, orderNumber: true, status: true, createdAt: true },
        },
      },
    }),
  ),
);

// Contact messages
r.get("/contact-messages", roleGate("ADMIN", "MANAGER", "RECEPTIONIST"), async (_req, res) => {
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  res.json(messages);
});

r.patch("/contact-messages/:id", roleGate("ADMIN", "MANAGER", "RECEPTIONIST"), async (req, res) => {
  const body = z.object({ status: z.enum(["NEW", "READ", "DONE"]) }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "حالة غير صالحة" });
  try {
    const message = await prisma.contactMessage.update({
      where: { id: String(req.params.id) },
      data: { status: body.data.status },
    });
    await audit({
      actorId: req.auth!.sub,
      actorRole: req.auth!.role,
      action: "CONTACT_MESSAGE_UPDATED",
      entity: "ContactMessage",
      entityId: message.id,
      detail: { status: message.status },
    });
    res.json(message);
  } catch {
    return res.status(404).json({ error: "الرسالة غير موجودة" });
  }
});

// Users
r.get("/users", roleGate("ADMIN", "MANAGER"), async (_req, res) =>
  res.json(
    await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, email: true, name: true, role: true, active: true, createdAt: true },
    }),
  ),
);

r.post("/users", roleGate("ADMIN"), async (req, res) => {
  const body = z
    .object({
      email: z.string().trim().email(),
      name: z.string().trim().min(1).max(120),
      password: z.string().min(8).max(128),
      role: z.enum(["ADMIN", "MANAGER", "RECEPTIONIST", "TECHNICIAN", "REVIEWER"]),
      active: z.boolean().default(true),
    })
    .safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "بيانات الموظف غير صالحة" });

  try {
    const user = await prisma.user.create({
      data: {
        email: body.data.email.toLowerCase(),
        name: body.data.name,
        passwordHash: await hashPassword(body.data.password),
        role: body.data.role,
        active: body.data.active,
      },
    });
    await audit({
      actorId: req.auth!.sub,
      actorRole: req.auth!.role,
      action: "USER_CREATED",
      entity: "User",
      entityId: user.id,
    });
    res.status(201).json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      active: user.active,
    });
  } catch {
    return res.status(409).json({ error: "البريد الإلكتروني مستخدم بالفعل." });
  }
});

r.patch("/users/:id", roleGate("ADMIN"), async (req, res) => {
  const body = z
    .object({
      name: z.string().trim().min(1).max(120).optional(),
      role: z.enum(["ADMIN", "MANAGER", "RECEPTIONIST", "TECHNICIAN", "REVIEWER"]).optional(),
      active: z.boolean().optional(),
      password: z.string().min(8).max(128).optional(),
    })
    .safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "بيانات الموظف غير صالحة" });

  if (String(req.params.id) === req.auth!.sub && body.data.active === false) {
    return res.status(400).json({ error: "لا يمكنك تعطيل حسابك الحالي." });
  }

  const data: {
    name?: string;
    role?: "ADMIN" | "MANAGER" | "RECEPTIONIST" | "TECHNICIAN" | "REVIEWER";
    active?: boolean;
    passwordHash?: string;
  } = {};
  if (body.data.name !== undefined) data.name = body.data.name;
  if (body.data.role !== undefined) data.role = body.data.role;
  if (body.data.active !== undefined) data.active = body.data.active;
  if (body.data.password) data.passwordHash = await hashPassword(body.data.password);

  try {
    const user = await prisma.user.update({ where: { id: String(req.params.id) }, data });
    await audit({
      actorId: req.auth!.sub,
      actorRole: req.auth!.role,
      action: "USER_UPDATED",
      entity: "User",
      entityId: user.id,
    });
    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      active: user.active,
    });
  } catch {
    return res.status(404).json({ error: "الموظف غير موجود" });
  }
});

r.get("/audit", roleGate("ADMIN", "MANAGER"), async (_req, res) => {
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { actor: { select: { name: true, email: true } } },
  });
  res.json(logs);
});

export default r;
