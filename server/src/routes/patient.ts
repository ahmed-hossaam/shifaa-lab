import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requirePatient } from "../middleware/auth.js";
import { sendReport } from "../lib/reports.js";

const r = Router();
r.use(requireAuth, requirePatient);

const bookingInclude = {
  branch: { select: { id: true, name: true, address: true, phone: true, hours: true } },
  items: true,
  order: { select: { id: true, orderNumber: true, status: true } },
} as const;

r.get("/profile", async (req, res) => {
  const patient = await prisma.patient.findUnique({
    where: { id: req.auth!.sub },
    select: { id: true, name: true, email: true, phone: true, createdAt: true },
  });
  res.json(patient);
});

r.get("/bookings", async (req, res) => {
  const bookings = await prisma.booking.findMany({
    where: { patientId: req.auth!.sub },
    orderBy: { createdAt: "desc" },
    include: bookingInclude,
  });
  res.json(bookings);
});

r.get("/bookings/:id", async (req, res) => {
  const booking = await prisma.booking.findFirst({
    where: { id: String(req.params.id), patientId: req.auth!.sub },
    include: bookingInclude,
  });
  if (!booking) return res.status(404).json({ error: "الحجز غير موجود" });
  res.json(booking);
});

r.get("/results", async (req, res) => {
  const results = await prisma.result.findMany({
    where: { patientId: req.auth!.sub, status: "RELEASED" },
    orderBy: { releasedAt: "desc" },
    include: {
      items: true,
      order: { select: { orderNumber: true, branch: { select: { name: true } } } },
    },
  });
  res.json(results);
});

r.get("/results/:id", async (req, res) => {
  const result = await prisma.result.findFirst({
    where: { id: String(req.params.id), patientId: req.auth!.sub, status: "RELEASED" },
    include: {
      items: true,
      order: { select: { orderNumber: true, branch: { select: { name: true } } } },
    },
  });
  if (!result) return res.status(404).json({ error: "النتيجة غير موجودة" });
  res.json(result);
});

r.get("/results/:id/report", async (req, res) => {
  const result = await prisma.result.findFirst({
    where: { id: String(req.params.id), patientId: req.auth!.sub, status: "RELEASED" },
    select: { reportFile: true },
  });
  if (!result || !(await sendReport(result.reportFile, res))) {
    return res.status(404).json({ error: "التقرير غير موجود" });
  }
});

export default r;
