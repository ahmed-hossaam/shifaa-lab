import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/**
 * Seed data for the portfolio demo. Every clinic, branch, price and result
 * below is fictional and exists only so the application can be explored.
 */

const branches = [
  {
    name: "فرع مدينة نصر",
    address: "شارع عباس العقاد، مدينة نصر، القاهرة",
    phone: "02 5550 0101",
    hours: "يوميًا من 8 صباحًا إلى 10 مساءً",
    services: ["سحب عينات الدم", "تحاليل الهرمونات", "خدمة زيارة منزلية"],
  },
  {
    name: "فرع المعادي",
    address: "شارع 9، المعادي، القاهرة",
    phone: "02 5550 0102",
    hours: "يوميًا من 8 صباحًا إلى 10 مساءً",
    services: ["سحب عينات الدم", "تحاليل السكر", "استلام عينات البول"],
  },
  {
    name: "فرع سموحة",
    address: "شارع فوزي معاذ، سموحة، الإسكندرية",
    phone: "03 5550 0103",
    hours: "يوميًا من 9 صباحًا إلى 9 مساءً",
    services: ["سحب عينات الدم", "تحاليل الفيتامينات", "خدمة زيارة منزلية"],
  },
  {
    name: "فرع طنطا",
    address: "شارع الجيش، طنطا، الغربية",
    phone: "040 5550 0104",
    hours: "السبت إلى الخميس، من 8 صباحًا إلى 9 مساءً",
    services: ["سحب عينات الدم", "تحاليل الغدة الدرقية", "استلام عينات البول"],
  },
];

const tests = [
  {
    code: "CBC",
    name: "صورة دم كاملة",
    category: "تحاليل الدم",
    description: "قياس مكونات الدم الأساسية للمساعدة في تكوين صورة عامة عن الحالة الصحية.",
    price: 220,
    prep: "لا توجد تجهيزات خاصة لهذا التحليل.",
    fasting: "لا يتطلب صيامًا",
    duration: "خلال 24 ساعة",
    specimen: "دم",
  },
  {
    code: "LIPID",
    name: "دهون الدم",
    category: "تحاليل الدم",
    description: "قياس مستويات الدهون والكوليسترول في عينة الدم.",
    price: 360,
    prep: "يُرجى مراجعة الطبيب بشأن تعليمات الصيام المناسبة لحالتك.",
    fasting: "قد يتطلب صيامًا حسب تعليمات الطبيب",
    duration: "خلال 24 ساعة",
    specimen: "دم",
  },
  {
    code: "IRON",
    name: "مخزون الحديد",
    category: "تحاليل الدم",
    description: "قياس مخزون الحديد في الجسم للمساعدة في متابعة الحالة الصحية.",
    price: 280,
    prep: "يرجى إخبار المختص بالمكملات أو الأدوية المستخدمة.",
    fasting: "لا يتطلب صيامًا عادةً",
    duration: "خلال 24 ساعة",
    specimen: "دم",
  },
  {
    code: "HBA1C",
    name: "السكر التراكمي",
    category: "تحاليل السكر",
    description: "قياس متوسط مستوى السكر خلال فترة زمنية سابقة.",
    price: 290,
    prep: "لا توجد تجهيزات خاصة.",
    fasting: "لا يتطلب صيامًا",
    duration: "خلال 24 ساعة",
    specimen: "دم",
  },
  {
    code: "FBS",
    name: "سكر صائم",
    category: "تحاليل السكر",
    description: "قياس مستوى السكر في الدم بعد فترة صيام.",
    price: 120,
    prep: "يرجى الالتزام بتعليمات الصيام التي يحددها الطبيب.",
    fasting: "يتطلب صيامًا عادةً",
    duration: "في نفس اليوم",
    specimen: "دم",
  },
  {
    code: "TSH",
    name: "هرمون الغدة الدرقية TSH",
    category: "الهرمونات",
    description: "قياس الهرمون المحفز للغدة الدرقية.",
    price: 310,
    prep: "أخبر المختص بالأدوية التي تستخدمها.",
    fasting: "لا يتطلب صيامًا عادةً",
    duration: "خلال يومين",
    specimen: "دم",
  },
  {
    code: "FT4",
    name: "هرمون الغدة الدرقية الحر",
    category: "الهرمونات",
    description: "قياس مستوى هرمون الغدة الدرقية الحر في الدم.",
    price: 330,
    prep: "أخبر المختص بالأدوية التي تستخدمها.",
    fasting: "لا يتطلب صيامًا",
    duration: "خلال يومين",
    specimen: "دم",
  },
  {
    code: "VITD",
    name: "فيتامين د",
    category: "الفيتامينات",
    description: "قياس مستوى فيتامين د في الدم.",
    price: 420,
    prep: "لا توجد تجهيزات خاصة.",
    fasting: "لا يتطلب صيامًا",
    duration: "خلال يومين",
    specimen: "دم",
  },
  {
    code: "B12",
    name: "فيتامين ب12",
    category: "الفيتامينات",
    description: "قياس مستوى فيتامين ب12 للمساعدة في متابعة الحالة الصحية.",
    price: 380,
    prep: "أخبر المختص بالمكملات التي تستخدمها.",
    fasting: "لا يتطلب صيامًا",
    duration: "خلال يومين",
    specimen: "دم",
  },
  {
    code: "URINE",
    name: "تحليل بول كامل",
    category: "تحاليل أخرى",
    description: "فحص عينة البول وفق إجراءات المعمل.",
    price: 150,
    prep: "تُسلّم العينة في عبوة معقمة وفق تعليمات الفرع.",
    fasting: "لا يتطلب صيامًا",
    duration: "في نفس اليوم",
    specimen: "بول",
  },
  {
    code: "CRP",
    name: "بروتين سي التفاعلي",
    category: "تحاليل الالتهاب",
    description: "قياس مؤشر الالتهاب في عينة الدم.",
    price: 240,
    prep: "لا توجد تجهيزات خاصة.",
    fasting: "لا يتطلب صيامًا",
    duration: "خلال 24 ساعة",
    specimen: "دم",
  },
  {
    code: "LFT",
    name: "وظائف الكبد",
    category: "تحاليل الكبد",
    description: "مجموعة قياسات للمساعدة في متابعة وظائف الكبد.",
    price: 340,
    prep: "أخبر المختص بالأدوية التي تستخدمها.",
    fasting: "لا يتطلب صيامًا",
    duration: "خلال 24 ساعة",
    specimen: "دم",
  },
];

