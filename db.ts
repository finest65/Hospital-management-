import { and, count, desc, eq, gte, like, lte, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertAppointment,
  InsertDoctor,
  InsertInvoice,
  InsertInvoiceItem,
  InsertPatient,
  InsertUser,
  appointments,
  doctors,
  invoiceItems,
  invoices,
  patients,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ────────────────────────────────────────────────────────────────────
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot upsert user: database not available"); return; }

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  type TextField = (typeof textFields)[number];
  const assignNullable = (field: TextField) => {
    const value = user[field];
    if (value === undefined) return;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  };
  textFields.forEach(assignNullable);
  if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
  if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
  else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).orderBy(desc(users.createdAt));
}

export async function updateUserRole(userId: number, role: "user" | "admin" | "doctor" | "nurse" | "receptionist") {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ role }).where(eq(users.id, userId));
}

// ─── Doctors ──────────────────────────────────────────────────────────────────
export async function createDoctor(data: InsertDoctor) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const [result] = await db.insert(doctors).values(data);
  return result;
}

export async function getDoctors(status?: "active" | "inactive") {
  const db = await getDb();
  if (!db) return [];
  if (status) return db.select().from(doctors).where(eq(doctors.status, status)).orderBy(doctors.name);
  return db.select().from(doctors).orderBy(doctors.name);
}

export async function getDoctorById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(doctors).where(eq(doctors.id, id)).limit(1);
  return result[0];
}

export async function updateDoctor(id: number, data: Partial<InsertDoctor>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(doctors).set(data).where(eq(doctors.id, id));
}

export async function deleteDoctor(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(doctors).where(eq(doctors.id, id));
}

// ─── Patients ─────────────────────────────────────────────────────────────────
export async function createPatient(data: InsertPatient) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const [result] = await db.insert(patients).values(data);
  return result;
}

export async function getPatients(search?: string, status?: string) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (search) {
    conditions.push(
      or(
        like(patients.firstName, `%${search}%`),
        like(patients.lastName, `%${search}%`),
        like(patients.patientId, `%${search}%`),
        like(patients.phone, `%${search}%`),
        like(patients.email, `%${search}%`)
      )
    );
  }
  if (status) conditions.push(eq(patients.status, status as "active" | "inactive" | "discharged"));
  if (conditions.length > 0) return db.select().from(patients).where(and(...conditions)).orderBy(desc(patients.createdAt));
  return db.select().from(patients).orderBy(desc(patients.createdAt));
}

export async function getPatientById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(patients).where(eq(patients.id, id)).limit(1);
  return result[0];
}

export async function getPatientByPatientId(patientId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(patients).where(eq(patients.patientId, patientId)).limit(1);
  return result[0];
}

export async function updatePatient(id: number, data: Partial<InsertPatient>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(patients).set(data).where(eq(patients.id, id));
}

export async function deletePatient(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(patients).where(eq(patients.id, id));
}

export async function getTotalPatientCount() {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.select({ count: count() }).from(patients);
  return result[0]?.count ?? 0;
}

// ─── Appointments ─────────────────────────────────────────────────────────────
export async function createAppointment(data: InsertAppointment) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const [result] = await db.insert(appointments).values(data);
  return result;
}

export async function getAppointments(filters?: {
  doctorId?: number;
  patientId?: number;
  date?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
}) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.doctorId) conditions.push(eq(appointments.doctorId, filters.doctorId));
  if (filters?.patientId) conditions.push(eq(appointments.patientId, filters.patientId));
  if (filters?.date) conditions.push(sql`${appointments.appointmentDate} = ${filters.date}`);
  if (filters?.status) conditions.push(eq(appointments.status, filters.status as "scheduled" | "confirmed" | "completed" | "cancelled" | "no-show"));
  if (filters?.startDate) conditions.push(sql`${appointments.appointmentDate} >= ${filters.startDate}`);
  if (filters?.endDate) conditions.push(sql`${appointments.appointmentDate} <= ${filters.endDate}`);
  if (conditions.length > 0) return db.select().from(appointments).where(and(...conditions)).orderBy(sql`appointments.appointmentDate ASC, appointments.appointmentTime ASC`);
  return db.select().from(appointments).orderBy(sql`appointments.appointmentDate DESC, appointments.appointmentTime ASC`);
}

export async function getAppointmentById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(appointments).where(eq(appointments.id, id)).limit(1);
  return result[0];
}

export async function checkDoubleBooking(doctorId: number, date: string, time: string, duration: number, excludeId?: number) {
  const db = await getDb();
  if (!db) return false;
  const existing = await db.select().from(appointments).where(
    and(
      eq(appointments.doctorId, doctorId),
      sql`${appointments.appointmentDate} = ${date}`,
      or(
        eq(appointments.status, "scheduled"),
        eq(appointments.status, "confirmed")
      )
    )
  );
  const newStart = timeToMinutes(time);
  const newEnd = newStart + duration;
  for (const appt of existing) {
    if (excludeId && appt.id === excludeId) continue;
    const existStart = timeToMinutes(appt.appointmentTime);
    const existEnd = existStart + (appt.duration ?? 30);
    if (newStart < existEnd && newEnd > existStart) return true;
  }
  return false;
}

function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export async function updateAppointment(id: number, data: Partial<InsertAppointment>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(appointments).set(data).where(eq(appointments.id, id));
}

