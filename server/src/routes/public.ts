import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { rateLimit } from "../lib/rateLimit.js";
import { audit } from "../lib/audit.js";

const r = Router();

/** Offers and branches store simple string arrays as JSON. */
function parseList(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

r.get("/tests", async (_req, res) => {
  const tests = await prisma.test.findMany({
    where: { active: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
  res.json(tests);
});

r.get("/branches", async (_req, res) => {
  const branches = await prisma.branch.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });
  res.json(branches.map((branch) => ({ ...branch, services: parseList(branch.services) })));
});

r.get("/offers", async (_req, res) => {
  const offers = await prisma.offer.findMany({
    where: { active: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(offers.map((offer) => ({ ...offer, includes: parseList(offer.includes) })));
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^01[0-9]{9}$/),
  email: z.string().trim().email().optional().or(z.literal("")),
  message: z.string().trim().min(10).max(2000),
});

r.post(
  "/contact",
  rateLimit({ windowMs: 10 * 60 * 1000, max: 5, message: "تم إرسال عدة رسائل مؤخرًا. حاول لاحقًا." }),
  async (req, res) => {
    const body = contactSchema.safeParse(req.body);
    if (!body.success) {
      return res.status(400).json({
        error: "تحقق من بيانات الرسالة.",
        details: body.error.flatten().fieldErrors,
      });
    }

    const message = await prisma.contactMessage.create({
      data: {
        name: body.data.name,
        phone: body.data.phone,
        email: body.data.email || null,
        message: body.data.message,
      },
    });

    await audit({
      action: "CONTACT_MESSAGE_CREATED",
      entity: "ContactMessage",
      entityId: message.id,
    });

    res.status(201).json({ ok: true });
  },
);

export default r;
