        // Notify on cancellation
        if (data.status === "cancelled") {
          const patient = await getPatientById(existing.patientId);
          const doctor = await getDoctorById(existing.doctorId);
          if (patient && doctor) {
            await notifyOwner({
              title: "Appointment Cancelled",
              content: `Appointment for ${patient.firstName} ${patient.lastName} with Dr. ${doctor.name} on ${existing.appointmentDate} has been cancelled.`,
            }).catch(() => {});
          }
        }
        const { appointmentDate: apptDate, ...restData } = data;
        const finalData = { ...restData, ...(apptDate ? { appointmentDate: apptDate as unknown as Date } : {}) };
        await updateAppointment(id, finalData);
        return { success: true };
      }),
  }),

  // ── Billing ───────────────────────────────────────────────────────────────────
  billing: router({
    list: staffProcedure
      .input(z.object({ patientId: z.number().optional(), paymentStatus: z.string().optional() }).optional())
      .query(async ({ input }) => {
        return getInvoices(input ?? undefined);
      }),
    get: staffProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const invoice = await getInvoiceById(input.id);
        if (!invoice) throw new TRPCError({ code: "NOT_FOUND", message: "Invoice not found" });
        return invoice;
      }),
    create: staffProcedure
      .input(z.object({
        patientId: z.number(),
        appointmentId: z.number().optional(),
        doctorId: z.number().optional(),
        items: z.array(z.object({
          description: z.string(),
          quantity: z.number().min(1),
          unitPrice: z.string(),
        })),
        tax: z.string().optional(),
        discount: z.string().optional(),
        dueDate: z.string().optional(),
        notes: z.string().optional(),
        paymentMethod: z.enum(["cash", "card", "insurance", "online", "other"]).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const invoiceNumber = generateId("INV");