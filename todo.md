# Hospital Management System — TODO

## Phase 1: Schema & Design
- [x] Database schema: users, patients, doctors, appointments, invoices, invoice_items tables
- [x] Run migrations via webdev_execute_sql
- [x] Global CSS design system (cream background, Didone serif, editorial aesthetic)
- [x] Google Fonts integration (Playfair Display + Inter)

## Phase 2: Backend (tRPC Routers)
- [x] Extend users table with HMS roles (admin, doctor, nurse, receptionist)
- [x] Auth router: me, logout, register staff, update role
- [x] Patients router: create, list, get, update, delete
- [x] Doctors router: create, list, get, update, delete, getBySpecialization
- [x] Appointments router: create, list, get, update, cancel, checkDoubleBooking
- [x] Billing router: createInvoice, listInvoices, getInvoice, updatePaymentStatus, generateInvoiceItems
- [x] Dashboard router: metrics (total patients, today's appointments, revenue summary)
- [x] AI router: summarizeMedicalHistory, analyzePatientHistory

## Phase 3: Frontend Pages
- [x] DashboardLayout with sidebar navigation (role-aware)
- [x] Login / landing page with editorial design
- [x] Dashboard page with KPI cards and charts
- [x] Patients list page with search and filters
- [x] Patient detail / edit page
- [x] New patient registration form
- [x] Appointments page with calendar view
- [x] New appointment booking form (with double-booking check)
- [x] Doctors list and profile management page
- [x] New doctor form
- [x] Billing / invoices list page
- [x] Invoice detail and payment status update
- [x] Staff management page (Admin only)

## Phase 4: Integrations
- [ ] Stripe integration for online bill payments (requires user-provided API keys)
- [x] Automated appointment reminders (owner notifications)
- [x] Doctor notifications on new/cancelled appointments
- [x] AI medical record summarization UI in patient detail page
- [x] Vitest tests for all major routers (32 tests passing)

## Phase 5: Polish & Delivery
- [x] Final UI review and responsive fixes
- [x] Badge utility classes for status indicators
- [x] Print styles for invoice printing
- [x] Zero TypeScript errors
- [x] Checkpoint and publish
