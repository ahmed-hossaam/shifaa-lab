import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { makeRef } from "../lib/ids.js";
import { audit } from "../lib/audit.js";
import { verifyToken } from "../lib/auth.js";
import { rateLimit } from "../lib/rateLimit.js";

const r = Router();

const bookingSchema = z.object({
  patientName: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^01[0-9]{9}$/, "رقم هاتف مصري غير صالح"),
  email: z.string().trim().email().optional().or(z.literal("")),
  branchId: z.string().min(1),
  date: z.string().min(1),
  timeSlot: z.string().trim().min(1).max(60),
  testIds: z.array(z.string()).max(40).default([]),
  offerIds: z.array(z.string()).max(20).default([]),
  notes: z.string().trim().max(1000).optional(),
});

r.post(
  "/",
  rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 12,
    message: "تم إرسال طلبات حجز كثيرة مؤخرًا. حاول بعد قليل.",
  }),
  async (req, res) => {
    const body = bookingSchema.safeParse(req.body);
    if (!body.success) {
      return res.status(400).json({
        error: "راجع بيانات الحجز.",
        details: body.error.flatten().fieldErrors,
      });
    }
    const { testIds, offerIds } = body.data;
    if (testIds.length === 0 && offerIds.length === 0) {
      return res.status(400).json({ error: "اختر تحليلًا أو باقة واحدة على الأقل" });
    }

    const branch = await prisma.branch.findUnique({ where: { id: body.data.branchId } });
    if (!branch || !branch.active) return res.status(400).json({ error: "الفرع غير متاح" });

    const [tests, offers] = await Promise.all([
      prisma.test.findMany({ where: { id: { in: testIds }, active: true } }),
      prisma.offer.findMany({ where: { id: { in: offerIds }, active: true } }),
    ]);
    if (tests.length !== testIds.length || offers.length !== offerIds.length) {
      return res.status(400).json({ error: "بعض الاختيارات لم تعد متاحة. حدّث الصفحة وأعد المحاولة." });
    }

    const date = new Date(`${body.data.date}T00:00:00`);
    if (isNaN(date.getTime())) return res.status(400).json({ error: "تاريخ غير صالح" });
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const limit = new Date(today);
    limit.setDate(limit.getDate() + 180);
    if (date < today) return res.status(400).json({ error: "اختر تاريخًا اليوم أو لاحقًا." });
    if (date > limit) return res.status(400).json({ error: "اختر تاريخًا خلال الأشهر الستة القادمة." });

    let patientId: string | null = null;
    const header = req.headers.authorization;
    if (header?.startsWith("Bearer ")) {
      try {
        const tok = verifyToken(header.slice(7));
        if (tok.kind === "patient") patientId = tok.sub;
      } catch {
        /* An expired token should not block a public booking. */
      }
    }

    // Basic duplicate guard for double clicks and retried requests.
    const recent = await prisma.booking.findFirst({
      where: {
        phone: body.data.phone,
        branchId: body.data.branchId,
        timeSlot: body.data.timeSlot,
        date,
        createdAt: { gt: new Date(Date.now() - 2 * 60 * 1000) },
      },
    });
    if (recent) {
      return res.status(409).json({
        error: "تم استلام طلب مشابه مؤخرًا.",
        reference: recent.reference,
        duplicate: true,
      });
    }

    const reference = makeRef("BK");
    const items = [
      ...tests.map((test) => ({ testId: test.id, name: test.name, price: test.price })),
      ...offers.map((offer) => ({ offerId: offer.id, name: offer.name, price: offer.price })),
    ];

    const booking = await prisma.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          reference,
          patientId,
          patientName: body.data.patientName,
          phone: body.data.phone,
          email: body.data.email ? body.data.email.toLowerCase() : null,
          branchId: body.data.branchId,
          date,
          timeSlot: body.data.timeSlot,
          notes: body.data.notes,
          items: { create: items },
        },
        include: { items: true, branch: true },
      });

      await tx.notification.create({
        data: {
          type: "BOOKING_CONFIRMATION",
          recipient: created.phone,
          message: `تم استلام طلب الحجز ${created.reference}`,
          patientId,
          bookingId: created.id,
          status: "SIMULATED",
        },
      });

      return created;
    });

    await audit({
      action: "BOOKING_CREATED",
      entity: "Booking",
      entityId: booking.id,
      detail: { reference },
    });

    res.status(201).json(booking);
  },
);

export default r;
