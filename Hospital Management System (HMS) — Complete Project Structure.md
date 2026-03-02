# Hospital Management System (HMS) — Complete Project Structure

## Overview
MediCore HMS is a full-stack hospital management system built with React 19, Node.js/Express, tRPC, MySQL, and TypeScript. The system features role-based access control, patient management, appointment scheduling, billing, and AI-powered medical summaries.

---

## Project Architecture

### Frontend (React 19 + TypeScript)
**Location:** `client/src/`

#### Pages
- **Home.tsx** — Dashboard with KPI cards (total patients, today's appointments, revenue) and 6-month revenue chart
- **Patients.tsx** — Patient list with search, filters, create/edit/delete forms, status indicators
- **PatientDetail.tsx** — Individual patient view with AI medical summary, edit form, appointment history
- **Appointments.tsx** — Appointment booking with double-booking prevention, date/status filters, status updates
- **Doctors.tsx** — Doctor profile management with specialization assignment and appointment viewing
- **Billing.tsx** — Invoice list with payment status tracking, create invoice form, payment method selection
- **InvoiceDetail.tsx** — Full invoice view with line items, totals, payment status, and print functionality
- **Staff.tsx** — Admin-only staff role management interface

#### Components
- **DashboardLayout.tsx** — Sidebar navigation with role-aware menu items, resizable sidebar, user profile dropdown
- **DashboardLayoutSkeleton.tsx** — Loading skeleton during auth checks
- **ui/** — 50+ shadcn/ui components (Button, Card, Dialog, Select, Table, etc.)

#### Styling
- **index.css** — Editorial design system with cream background, Playfair Display serif, dark sidebar theme, badge utilities for status indicators

#### Hooks & Utilities
- **useAuth()** — Authentication state and logout
- **useMobile()** — Responsive breakpoint detection
- **trpc.ts** — tRPC client setup

---

### Backend (Node.js + Express + tRPC)
**Location:** `server/`

#### Database Layer (`db.ts`)
Query helpers for all entities:
- `getPatients()`, `getPatientById()`, `createPatient()`, `updatePatient()`, `deletePatient()`
- `getDoctors()`, `getDoctorById()`, `createDoctor()`, `updateDoctor()`, `deleteDoctor()`
- `getAppointmentsWithDetails()`, `getAppointmentById()`, `checkDoubleBooking()`, `createAppointment()`, `updateAppointment()`
- `getInvoices()`, `getInvoiceById()`, `createInvoice()`, `updateInvoice()`
- `getTotalPatientCount()`, `getTodayAppointmentCount()`, `getRevenueSummary()`, `getMonthlyRevenue()`

#### tRPC Routers (`routers.ts`)
**Auth Router**
- `me` — Get current user
- `logout` — Clear session cookie
- `registerStaff` — Create new staff member (admin only)
- `updateRole` — Change staff role (admin only)

**Staff Router**
- `list` — Get all staff members (staff access)
- `updateRole` — Update staff role (admin only)

**Patients Router**
- `list` — Get patients with optional filters
- `get` — Get single patient by ID
- `create` — Register new patient
- `update` — Edit patient record
- `delete` — Remove patient (admin only)

**Doctors Router**
- `list` — Get all doctors with optional filters
- `get` — Get single doctor
- `create` — Add new doctor (admin only)
- `update` — Edit doctor profile (admin only)
- `delete` — Remove doctor (admin only)

**Appointments Router**
- `list` — Get appointments with optional filters (date, doctor, status)
- `get` — Get single appointment
- `checkAvailability` — Check for double-booking conflicts
- `create` — Book new appointment (prevents double-booking)
- `update` — Modify appointment (status, date, time)

**Billing Router**
- `list` — Get invoices with optional filters
- `get` — Get single invoice
- `create` — Generate invoice with line items, tax, discount
- `updateStatus` — Update payment status (paid/unpaid/partial/refunded)

**Dashboard Router**
- `metrics` — Get KPI data (total patients, today's appointments, revenue summary)
- `recentAppointments` — Get today's appointment schedule

**AI Router**
- `summarizePatient` — Generate LLM-powered medical history summary

#### Core Infrastructure (`server/_core/`)
- **context.ts** — tRPC context with user authentication
- **trpc.ts** — tRPC server setup with procedures (public, protected, staff, admin)
- **oauth.ts** — Manus OAuth integration
- **llm.ts** — LLM integration for medical summaries
- **notification.ts** — Owner notification system
- **env.ts** — Environment variable configuration
- **index.ts** — Express server and route setup

---

### Database Schema (`drizzle/schema.ts`)
**Tables:**

1. **users** — Staff accounts with roles (admin, doctor, nurse, receptionist)
2. **patients** — Patient records with medical history, allergies, medications
3. **doctors** — Doctor profiles with specialization and consultation fees
4. **appointments** — Appointment bookings with date/time, status, and doctor assignment
5. **invoices** — Billing records with payment status and due dates
6. **invoice_items** — Line items for each invoice

---

## Key Features

### 1. Role-Based Access Control
- **Admin** — Full system access, staff management, can delete patients/doctors
- **Doctor** — View patients, AI summaries, manage appointments
- **Nurse** — Patient management, appointment scheduling
- **Receptionist** — Patient registration, appointment booking, billing

### 2. Double-Booking Prevention
The `checkDoubleBooking()` function validates appointment slots before booking:
- Checks doctor availability for requested date/time
- Prevents overlapping appointments
- Allows exclusion of existing appointment ID for updates

### 3. AI Medical Summaries
The `summarizePatient` mutation uses the LLM API to generate:
- Key health concerns
- Relevant medical history highlights
- Allergy alerts
- Current medication notes
- Clinical recommendations

### 4. Automated Notifications
Owner receives notifications on:
- New appointment booking
- Appointment cancellation
- System events

### 5. Invoice Management
- Generate invoices with multiple line items
- Apply tax and discounts
- Track payment status (Paid/Unpaid/Partial/Refunded)
- Support multiple payment methods (cash, card, insurance, online)

---

## Testing

**Test File:** `server/hms.test.ts`

**Coverage:** 32 passing tests across all routers
- Auth (me, logout)
- Staff (list, updateRole)
- Patients (create, list, get, delete)
- Doctors (list, create)
- Appointments (checkAvailability, create, update with notifications)
- Billing (list, create, updateStatus)
- Dashboard (metrics, recentAppointments)
- AI (summarizePatient)

**Run tests:**
```bash
pnpm test
```

---

## File Structure

```
hospital-management-system/
├── client/
│   ├── src/
│   │   ├── pages/           # Page components (Home, Patients, Appointments, etc.)
│   │   ├── components/      # Reusable UI components
│   │   ├── contexts/        # React contexts (ThemeContext)
│   │   ├── hooks/           # Custom hooks (useAuth, useMobile)
│   │   ├── lib/             # Utilities (trpc client)
│   │   ├── _core/           # Auth hooks
│   │   ├── App.tsx          # Router setup
│   │   ├── main.tsx         # React entry point
│   │   └── index.css        # Global styles + design system
│   ├── index.html           # HTML template with Google Fonts
│   └── public/              # Static assets
├── server/
│   ├── routers.ts           # All tRPC routers
│   ├── db.ts                # Database query helpers
│   ├── hms.test.ts          # Test suite
│   ├── _core/
│   │   ├── index.ts         # Express server setup
│   │   ├── context.ts       # tRPC context
│   │   ├── trpc.ts          # tRPC procedures
│   │   ├── oauth.ts         # OAuth integration
│   │   ├── llm.ts           # LLM API
│   │   ├── notification.ts  # Notifications
│   │   └── env.ts           # Environment config
│   └── storage.ts           # S3 helpers
├── drizzle/
│   ├── schema.ts            # Database tables
│   └── migrations/          # SQL migrations
├── package.json             # Dependencies
├── tsconfig.json            # TypeScript config
├── vite.config.ts           # Vite config
└── todo.md                  # Feature tracking
```

---

## Environment Variables

**Automatically Injected:**
- `DATABASE_URL` — MySQL connection string
- `JWT_SECRET` — Session signing key
- `VITE_APP_ID` — OAuth app ID
- `OAUTH_SERVER_URL` — OAuth server URL
- `VITE_OAUTH_PORTAL_URL` — OAuth login portal
- `BUILT_IN_FORGE_API_URL` — LLM/notification API
- `BUILT_IN_FORGE_API_KEY` — API key for LLM/notifications

**Optional (for Stripe):**
- `STRIPE_SECRET_KEY` — Stripe secret key
- `VITE_STRIPE_PUBLISHABLE_KEY` — Stripe publishable key
- `STRIPE_WEBHOOK_SECRET` — Webhook signing secret

---

## Design System

### Colors (Editorial Theme)
- **Background:** Cream (`oklch(0.975 0.008 85)`)
- **Foreground:** Dark navy (`oklch(0.12 0.015 260)`)
- **Sidebar:** Dark navy (`oklch(0.14 0.02 260)`)
- **Accent:** Warm orange (`oklch(0.55 0.12 25)`)
- **Charts:** Multi-color palette (orange, teal, yellow, navy, gray)

### Typography
- **Headlines:** Playfair Display (serif, 700 weight)
- **Body:** Inter (sans-serif, system fallback)
- **Letter spacing:** -0.02em for headlines, 0.12em for labels

### Status Badges
- `.badge-active` — Green
- `.badge-scheduled` — Blue
- `.badge-confirmed` — Indigo
- `.badge-completed` — Green
- `.badge-cancelled` — Red
- `.badge-paid` — Green
- `.badge-unpaid` — Amber
- `.badge-partial` — Blue
- `.badge-refunded` — Purple

---

## Getting Started

### Local Development
```bash
# Install dependencies
pnpm install

# Start dev server
pnpm dev

# Run tests
pnpm test

# Type check
pnpm check

# Format code
pnpm format
```

### Build for Production
```bash
pnpm build
pnpm start
```

---

## Next Steps

1. **Add Stripe Integration** — Provide your Stripe API keys via Settings → Payment to enable online invoice payments
2. **Seed Sample Data** — Register doctors and patients to populate the dashboard
3. **Add Patient Vitals Module** — Create a form for doctors to log blood pressure, temperature, and visit notes
4. **Enable SMS Reminders** — Integrate Twilio for appointment reminder texts
5. **Add Prescription Management** — Create a prescription module linked to appointments

---

## Support & Documentation

- **tRPC Docs:** https://trpc.io
- **React Docs:** https://react.dev
- **Drizzle ORM:** https://orm.drizzle.team
- **shadcn/ui:** https://ui.shadcn.com

---

**Built with Manus | Hospital Management System MVP**
