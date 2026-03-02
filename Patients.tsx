import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Plus, Search, Eye, Edit2, Trash2, UserRound } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";

type PatientForm = {
  firstName: string; lastName: string; age: string; gender: "male" | "female" | "other";
  bloodGroup: string; phone: string; email: string; address: string;
  emergencyContact: string; emergencyContactName: string;
  medicalHistory: string; allergies: string; currentMedications: string;
  insuranceProvider: string; insuranceNumber: string;
};

const emptyForm: PatientForm = {
  firstName: "", lastName: "", age: "", gender: "male", bloodGroup: "", phone: "", email: "",
  address: "", emergencyContact: "", emergencyContactName: "",
  medicalHistory: "", allergies: "", currentMedications: "", insuranceProvider: "", insuranceNumber: "",
};

export default function Patients() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState<PatientForm>(emptyForm);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const utils = trpc.useUtils();
  const { data: patients, isLoading } = trpc.patients.list.useQuery({
    search: search || undefined,
    status: statusFilter === "all" ? undefined : statusFilter,
  });

  const createMutation = trpc.patients.create.useMutation({
    onSuccess: () => {
      toast.success("Patient registered successfully");
      utils.patients.list.invalidate();
      setShowDialog(false);
      setForm(emptyForm);
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = trpc.patients.delete.useMutation({
    onSuccess: () => {
      toast.success("Patient record deleted");
      utils.patients.list.invalidate();
      setDeleteId(null);
    },
    onError: (e) => toast.error(e.message),
  });

  const handleSubmit = () => {
    if (!form.firstName || !form.lastName || !form.gender) {
      toast.error("First name, last name, and gender are required");
      return;
    }
    createMutation.mutate({
      ...form,
      age: form.age ? parseInt(form.age) : undefined,
      email: form.email || undefined,
    });
  };

  const statusColors: Record<string, string> = {
    active: "badge-active", inactive: "badge-inactive", discharged: "badge-discharged",
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium tracking-[0.15em] uppercase text-muted-foreground mb-1">Records</p>
          <h1 className="font-serif text-4xl font-bold text-foreground">Patients</h1>
          <div className="w-16 h-px bg-border mt-3" />
        </div>
        <Button onClick={() => setShowDialog(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Register Patient
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, ID, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="discharged">Discharged</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card className="border shadow-none">
        <CardHeader className="pb-0">
          <div className="flex items-center justify-between">
            <CardTitle className="font-serif text-lg">
              {isLoading ? "Loading..." : `${patients?.length ?? 0} Patient${(patients?.length ?? 0) !== 1 ? "s" : ""}`}
            </CardTitle>
          </div>
          <div className="w-full h-px bg-border mt-3" />
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : !patients || patients.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <UserRound className="h-10 w-10 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">No patients found</p>
              <Button variant="outline" className="mt-4" onClick={() => setShowDialog(true)}>
                Register First Patient
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Patient ID</th>
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Name</th>
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Age / Gender</th>
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Contact</th>
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Status</th>
                    <th className="text-right px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((p) => (
                    <tr key={p.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                      <td className="px-6 py-4 font-mono text-xs text-muted-foreground">{p.patientId}</td>
                      <td className="px-6 py-4">
                        <p className="font-medium text-foreground">{p.firstName} {p.lastName}</p>
                        <p className="text-xs text-muted-foreground">{p.email}</p>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground capitalize">{p.age ?? "—"} / {p.gender}</td>
                      <td className="px-6 py-4 text-muted-foreground">{p.phone ?? "—"}</td>
                      <td className="px-6 py-4">
                        <span className={`text-xs px-2 py-0.5 rounded font-medium ${statusColors[p.status] ?? "bg-secondary"}`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setLocation(`/patients/${p.id}`)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setLocation(`/patients/${p.id}`)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          {isAdmin && (
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteId(p.id)}>
                              <Trash2 className="h-4 w-4" />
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

      {/* Register Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Register New Patient</DialogTitle>
            <div className="w-full h-px bg-border mt-2" />
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="space-y-1.5">
              <Label>First Name *</Label>
              <Input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} placeholder="John" />
            </div>
            <div className="space-y-1.5">
              <Label>Last Name *</Label>
              <Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} placeholder="Doe" />
            </div>
            <div className="space-y-1.5">
              <Label>Age</Label>
              <Input type="number" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} placeholder="35" />
            </div>
            <div className="space-y-1.5">
              <Label>Gender *</Label>
              <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v as "male" | "female" | "other" })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Blood Group</Label>
              <Select value={form.bloodGroup} onValueChange={(v) => setForm({ ...form, bloodGroup: v })}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(g => (
                    <SelectItem key={g} value={g}>{g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 555 0000" />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Email</Label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="patient@email.com" />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Address</Label>
              <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="123 Main St, City, State" />
            </div>
            <div className="space-y-1.5">
              <Label>Emergency Contact Name</Label>
              <Input value={form.emergencyContactName} onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })} placeholder="Jane Doe" />
            </div>
            <div className="space-y-1.5">
              <Label>Emergency Contact Phone</Label>
              <Input value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} placeholder="+1 555 0001" />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Medical History</Label>
              <textarea
                className="w-full rounded border border-input bg-background px-3 py-2 text-sm min-h-[80px] resize-y focus:outline-none focus:ring-1 focus:ring-ring"
                value={form.medicalHistory}
                onChange={(e) => setForm({ ...form, medicalHistory: e.target.value })}
                placeholder="Previous conditions, surgeries, etc."
              />
            </div>
            <div className="space-y-1.5">
              <Label>Allergies</Label>
              <Input value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} placeholder="Penicillin, Peanuts..." />
            </div>
            <div className="space-y-1.5">
              <Label>Current Medications</Label>
              <Input value={form.currentMedications} onChange={(e) => setForm({ ...form, currentMedications: e.target.value })} placeholder="Aspirin 100mg..." />
            </div>
            <div className="space-y-1.5">
              <Label>Insurance Provider</Label>
              <Input value={form.insuranceProvider} onChange={(e) => setForm({ ...form, insuranceProvider: e.target.value })} placeholder="BlueCross" />
            </div>
            <div className="space-y-1.5">
              <Label>Insurance Number</Label>
              <Input value={form.insuranceNumber} onChange={(e) => setForm({ ...form, insuranceNumber: e.target.value })} placeholder="INS-12345" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={createMutation.isPending}>
              {createMutation.isPending ? "Registering..." : "Register Patient"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <Dialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">Delete Patient Record</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">This action cannot be undone. All associated records will be permanently removed.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteId && deleteMutation.mutate({ id: deleteId })} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
