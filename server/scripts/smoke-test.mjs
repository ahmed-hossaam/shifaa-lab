#!/usr/bin/env node
/**
 * End-to-end smoke test for the Shifaa Lab API.
 *
 * Usage:
 *   node scripts/smoke-test.mjs
 *   BASE_URL=http://localhost:4100 node scripts/smoke-test.mjs
 *
 * Requires a seeded database (npm run db:setup) and the API running.
 * The test creates a booking, a contact message and one patient account;
 * reset the database if you want a pristine demo again.
 */

const BASE = (process.env.BASE_URL || "http://localhost:4100").replace(/\/$/, "");
const stamp = Date.now().toString().slice(-7);
const phoneSuffix = Date.now().toString().slice(-8);
const results = [];

function record(name, ok, detail) {
  results.push({ name, ok, detail });
  const mark = ok ? "PASS" : "FAIL";
  console.log(`${mark}  ${name}${detail && !ok ? ` — ${detail}` : ""}`);
}

async function call(path, { method = "GET", token, body, headers = {} } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  const type = res.headers.get("content-type") || "";
  if (type.includes("application/json")) data = await res.json().catch(() => null);
  return { status: res.status, data, headers: res.headers };
}

function check(name, condition, detail) {
  record(name, Boolean(condition), detail);
}