const offers = [
  {
    name: "باقة الاطمئنان",
    description: "مجموعة تحاليل للمتابعة العامة، تشمل فحص الدم والسكر ومخزون الحديد.",
    price: 690,
    includes: ["صورة دم كاملة", "سكر تراكمي", "مخزون الحديد"],
  },
  {
    name: "باقة العناية المتكاملة",
    description: "باقة موسعة لمتابعة المؤشرات الأساسية للصحة العامة.",
    price: 990,
    includes: ["صورة دم كاملة", "دهون الدم", "سكر تراكمي", "فيتامين د"],
  },
  {
    name: "باقة الأسرة",
    description: "باقة مخصصة عند حجز أكثر من تحليل لأفراد الأسرة.",
    price: 1250,
    includes: ["صورة دم كاملة × 2", "سكر تراكمي × 2", "تحليل بول كامل × 2"],
  },
];

async function main() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@example.com").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!";
  const receptionistPassword = process.env.SEED_RECEPTIONIST_PASSWORD || "Reception123!";
  const patientEmail = (process.env.SEED_PATIENT_EMAIL || "patient@example.com").toLowerCase();
  const patientPassword = (process.env.SEED_PATIENT_PASSWORD || "Patient123!");

  const now = new Date();
  const daysAgo = (days: number, hours = 0) => {
    const date = new Date(now);
    date.setDate(date.getDate() - days);
    date.setHours(date.getHours() - hours);
    return date;
  };
  const bookingCreatedAt = daysAgo(4);
  const visitDate = daysAgo(2);
  const sampleCollectedAt = daysAgo(2, 1);
  const sampleReceivedAt = daysAgo(2, -1);
  const resultApprovedAt = daysAgo(1);
  const resultReleasedAt = daysAgo(1, -1);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { passwordHash: await bcrypt.hash(adminPassword, 10) },
    create: {
      email: adminEmail,
      name: "مدير المختبر",
      role: "ADMIN",
      passwordHash: await bcrypt.hash(adminPassword, 10),
    },
  });

  await prisma.user.upsert({
    where: { email: "reception@example.com" },
    update: { passwordHash: await bcrypt.hash(receptionistPassword, 10) },
    create: {
      email: "reception@example.com",
      name: "موظف الاستقبال",
      role: "RECEPTIONIST",
      passwordHash: await bcrypt.hash(receptionistPassword, 10),
    },
  });

  for (const branch of branches) {
    const existing = await prisma.branch.findFirst({ where: { name: branch.name } });
    const data = { ...branch, services: JSON.stringify(branch.services), active: true };
    if (existing) await prisma.branch.update({ where: { id: existing.id }, data });
    else await prisma.branch.create({ data });
  }

  for (const test of tests) {
    const data = { ...test, active: true };
    await prisma.test.upsert({
      where: { code: test.code },
      update: data,
      create: data,
    });
  }

  for (const offer of offers) {
    const existing = await prisma.offer.findFirst({ where: { name: offer.name } });
    const data = { ...offer, includes: JSON.stringify(offer.includes), active: true };
    if (existing) await prisma.offer.update({ where: { id: existing.id }, data });
    else await prisma.offer.create({ data });
  }

  const [allTests, allBranches] = await Promise.all([
    prisma.test.findMany({ select: { id: true } }),
    prisma.branch.findMany({ select: { id: true } }),
  ]);
  for (const branch of allBranches) {
    for (const test of allTests) {
      await prisma.testBranch.upsert({
        where: { testId_branchId: { testId: test.id, branchId: branch.id } },
        update: {},
        create: { testId: test.id, branchId: branch.id },
      });
    }
  }

  const patient = await prisma.patient.upsert({
    where: { email: patientEmail },
    update: {
      name: "مريم أحمد",
      phone: "01012345678",
      passwordHash: await bcrypt.hash(patientPassword, 10),
    },
    create: {
      email: patientEmail,
      name: "مريم أحمد",
      phone: "01012345678",
      passwordHash: await bcrypt.hash(patientPassword, 10),
    },
  });

  const demoBranch = await prisma.branch.findFirst({ where: { name: "فرع مدينة نصر" } });
  const demoTest = await prisma.test.findUnique({ where: { code: "CBC" } });
  if (demoBranch && demoTest) {
    const booking = await prisma.booking.upsert({
      where: { reference: "BK-261201-A7K2Q" },
      update: {
        patientId: patient.id,
        branchId: demoBranch.id,
        phone: patient.phone,
        email: patient.email,
        date: visitDate,
        status: "COMPLETED",
        createdAt: bookingCreatedAt,
      },
      create: {
        reference: "BK-261201-A7K2Q",
        patientId: patient.id,
        patientName: patient.name,
        phone: patient.phone,
        email: patient.email,
        branchId: demoBranch.id,
        date: visitDate,
        timeSlot: "9 صباحًا - 12 ظهرًا",
        status: "COMPLETED",
        notes: "زيارة صباحية.",
        createdAt: bookingCreatedAt,
        items: {
          create: [
            { testId: demoTest.id, name: demoTest.name, price: demoTest.price },
            { testId: demoTest.id, name: "تحليل بول كامل", price: 150 },
          ],
        },
      },
    });

    let order = await prisma.labOrder.findUnique({ where: { orderNumber: "ORD-261201-H3M9P" } });
    if (!order) {
      order = await prisma.labOrder.create({
        data: {
          orderNumber: "ORD-261201-H3M9P",
          bookingId: booking.id,
          patientId: patient.id,
          branchId: demoBranch.id,
          status: "RELEASED",
          notes: "تم استلام العينة ومراجعتها.",
          createdAt: sampleCollectedAt,
        },
      });
    }

    const existingSample = await prisma.sample.findUnique({ where: { sampleCode: "SMP-261201-R5T8N" } });
    if (!existingSample) {
      await prisma.sample.create({
        data: {
          sampleCode: "SMP-261201-R5T8N",
          orderId: order.id,
          specimenType: "دم",
          status: "COMPLETED",
          collectedAt: sampleCollectedAt,
          receivedAt: sampleReceivedAt,
          notes: "تم سحب العينة في الفرع.",
          createdAt: sampleCollectedAt,
        },
      });
    }

    const existingResult = await prisma.result.findUnique({ where: { resultCode: "RES-261201-C2V6J" } });
    if (!existingResult) {
      await prisma.result.create({
        data: {
          resultCode: "RES-261201-C2V6J",
          orderId: order.id,
          patientId: patient.id,
          status: "RELEASED",
          approvedAt: resultApprovedAt,
          releasedAt: resultReleasedAt,
          notes: "نموذج توضيحي لشكل النتيجة، ولا يمثل نتيجة طبية.",
          createdAt: resultApprovedAt,
          items: {
            create: [
              {
                testName: "صورة دم كاملة",
                value: "—",
                unit: "—",
                referenceRange: "—",
                flag: "نموذج",
              },
              {
                testName: "تحليل بول كامل",
                value: "—",
                unit: "—",
                referenceRange: "—",
                flag: "نموذج",
              },
            ],
          },
        },
      });
    }
  }

  console.log("Seed complete", {
    adminEmail,
    patientEmail,
    note: "All seeded clinics, prices and results are fictional demo data.",
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
