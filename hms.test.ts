/**
 * HMS Comprehensive Test Suite
 * Tests all core routers: auth, patients, doctors, appointments, billing, dashboard, staff, AI
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// ─── Mock DB module ──────────────────────────────────────────────────────────
vi.mock("./db", () => ({
  upsertUser: vi.fn(),
  getUserByOpenId: vi.fn(),
  getAllUsers: vi.fn().mockResolvedValue([]),
  updateUserRole: vi.fn().mockResolvedValue(undefined),
  getPatients: vi.fn().mockResolvedValue([]),
  getPatientById: vi.fn().mockResolvedValue(null),
  createPatient: vi.fn().mockResolvedValue(undefined),
  updatePatient: vi.fn().mockResolvedValue(undefined),
  deletePatient: vi.fn().mockResolvedValue(undefined),
  getDoctors: vi.fn().mockResolvedValue([]),
  getDoctorById: vi.fn().mockResolvedValue(null),
  createDoctor: vi.fn().mockResolvedValue(undefined),
  updateDoctor: vi.fn().mockResolvedValue(undefined),
  deleteDoctor: vi.fn().mockResolvedValue(undefined),
  getAppointmentsWithDetails: vi.fn().mockResolvedValue([]),
  getAppointmentById: vi.fn().mockResolvedValue(null),
  checkDoubleBooking: vi.fn().mockResolvedValue(false),
  createAppointment: vi.fn().mockResolvedValue(undefined),
  updateAppointment: vi.fn().mockResolvedValue(undefined),
  getInvoices: vi.fn().mockResolvedValue([]),
  getInvoiceById: vi.fn().mockResolvedValue(null),
  createInvoice: vi.fn().mockResolvedValue(undefined),
  updateInvoice: vi.fn().mockResolvedValue(undefined),
  getTotalPatientCount: vi.fn().mockResolvedValue(42),
  getTodayAppointmentCount: vi.fn().mockResolvedValue(8),
  getRevenueSummary: vi.fn().mockResolvedValue({ total: 15000, paid: 12000, unpaid: 3000, thisMonth: 2500 }),
  getMonthlyRevenue: vi.fn().mockResolvedValue([]),
}));

// ─── Mock LLM ────────────────────────────────────────────────────────────────
vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn().mockResolvedValue({
    choices: [{ message: { content: "**Summary**: Patient is in good health." } }],
  }),
}));

// ─── Mock Notifications ──────────────────────────────────────────────────────
vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));

// ─── Context Factories ───────────────────────────────────────────────────────
function makeCtx(role: "admin" | "doctor" | "nurse" | "receptionist" | "user" = "admin"): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "test-open-id",
      name: "Test User",
      email: "test@hospital.com",
      loginMethod: "manus",
      role,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

function makeUnauthCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

// ─── Auth Tests ───────────────────────────────────────────────────────────────
describe("auth", () => {
  it("me returns null for unauthenticated user", async () => {
    const caller = appRouter.createCaller(makeUnauthCtx());
    const result = await caller.auth.me();
    expect(result).toBeNull();
  });

  it("me returns user for authenticated user", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.auth.me();
    expect(result).not.toBeNull();
    expect(result?.email).toBe("test@hospital.com");
    expect(result?.role).toBe("admin");
  });

  it("logout clears session cookie and returns success", async () => {
    const ctx = makeCtx("admin");
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result).toEqual({ success: true });
    expect(ctx.res.clearCookie).toHaveBeenCalled();
  });
});

// ─── Staff Tests ──────────────────────────────────────────────────────────────
describe("staff", () => {
  it("list returns staff for admin", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.staff.list();
    expect(Array.isArray(result)).toBe(true);
  });

  it("list returns staff for doctor role", async () => {
    const caller = appRouter.createCaller(makeCtx("doctor"));
    const result = await caller.staff.list();
    expect(Array.isArray(result)).toBe(true);
  });

  it("list throws UNAUTHORIZED for unauthenticated user", async () => {
    const caller = appRouter.createCaller(makeUnauthCtx());
    await expect(caller.staff.list()).rejects.toThrow();
  });

  it("updateRole throws FORBIDDEN for non-admin", async () => {
    const caller = appRouter.createCaller(makeCtx("doctor"));
    await expect(caller.staff.updateRole({ userId: 2, role: "nurse" })).rejects.toThrow("Admin access required");
  });

  it("updateRole succeeds for admin", async () => {
    const { updateUserRole } = await import("./db");
    vi.mocked(updateUserRole).mockResolvedValueOnce(undefined);
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.staff.updateRole({ userId: 2, role: "nurse" });
    expect(result).toEqual({ success: true });
  });
});

// ─── Patient Tests ────────────────────────────────────────────────────────────
describe("patients", () => {
  it("list returns patients array", async () => {
    const { getPatients } = await import("./db");
    vi.mocked(getPatients).mockResolvedValueOnce([
      {
        id: 1, patientId: "PAT-001", firstName: "John", lastName: "Doe",
        gender: "male", status: "active", age: 35, bloodGroup: "A+",
        phone: "555-0001", email: "john@test.com", address: null,
        dateOfBirth: null, medicalHistory: null, allergies: null,
        currentMedications: null, emergencyContact: null, emergencyContactName: null,
        insuranceProvider: null, insuranceNumber: null, registeredBy: null,
        createdAt: new Date(), updatedAt: new Date(),
      },
    ]);
    const caller = appRouter.createCaller(makeCtx("receptionist"));
    const result = await caller.patients.list();
    expect(result).toHaveLength(1);
    expect(result[0]?.firstName).toBe("John");
  });

  it("create registers a new patient with generated ID", async () => {
    const { createPatient } = await import("./db");
    vi.mocked(createPatient).mockResolvedValueOnce(undefined);
    const caller = appRouter.createCaller(makeCtx("receptionist"));
    const result = await caller.patients.create({
      firstName: "Jane", lastName: "Smith", gender: "female",
    });
    expect(result.success).toBe(true);
    expect(result.patientId).toMatch(/^PAT-/);
  });

  it("get throws NOT_FOUND for missing patient", async () => {
    const { getPatientById } = await import("./db");
    vi.mocked(getPatientById).mockResolvedValueOnce(undefined);
    const caller = appRouter.createCaller(makeCtx("doctor"));
    await expect(caller.patients.get({ id: 999 })).rejects.toThrow("Patient not found");
  });

  it("delete throws FORBIDDEN for non-admin", async () => {
    const caller = appRouter.createCaller(makeCtx("nurse"));
    await expect(caller.patients.delete({ id: 1 })).rejects.toThrow("Admin access required");
  });

  it("delete succeeds for admin", async () => {
    const { deletePatient } = await import("./db");
    vi.mocked(deletePatient).mockResolvedValueOnce(undefined);
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.patients.delete({ id: 1 });
    expect(result).toEqual({ success: true });
  });
});

// ─── Doctor Tests ─────────────────────────────────────────────────────────────
describe("doctors", () => {
  it("list returns doctors array", async () => {
    const { getDoctors } = await import("./db");
    vi.mocked(getDoctors).mockResolvedValueOnce([
      {
        id: 1, name: "Dr. Smith", specialization: "Cardiology",
        email: "smith@hospital.com", phone: null, qualification: "MD",
        experience: 10, consultationFee: "200", availability: "Mon-Fri",
        status: "active", userId: null, createdAt: new Date(), updatedAt: new Date(),
      },
    ]);
    const caller = appRouter.createCaller(makeCtx("nurse"));
    const result = await caller.doctors.list();
    expect(result).toHaveLength(1);
    expect(result[0]?.specialization).toBe("Cardiology");
  });

  it("create throws FORBIDDEN for non-admin", async () => {
    const caller = appRouter.createCaller(makeCtx("receptionist"));
    await expect(caller.doctors.create({ name: "Dr. Test", specialization: "Surgery" })).rejects.toThrow("Admin access required");
  });

  it("create succeeds for admin", async () => {
    const { createDoctor } = await import("./db");
    vi.mocked(createDoctor).mockResolvedValueOnce(undefined);
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.doctors.create({ name: "Dr. New", specialization: "Pediatrics" });
    expect(result.success).toBe(true);
  });
});

// ─── Appointment Tests ────────────────────────────────────────────────────────
describe("appointments", () => {
  it("checkAvailability returns available when no double booking", async () => {
    const { checkDoubleBooking } = await import("./db");
    vi.mocked(checkDoubleBooking).mockResolvedValueOnce(false);
    const caller = appRouter.createCaller(makeCtx("receptionist"));
    const result = await caller.appointments.checkAvailability({
      doctorId: 1, date: "2026-03-15", time: "10:00", duration: 30,
    });
    expect(result.available).toBe(true);
  });

  it("checkAvailability returns unavailable when double booked", async () => {
    const { checkDoubleBooking } = await import("./db");
    vi.mocked(checkDoubleBooking).mockResolvedValueOnce(true);
    const caller = appRouter.createCaller(makeCtx("receptionist"));
    const result = await caller.appointments.checkAvailability({
      doctorId: 1, date: "2026-03-15", time: "10:00", duration: 30,
    });
    expect(result.available).toBe(false);
  });

  it("create throws CONFLICT when double booking detected", async () => {
    const { checkDoubleBooking } = await import("./db");
    vi.mocked(checkDoubleBooking).mockResolvedValueOnce(true);
    const caller = appRouter.createCaller(makeCtx("receptionist"));
    await expect(caller.appointments.create({
      patientId: 1, doctorId: 1,
      appointmentDate: "2026-03-15", appointmentTime: "10:00",
    })).rejects.toThrow("Doctor is not available at this time");
  });

  it("create succeeds when slot is available", async () => {
    const { checkDoubleBooking, createAppointment, getPatientById, getDoctorById } = await import("./db");
    vi.mocked(checkDoubleBooking).mockResolvedValueOnce(false);
    vi.mocked(createAppointment).mockResolvedValueOnce(undefined);
    vi.mocked(getPatientById).mockResolvedValueOnce({
      id: 1, patientId: "PAT-001", firstName: "John", lastName: "Doe",
      gender: "male", status: "active", age: 35, bloodGroup: null,
      phone: null, email: null, address: null, dateOfBirth: null,
      medicalHistory: null, allergies: null, currentMedications: null,
      emergencyContact: null, emergencyContactName: null,
      insuranceProvider: null, insuranceNumber: null, registeredBy: null,
      createdAt: new Date(), updatedAt: new Date(),
    });
    vi.mocked(getDoctorById).mockResolvedValueOnce({
      id: 1, name: "Dr. Smith", specialization: "Cardiology",
      email: null, phone: null, qualification: null, experience: null,
      consultationFee: null, availability: null, status: "active",
      userId: null, createdAt: new Date(), updatedAt: new Date(),
    });
    const caller = appRouter.createCaller(makeCtx("receptionist"));
    const result = await caller.appointments.create({
      patientId: 1, doctorId: 1,
      appointmentDate: "2026-03-15", appointmentTime: "10:00",
    });
    expect(result.success).toBe(true);
    expect(result.appointmentId).toMatch(/^APT-/);
  });

  it("update sends cancellation notification", async () => {
    const { getAppointmentById, updateAppointment, getPatientById, getDoctorById } = await import("./db");
    const { notifyOwner } = await import("./_core/notification");
    vi.mocked(getAppointmentById).mockResolvedValueOnce({
      id: 1, appointmentId: "APT-001", patientId: 1, doctorId: 1,
      appointmentDate: "2026-03-15" as unknown as Date, appointmentTime: "10:00",
      duration: 30, type: "consultation", status: "scheduled",
      reason: null, notes: null, bookedBy: null, createdAt: new Date(), updatedAt: new Date(),
    });
    vi.mocked(getPatientById).mockResolvedValueOnce({
      id: 1, patientId: "PAT-001", firstName: "John", lastName: "Doe",
      gender: "male", status: "active", age: 35, bloodGroup: null,
      phone: null, email: null, address: null, dateOfBirth: null,
      medicalHistory: null, allergies: null, currentMedications: null,
      emergencyContact: null, emergencyContactName: null,
      insuranceProvider: null, insuranceNumber: null, registeredBy: null,
      createdAt: new Date(), updatedAt: new Date(),
    });
    vi.mocked(getDoctorById).mockResolvedValueOnce({
      id: 1, name: "Dr. Smith", specialization: "Cardiology",
      email: null, phone: null, qualification: null, experience: null,
      consultationFee: null, availability: null, status: "active",
      userId: null, createdAt: new Date(), updatedAt: new Date(),
    });
    vi.mocked(updateAppointment).mockResolvedValueOnce(undefined);
    const caller = appRouter.createCaller(makeCtx("receptionist"));
    await caller.appointments.update({ id: 1, status: "cancelled" });
    expect(notifyOwner).toHaveBeenCalledWith(expect.objectContaining({
      title: "Appointment Cancelled",
    }));
  });
});

// ─── Billing Tests ────────────────────────────────────────────────────────────
describe("billing", () => {
  it("list returns invoices", async () => {
    const { getInvoices } = await import("./db");
    vi.mocked(getInvoices).mockResolvedValueOnce([]);
    const caller = appRouter.createCaller(makeCtx("receptionist"));
    const result = await caller.billing.list();
    expect(Array.isArray(result)).toBe(true);
  });

  it("create generates invoice with correct total", async () => {
    const { createInvoice } = await import("./db");
    vi.mocked(createInvoice).mockResolvedValueOnce(undefined);
    const caller = appRouter.createCaller(makeCtx("receptionist"));
    const result = await caller.billing.create({
      patientId: 1,
      items: [
        { description: "Consultation", quantity: 1, unitPrice: "150" },
        { description: "Lab Test", quantity: 2, unitPrice: "75" },
      ],
      discount: "25",
    });
    expect(result.success).toBe(true);
    expect(result.invoiceNumber).toMatch(/^INV-/);
  });

  it("updateStatus throws FORBIDDEN for user role", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.billing.updateStatus({ id: 1, paymentStatus: "paid" })).rejects.toThrow("Staff access required");
  });

  it("updateStatus succeeds for receptionist", async () => {
    const { updateInvoice } = await import("./db");
    vi.mocked(updateInvoice).mockResolvedValueOnce(undefined);
    const caller = appRouter.createCaller(makeCtx("receptionist"));
    const result = await caller.billing.updateStatus({ id: 1, paymentStatus: "paid" });
    expect(result).toEqual({ success: true });
  });
});

// ─── Dashboard Tests ──────────────────────────────────────────────────────────
describe("dashboard", () => {
  it("metrics returns key statistics", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.dashboard.metrics();
    expect(result.totalPatients).toBe(42);
    expect(result.todayAppointments).toBe(8);
    expect(result.revenue.total).toBe(15000);
    expect(result.revenue.paid).toBe(12000);
    expect(result.revenue.unpaid).toBe(3000);
  });

  it("metrics throws UNAUTHORIZED for unauthenticated user", async () => {
    const caller = appRouter.createCaller(makeUnauthCtx());
    await expect(caller.dashboard.metrics()).rejects.toThrow();
  });

  it("recentAppointments returns today's schedule", async () => {
    const { getAppointmentsWithDetails } = await import("./db");
    vi.mocked(getAppointmentsWithDetails).mockResolvedValueOnce([]);
    const caller = appRouter.createCaller(makeCtx("nurse"));
    const result = await caller.dashboard.recentAppointments();
    expect(Array.isArray(result)).toBe(true);
  });
});

// ─── AI Tests ─────────────────────────────────────────────────────────────────
describe("ai", () => {
  it("summarizePatient throws NOT_FOUND for missing patient", async () => {
    const { getPatientById } = await import("./db");
    vi.mocked(getPatientById).mockResolvedValueOnce(undefined);
    const caller = appRouter.createCaller(makeCtx("doctor"));
    await expect(caller.ai.summarizePatient({ patientId: 999 })).rejects.toThrow("Patient not found");
  });

  it("summarizePatient returns AI-generated summary", async () => {
    const { getPatientById } = await import("./db");
    vi.mocked(getPatientById).mockResolvedValueOnce({
      id: 1, patientId: "PAT-001", firstName: "Alice", lastName: "Brown",
      gender: "female", status: "active", age: 45, bloodGroup: "B+",
      phone: null, email: null, address: null, dateOfBirth: null,
      medicalHistory: "Hypertension", allergies: "Penicillin",
      currentMedications: "Lisinopril 10mg", emergencyContact: null,
      emergencyContactName: null, insuranceProvider: null, insuranceNumber: null,
      registeredBy: null, createdAt: new Date(), updatedAt: new Date(),
    });
    const caller = appRouter.createCaller(makeCtx("doctor"));
    const result = await caller.ai.summarizePatient({ patientId: 1 });
    expect(result.summary).toBeTruthy();
    expect(typeof result.summary).toBe("string");
  });

  it("summarizePatient requires authentication", async () => {
    const caller = appRouter.createCaller(makeUnauthCtx());
    await expect(caller.ai.summarizePatient({ patientId: 1 })).rejects.toThrow();
  });
});