async function main() {
  console.log(`Smoke test against ${BASE}\n`);

  let health;
  try {
    health = await call("/api/health");
  } catch (error) {
    console.error(`Cannot reach ${BASE}. Start the API first.`);
    console.error(error.message);
    process.exitCode = 1;
    return;
  }
  check("health returns ok", health.status === 200 && health.data?.ok === true, `status ${health.status}`);
  check(
    "security headers are set",
    health.headers.get("x-content-type-options") === "nosniff" &&
      health.headers.get("x-frame-options") === "DENY",
  );

  const tests = await call("/api/public/tests");
  check("public tests list", tests.status === 200 && Array.isArray(tests.data) && tests.data.length >= 10);

  const branches = await call("/api/public/branches");
  check(
    "public branches include services",
    branches.status === 200 &&
      Array.isArray(branches.data) &&
      branches.data.length > 0 &&
      Array.isArray(branches.data[0].services),
  );

  const offers = await call("/api/public/offers");
  check(
    "public offers include offer items",
    offers.status === 200 &&
      Array.isArray(offers.data) &&
      offers.data.length > 0 &&
      Array.isArray(offers.data[0].includes),
  );

  // Booking flow
  const branchId = branches.data?.[0]?.id;
  const testId = tests.data?.[0]?.id;
  const date = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const booking = await call("/api/bookings", {
    method: "POST",
    body: {
      patientName: "اختبار آلي",
      phone: `011${phoneSuffix}`,
      email: `smoke.${stamp}@example.com`,
      branchId,
      date,
      timeSlot: "9 صباحًا - 12 ظهرًا",
      testIds: [testId],
      offerIds: [],
    },
  });
  check(
    "booking is created",
    booking.status === 201 && Boolean(booking.data?.reference),
    `status ${booking.status} ${JSON.stringify(booking.data?.error || "")}`,
  );

  const badBooking = await call("/api/bookings", {
    method: "POST",
    body: { patientName: "x", phone: "123", branchId, date, timeSlot: "x", testIds: [] },
  });
  check("booking rejects invalid input", badBooking.status === 400);

  // Admin catalogue CRUD
  const adminLoginForCrud = await call("/api/auth/staff/login", {
    method: "POST",
    body: { email: "admin@example.com", password: "ChangeMe123!" },
  });
  const crudToken = adminLoginForCrud.data?.token;
  const createdTest = await call("/api/admin/tests", {
    method: "POST",
    token: crudToken,
    body: {
      code: `SMOKE${stamp}`,
      name: "تحليل اختبار آلي",
      category: "اختبارات",
      description: "سجل مؤقت يتحقق من عمليات الإضافة والتعديل والحذف.",
      price: 123,
      prep: "لا يوجد",
      fasting: "لا يتطلب صيامًا",
      duration: "خلال يوم",
      specimen: "دم",
      active: true,
    },
  });
  check("admin can create a test", createdTest.status === 201 && Boolean(createdTest.data?.id));

  const updatedTest = createdTest.data?.id
    ? await call(`/api/admin/tests/${createdTest.data.id}`, {
        method: "PUT",
        token: crudToken,
        body: {
          name: "تحليل اختبار آلي معدل",
          category: "اختبارات",
          price: 150,
          active: true,
        },
      })
    : { status: 0 };
  check(
    "admin can update a test",
    updatedTest.status === 200 && updatedTest.data?.price === 150,
    `status ${updatedTest.status}`,
  );

  const deletedTest = createdTest.data?.id
    ? await call(`/api/admin/tests/${createdTest.data.id}`, { method: "DELETE", token: crudToken })
    : { status: 0 };
  check("admin can archive a test", deletedTest.status === 200);

  const publicAfterDelete = await call("/api/public/tests");
  check(
    "archived tests disappear from the public catalogue",
    Array.isArray(publicAfterDelete.data) &&
      !publicAfterDelete.data.some((test) => test.id === createdTest.data?.id),
  );

  const contact = await call("/api/public/contact", {
    method: "POST",
    body: {
      name: "اختبار آلي",
      phone: `012${phoneSuffix}`,
      email: `smoke.contact.${stamp}@example.com`,
      message: "رسالة اختبار آلي للتحقق من حفظ رسائل التواصل.",
    },
  });
  check("contact message is stored", contact.status === 201 && contact.data?.ok === true);

  // Auth
  const badLogin = await call("/api/auth/patient/login", {
    method: "POST",
    body: { email: "patient@example.com", password: "wrong-password" },
  });
  check("wrong password is rejected", badLogin.status === 401);

  const adminLogin = await call("/api/auth/staff/login", {
    method: "POST",
    body: { email: "admin@example.com", password: "ChangeMe123!" },
  });
  check("admin can sign in", adminLogin.status === 200 && Boolean(adminLogin.data?.token));
  const adminToken = adminLogin.data?.token;

  const me = await call("/api/auth/me", { token: adminToken });
  check("session resolves for staff", me.status === 200 && me.data?.kind === "user");

  const dashboard = await call("/api/admin/dashboard", { token: adminToken });
  check(
    "admin dashboard returns counts",
    dashboard.status === 200 && typeof dashboard.data?.bookings === "number",
  );

  // Lab workflow: booking → order → sample → result → release → PDF
  const order = await call(`/api/admin/bookings/${booking.data.id}/convert-order`, {
    method: "POST",
    token: adminToken,
  });
  check("booking converts to a lab order", order.status === 201 && Boolean(order.data?.orderNumber));

  const sample = await call("/api/admin/samples", {
    method: "POST",
    token: adminToken,
    body: { orderId: order.data?.id, specimenType: "دم", notes: "عينة اختبار آلي." },
  });
  check("sample is registered", sample.status === 201 && Boolean(sample.data?.sampleCode));

  const sampleStatus = sample.data?.id
    ? await call(`/api/admin/samples/${sample.data.id}/status`, {
        method: "PATCH",
        token: adminToken,
        body: { status: "COMPLETED" },
      })
    : { status: 0 };
  check("sample status can advance", sampleStatus.status === 200 && sampleStatus.data?.status === "COMPLETED");

  const result = await call("/api/admin/results", {
    method: "POST",
    token: adminToken,
    body: {
      orderId: order.data?.id,
      notes: "نتيجة اختبار آلي.",
      items: [
        {
          testName: "صورة دم كاملة",
          value: "12.5",
          unit: "g/dL",
          referenceRange: "12–16",
          flag: "طبيعي",
        },
      ],
    },
  });
  check("result draft is created", result.status === 201 && result.data?.status === "DRAFT");

  const approved = result.data?.id
    ? await call(`/api/admin/results/${result.data.id}/approve`, { method: "POST", token: adminToken })
    : { status: 0 };
  check("result can be approved", approved.status === 200 && approved.data?.status === "APPROVED");

  const released = result.data?.id
    ? await call(`/api/admin/results/${result.data.id}/release`, { method: "POST", token: adminToken })
    : { status: 0 };
  check("result can be released", released.status === 200 && released.data?.status === "RELEASED");

  if (result.data?.id) {
    const form = new FormData();
    form.append(
      "file",
      new Blob(["%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n"], { type: "application/pdf" }),
      "report.pdf",
    );
    const uploadRes = await fetch(`${BASE}/api/admin/results/${result.data.id}/report`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: form,
    });
    check("PDF report uploads", uploadRes.status === 200, `status ${uploadRes.status}`);

    const report = await call(`/api/admin/results/${result.data.id}/report`, { token: adminToken });
    check(
      "uploaded report downloads as PDF",
      report.status === 200 && (report.headers.get("content-type") || "").includes("application/pdf"),
    );
  } else {
    check("PDF report uploads", false, "no result id");
  }

  const anonymousUsers = await call("/api/admin/users");
  check("admin endpoints reject anonymous requests", anonymousUsers.status === 401);

  const patientLogin = await call("/api/auth/patient/login", {
    method: "POST",
    body: { email: "patient@example.com", password: "Patient123!" },
  });
  check("seeded patient can sign in", patientLogin.status === 200 && Boolean(patientLogin.data?.token));
  const patientToken = patientLogin.data?.token;

  const patientOnAdmin = await call("/api/admin/users", { token: patientToken });
  check("patient token cannot use admin endpoints", patientOnAdmin.status === 403);

  const receptionLogin = await call("/api/auth/staff/login", {
    method: "POST",
    body: { email: "reception@example.com", password: "Reception123!" },
  });
  const receptionToken = receptionLogin.data?.token;
  check("reception account can sign in", receptionLogin.status === 200 && Boolean(receptionToken));

  const receptionOnUsers = await call("/api/admin/users", { token: receptionToken });
  check("role guard blocks receptionist from user management", receptionOnUsers.status === 403);

  const users = await call("/api/admin/users", { token: adminToken });
  check(
    "user list never exposes password hashes",
    users.status === 200 &&
      Array.isArray(users.data) &&
      users.data.every((user) => !("passwordHash" in user)),
  );

  const audit = await call("/api/admin/audit", { token: adminToken });
  check("audit log is readable by admin", audit.status === 200 && Array.isArray(audit.data));

  // Patient isolation
  const profile = await call("/api/patient/profile", { token: patientToken });
  check("patient profile loads", profile.status === 200 && profile.data?.email === "patient@example.com");

  const bookings = await call("/api/patient/bookings", { token: patientToken });
  check("patient bookings load", bookings.status === 200 && Array.isArray(bookings.data));

  const resultsList = await call("/api/patient/results", { token: patientToken });
  check(
    "released results load",
    resultsList.status === 200 && Array.isArray(resultsList.data) && resultsList.data.length > 0,
  );

  const otherEmail = `smoke.patient.${stamp}@example.com`;
  const registered = await call("/api/auth/patient/register", {
    method: "POST",
    body: { name: "مريض اختبار", email: otherEmail, phone: `015${phoneSuffix}`, password: "SmokeTest123!" },
  });
  check("new patient can register", registered.status === 201 && Boolean(registered.data?.token));

  const ownResultId = resultsList.data?.[0]?.id;
  if (registered.data?.token && ownResultId) {
    const stolen = await call(`/api/patient/results/${ownResultId}`, {
      token: registered.data.token,
    });
    check("patients cannot read another patient's result", stolen.status === 404);
  } else {
    check("patients cannot read another patient's result", false, "no result id available");
  }

  const anonymousBookingView = await call("/api/patient/bookings");
  check("patient endpoints reject anonymous requests", anonymousBookingView.status === 401);

  const missing = await call("/api/does-not-exist");
  check("unknown API routes return JSON 404", missing.status === 404 && Boolean(missing.data?.error));

  const failed = results.filter((result) => !result.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) {
    console.error(`\n${failed.length} check(s) failed:`);
    failed.forEach((result) => console.error(` - ${result.name}${result.detail ? ` (${result.detail})` : ""}`));
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
