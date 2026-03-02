import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Plus, CreditCard, Eye, DollarSign, TrendingUp, AlertCircle } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  paid: "badge-paid", unpaid: "badge-unpaid", partial: "badge-partial", refunded: "badge-refunded",
};

type InvoiceItem = { description: string; quantity: string; unitPrice: string };

export default function Billing() {
  const [, setLocation] = useLocation();
  const [statusFilter, setStatusFilter] = useState("all");
  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState({ patientId: "", doctorId: "", paymentMethod: "cash", notes: "", discount: "0", dueDate: "" });
  const [items, setItems] = useState<InvoiceItem[]>([{ description: "", quantity: "1", unitPrice: "" }]);

  const utils = trpc.useUtils();
  const { data: invoices, isLoading } = trpc.billing.list.useQuery({
    paymentStatus: statusFilter === "all" ? undefined : statusFilter,
  });
  const { data: patients } = trpc.patients.list.useQuery({ status: "active" });
  const { data: doctors } = trpc.doctors.list.useQuery({ status: "active" });

  const createMutation = trpc.billing.create.useMutation({
    onSuccess: () => {
      toast.success("Invoice generated successfully");
      utils.billing.list.invalidate();
      utils.dashboard.metrics.invalidate();
      setShowDialog(false);
      resetForm();
    },
    onError: (e) => toast.error(e.message),
  });

  const updateStatusMutation = trpc.billing.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Payment status updated");
      utils.billing.list.invalidate();
      utils.dashboard.metrics.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const resetForm = () => {
    setForm({ patientId: "", doctorId: "", paymentMethod: "cash", notes: "", discount: "0", dueDate: "" });
    setItems([{ description: "", quantity: "1", unitPrice: "" }]);
  };

  const addItem = () => setItems([...items, { description: "", quantity: "1", unitPrice: "" }]);
  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));
  const updateItem = (i: number, field: keyof InvoiceItem, value: string) => {
    setItems(items.map((item, idx) => idx === i ? { ...item, [field]: value } : item));
  };

  const subtotal = items.reduce((sum, item) => sum + (parseFloat(item.quantity || "0") * parseFloat(item.unitPrice || "0")), 0);
  const discount = parseFloat(form.discount || "0");
  const total = Math.max(0, subtotal - discount);

  const handleCreate = () => {
    if (!form.patientId) { toast.error("Please select a patient"); return; }
    const validItems = items.filter(i => i.description && parseFloat(i.unitPrice) > 0);
    if (validItems.length === 0) { toast.error("Add at least one valid item"); return; }
    createMutation.mutate({
      patientId: parseInt(form.patientId),
      doctorId: form.doctorId ? parseInt(form.doctorId) : undefined,
      paymentMethod: form.paymentMethod as "cash" | "card" | "insurance" | "online" | "other",
      notes: form.notes || undefined,
      discount: String(discount),
      dueDate: form.dueDate || undefined,
      items: validItems.map(i => ({
        description: i.description,
        quantity: parseInt(i.quantity),
        unitPrice: String(parseFloat(i.unitPrice)),
      })),
    });
  };

  // Summary stats
  const totalRevenue = invoices?.reduce((s, i) => s + parseFloat(String(i.invoice.total ?? "0")), 0) ?? 0;
  const paidRevenue = invoices?.filter(i => i.invoice.paymentStatus === "paid").reduce((s, i) => s + parseFloat(String(i.invoice.total ?? "0")), 0) ?? 0;
  const unpaidCount = invoices?.filter(i => i.invoice.paymentStatus === "unpaid").length ?? 0;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium tracking-[0.15em] uppercase text-muted-foreground mb-1">Finance</p>
          <h1 className="font-serif text-4xl font-bold text-foreground">Billing</h1>
          <div className="w-16 h-px bg-border mt-3" />
        </div>
        <Button onClick={() => setShowDialog(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Generate Invoice
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border shadow-none">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-1">Total Billed</p>
                <p className="font-serif text-2xl font-bold">${totalRevenue.toLocaleString("en-US", { maximumFractionDigits: 0 })}</p>
              </div>
              <DollarSign className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card className="border shadow-none">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-1">Collected</p>
                <p className="font-serif text-2xl font-bold text-emerald-700">${paidRevenue.toLocaleString("en-US", { maximumFractionDigits: 0 })}</p>
              </div>
              <TrendingUp className="h-5 w-5 text-emerald-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="border shadow-none">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-1">Unpaid Invoices</p>
                <p className="font-serif text-2xl font-bold text-amber-700">{unpaidCount}</p>
              </div>
              <AlertCircle className="h-5 w-5 text-amber-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex gap-3">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Payment Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Invoices</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="unpaid">Unpaid</SelectItem>
            <SelectItem value="partial">Partial</SelectItem>
            <SelectItem value="refunded">Refunded</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Invoices Table */}
      <Card className="border shadow-none">
        <CardHeader className="pb-0">
          <CardTitle className="font-serif text-lg">
            {isLoading ? "Loading..." : `${invoices?.length ?? 0} Invoice${(invoices?.length ?? 0) !== 1 ? "s" : ""}`}
          </CardTitle>
          <div className="w-full h-px bg-border mt-3" />
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : !invoices || invoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <CreditCard className="h-10 w-10 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">No invoices found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Invoice #</th>
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Patient</th>
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Doctor</th>
                    <th className="text-right px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Amount</th>
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Status</th>
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Method</th>
                    <th className="text-right px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.invoice.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                      <td className="px-6 py-4 font-mono text-xs text-muted-foreground">{inv.invoice.invoiceNumber}</td>
                      <td className="px-6 py-4">
                        <p className="font-medium">{inv.patient ? `${inv.patient.firstName} ${inv.patient.lastName}` : "—"}</p>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">{inv.doctor ? `Dr. ${inv.doctor.name}` : "—"}</td>
                      <td className="px-6 py-4 text-right font-medium">${parseFloat(String(inv.invoice.total ?? "0")).toFixed(2)}</td>
                      <td className="px-6 py-4">
                        <span className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_COLORS[inv.invoice.paymentStatus] ?? "bg-secondary"}`}>
                          {inv.invoice.paymentStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 capitalize text-muted-foreground">{inv.invoice.paymentMethod}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setLocation(`/billing/${inv.invoice.id}`)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          {inv.invoice.paymentStatus === "unpaid" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                              onClick={() => updateStatusMutation.mutate({ id: inv.invoice.id, paymentStatus: "paid" })}
                              disabled={updateStatusMutation.isPending}
                            >
                              Mark Paid
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Invoice Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Generate Invoice</DialogTitle>
            <div className="w-full h-px bg-border mt-2" />
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Patient *</Label>
                <Select value={form.patientId} onValueChange={(v) => setForm({ ...form, patientId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select patient" /></SelectTrigger>
                  <SelectContent>
                    {patients?.map(p => (
                      <SelectItem key={p.id} value={String(p.id)}>{p.firstName} {p.lastName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Doctor</Label>
                <Select value={form.doctorId} onValueChange={(v) => setForm({ ...form, doctorId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select doctor (optional)" /></SelectTrigger>
                  <SelectContent>
                    {doctors?.map(d => (
                      <SelectItem key={d.id} value={String(d.id)}>Dr. {d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Payment Method</Label>
                <Select value={form.paymentMethod} onValueChange={(v) => setForm({ ...form, paymentMethod: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="card">Card</SelectItem>
                    <SelectItem value="insurance">Insurance</SelectItem>
                    <SelectItem value="stripe">Online (Stripe)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Due Date</Label>
                <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
              </div>
            </div>

            {/* Line Items */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Invoice Items</Label>
                <Button type="button" variant="outline" size="sm" onClick={addItem}>+ Add Item</Button>
              </div>
              <div className="space-y-2">
                {items.map((item, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-6">
                      <Input placeholder="Description" value={item.description} onChange={(e) => updateItem(i, "description", e.target.value)} />
                    </div>
                    <div className="col-span-2">
                      <Input type="number" placeholder="Qty" value={item.quantity} onChange={(e) => updateItem(i, "quantity", e.target.value)} min="1" />
                    </div>
                    <div className="col-span-3">
                      <Input type="number" placeholder="Unit Price" value={item.unitPrice} onChange={(e) => updateItem(i, "unitPrice", e.target.value)} min="0" step="0.01" />
                    </div>
                    <div className="col-span-1 flex justify-center">
                      {items.length > 1 && (
                        <button onClick={() => removeItem(i)} className="text-destructive hover:text-destructive/80 text-lg leading-none">×</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="border-t border-border pt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Discount ($)</span>
                <Input
                  type="number"
                  value={form.discount}
                  onChange={(e) => setForm({ ...form, discount: e.target.value })}
                  className="w-24 text-right h-7 text-sm"
                  min="0"
                  step="0.01"
                />
              </div>
              <div className="flex justify-between font-semibold">
                <span>Total</span>
                <span className="font-serif text-lg">${total.toFixed(2)}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Additional notes..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowDialog(false); resetForm(); }}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createMutation.isPending}>
              {createMutation.isPending ? "Generating..." : "Generate Invoice"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
