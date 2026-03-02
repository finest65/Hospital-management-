import { trpc } from "@/lib/trpc";
import { useLocation, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ArrowLeft, Printer, CreditCard } from "lucide-react";
import { format } from "date-fns";

const STATUS_COLORS: Record<string, string> = {
  paid: "badge-paid", unpaid: "badge-unpaid", partial: "badge-partial", refunded: "badge-refunded",
};

export default function InvoiceDetail() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const invoiceId = parseInt(id ?? "0");

  const utils = trpc.useUtils();
  const { data: invoice, isLoading } = trpc.billing.get.useQuery(
    { id: invoiceId },
    { enabled: !!invoiceId }
  );

  const updateStatusMutation = trpc.billing.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Payment status updated");
      utils.billing.get.invalidate({ id: invoiceId });
    },
    onError: (e) => toast.error(e.message),
  });

  // Stripe checkout will be available after Stripe integration
  const handleStripePayment = () => {
    toast.info("Online payment coming soon — Stripe integration in progress");
  };

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="max-w-3xl mx-auto text-center py-16">
        <p className="text-muted-foreground">Invoice not found</p>
        <Button variant="outline" className="mt-4" onClick={() => setLocation("/billing")}>Back to Billing</Button>
      </div>
    );
  }

  const { invoice: inv, patient, doctor, items } = invoice;
  const subtotal = parseFloat(String(inv.subtotal ?? "0"));
  const tax = parseFloat(String(inv.tax ?? "0"));
  const discount = parseFloat(String(inv.discount ?? "0"));
  const total = parseFloat(String(inv.total ?? "0"));

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <button onClick={() => setLocation("/billing")} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground mb-3 transition-colors">
            <ArrowLeft className="h-3 w-3" /> Back to Billing
          </button>
          <h1 className="font-serif text-4xl font-bold text-foreground">Invoice</h1>
          <p className="font-mono text-sm text-muted-foreground mt-1">{inv.invoiceNumber}</p>
          <div className="w-16 h-px bg-border mt-3" />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print
          </Button>
          {inv.paymentStatus === "unpaid" && (
            <>
              <Button
                variant="outline"
                size="sm"
                className="text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                onClick={() => updateStatusMutation.mutate({ id: inv.id, paymentStatus: "paid" })}
                disabled={updateStatusMutation.isPending}
              >
                Mark as Paid
              </Button>
              <Button
                size="sm"
                className="gap-2"
                onClick={handleStripePayment}
              >
                <CreditCard className="h-4 w-4" />
                Pay Online
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Invoice Card */}
      <Card className="border shadow-none print:shadow-none">
        <CardContent className="p-8">
          {/* Invoice Header */}
          <div className="flex items-start justify-between mb-8">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="relative w-8 h-8 flex items-center justify-center">
                  <div className="absolute w-full h-2 bg-foreground rounded-sm" />
                  <div className="absolute w-2 h-full bg-foreground rounded-sm" />
                </div>
                <span className="font-serif text-2xl font-bold">MediCore HMS</span>
              </div>
              <p className="text-sm text-muted-foreground">Hospital Management System</p>
            </div>
            <div className="text-right">
              <span className={`text-sm px-3 py-1 rounded font-medium ${STATUS_COLORS[inv.paymentStatus] ?? "bg-secondary"}`}>
                {inv.paymentStatus.toUpperCase()}
              </span>
              <p className="text-xs text-muted-foreground mt-2">
                Issued: {inv.createdAt ? format(new Date(inv.createdAt), "MMM d, yyyy") : "—"}
              </p>
              {inv.dueDate && (
                <p className="text-xs text-muted-foreground">
                  Due: {format(new Date(inv.dueDate), "MMM d, yyyy")}
                </p>
              )}
            </div>
          </div>

          <div className="w-full h-px bg-border mb-6" />

          {/* Patient & Doctor Info */}
          <div className="grid grid-cols-2 gap-8 mb-8">
            <div>
              <p className="text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground mb-2">Bill To</p>
              {patient ? (
                <>
                  <p className="font-semibold">{patient.firstName} {patient.lastName}</p>
                  <p className="text-sm text-muted-foreground">{patient.patientId}</p>
                  {patient.phone && <p className="text-sm text-muted-foreground">{patient.phone}</p>}
                  {patient.email && <p className="text-sm text-muted-foreground">{patient.email}</p>}
                </>
              ) : <p className="text-sm text-muted-foreground">—</p>}
            </div>
            {doctor && (
              <div>
                <p className="text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground mb-2">Attending Physician</p>
                <p className="font-semibold">Dr. {doctor.name}</p>
                <p className="text-sm text-muted-foreground">{doctor.specialization}</p>
              </div>
            )}
          </div>

          {/* Line Items */}
          <table className="w-full text-sm mb-6">
            <thead>
              <tr className="border-b-2 border-foreground">
                <th className="text-left py-2 font-medium text-xs tracking-[0.1em] uppercase">Description</th>
                <th className="text-center py-2 font-medium text-xs tracking-[0.1em] uppercase w-16">Qty</th>
                <th className="text-right py-2 font-medium text-xs tracking-[0.1em] uppercase w-24">Unit Price</th>
                <th className="text-right py-2 font-medium text-xs tracking-[0.1em] uppercase w-24">Amount</th>
              </tr>
            </thead>
            <tbody>
              {items?.map((item) => (
                <tr key={item.id} className="border-b border-border">
                  <td className="py-3">{item.description}</td>
                  <td className="py-3 text-center text-muted-foreground">{item.quantity}</td>
                  <td className="py-3 text-right text-muted-foreground">${parseFloat(String(item.unitPrice)).toFixed(2)}</td>
                  <td className="py-3 text-right font-medium">${(parseFloat(String(item.quantity)) * parseFloat(String(item.unitPrice))).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-64 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              {tax > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Tax</span>
                  <span>${tax.toFixed(2)}</span>
                </div>
              )}
              {discount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Discount</span>
                  <span className="text-emerald-700">-${discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold border-t-2 border-foreground pt-2">
                <span>Total</span>
                <span className="font-serif text-xl">${total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {inv.notes && (
            <div className="mt-8 pt-6 border-t border-border">
              <p className="text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground mb-1">Notes</p>
              <p className="text-sm text-muted-foreground">{inv.notes}</p>
            </div>
          )}

          {/* Payment Method */}
          <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Payment Method: <span className="capitalize font-medium text-foreground">{inv.paymentMethod}</span>
            </p>
            <p className="text-xs text-muted-foreground font-mono">{inv.invoiceNumber}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