export async function getTodayAppointmentCount() {
  const db = await getDb();
  if (!db) return 0;
  const today = new Date().toISOString().split("T")[0]!;
  const result = await db.select({ count: count() }).from(appointments)
    .where(and(sql`${appointments.appointmentDate} = ${today}`, or(eq(appointments.status, "scheduled"), eq(appointments.status, "confirmed"))));
  return result[0]?.count ?? 0;
}

export async function getAppointmentsWithDetails(filters?: {
  doctorId?: number;
  patientId?: number;
  date?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
}) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.doctorId) conditions.push(eq(appointments.doctorId, filters.doctorId));
  if (filters?.patientId) conditions.push(eq(appointments.patientId, filters.patientId));
  if (filters?.date) conditions.push(sql`${appointments.appointmentDate} = ${filters.date}`);
  if (filters?.status) conditions.push(eq(appointments.status, filters.status as "scheduled" | "confirmed" | "completed" | "cancelled" | "no-show"));
  if (filters?.startDate) conditions.push(sql`${appointments.appointmentDate} >= ${filters.startDate}`);
  if (filters?.endDate) conditions.push(sql`${appointments.appointmentDate} <= ${filters.endDate}`);

  const query = db
    .select({
      appointment: appointments,
      patient: { id: patients.id, firstName: patients.firstName, lastName: patients.lastName, patientId: patients.patientId, phone: patients.phone },
      doctor: { id: doctors.id, name: doctors.name, specialization: doctors.specialization },
    })
    .from(appointments)
    .leftJoin(patients, eq(appointments.patientId, patients.id))
    .leftJoin(doctors, eq(appointments.doctorId, doctors.id));

  if (conditions.length > 0) {
    return query.where(and(...conditions)).orderBy(sql`appointments.appointmentDate ASC, appointments.appointmentTime ASC`);
  }
  return query.orderBy(sql`appointments.appointmentDate DESC, appointments.appointmentTime ASC`);
}

// ─── Invoices ─────────────────────────────────────────────────────────────────
export async function createInvoice(data: InsertInvoice, items: InsertInvoiceItem[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const [result] = await db.insert(invoices).values(data);
  const insertedId = (result as { insertId: number }).insertId;
  if (items.length > 0) {
    await db.insert(invoiceItems).values(items.map(i => ({ ...i, invoiceId: insertedId })));
  }
  return insertedId;
}

export async function getInvoices(filters?: { patientId?: number; paymentStatus?: string }) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.patientId) conditions.push(eq(invoices.patientId, filters.patientId));
  if (filters?.paymentStatus) conditions.push(eq(invoices.paymentStatus, filters.paymentStatus as "unpaid" | "paid" | "partial" | "refunded"));
  const query = db
    .select({
      invoice: invoices,
      patient: { id: patients.id, firstName: patients.firstName, lastName: patients.lastName, patientId: patients.patientId },
      doctor: { id: doctors.id, name: doctors.name, specialization: doctors.specialization },
    })
    .from(invoices)
    .leftJoin(patients, eq(invoices.patientId, patients.id))
    .leftJoin(doctors, eq(invoices.doctorId, doctors.id));
  if (conditions.length > 0) return query.where(and(...conditions)).orderBy(desc(invoices.createdAt));
  return query.orderBy(desc(invoices.createdAt));
}

export async function getInvoiceById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select({
      invoice: invoices,
      patient: { id: patients.id, firstName: patients.firstName, lastName: patients.lastName, patientId: patients.patientId, phone: patients.phone, email: patients.email },
      doctor: { id: doctors.id, name: doctors.name, specialization: doctors.specialization },
    })
    .from(invoices)
    .leftJoin(patients, eq(invoices.patientId, patients.id))
    .leftJoin(doctors, eq(invoices.doctorId, doctors.id))
    .where(eq(invoices.id, id))
    .limit(1);
  if (!result[0]) return undefined;
  const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, id));
  return { ...result[0], items };
}

export async function updateInvoice(id: number, data: Partial<InsertInvoice>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(invoices).set(data).where(eq(invoices.id, id));
}

export async function getRevenueSummary() {
  const db = await getDb();
  if (!db) return { total: 0, paid: 0, unpaid: 0, thisMonth: 0 };
  const allInvoices = await db.select({ total: invoices.total, paymentStatus: invoices.paymentStatus, createdAt: invoices.createdAt }).from(invoices);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  let total = 0, paid = 0, unpaid = 0, thisMonth = 0;
  for (const inv of allInvoices) {
    const t = parseFloat(String(inv.total) ?? "0");
    total += t;
    if (inv.paymentStatus === "paid") paid += t;
    else if (inv.paymentStatus === "unpaid") unpaid += t;
    if (inv.createdAt >= monthStart) thisMonth += t;
  }
  return { total, paid, unpaid, thisMonth };
}

export async function getMonthlyRevenue() {
  const db = await getDb();
  if (!db) return [];
  const result = await db.execute(sql`
    SELECT 
      DATE_FORMAT(createdAt, '%Y-%m') as month,
      SUM(CAST(total AS DECIMAL(10,2))) as revenue,
      COUNT(*) as count
    FROM invoices
    WHERE createdAt >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
    GROUP BY DATE_FORMAT(createdAt, '%Y-%m')
    ORDER BY month ASC
  `);
  return (result[0] as unknown) as { month: string; revenue: string; count: number }[];
}
