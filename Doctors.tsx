import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Stethoscope, Edit2, Trash2, CalendarDays, DollarSign } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";

const SPECIALIZATIONS = [
  "Cardiology", "Dermatology", "Emergency Medicine", "Endocrinology",
  "Gastroenterology", "General Practice", "Gynecology", "Hematology",
  "Internal Medicine", "Nephrology", "Neurology", "Oncology",
  "Ophthalmology", "Orthopedics", "Pediatrics", "Psychiatry",
  "Pulmonology", "Radiology", "Rheumatology", "Surgery", "Urology",
];

type DoctorForm = {
  name: string; email: string; phone: string; specialization: string;
  qualification: string; experience: string; consultationFee: string; availability: string;
};

const emptyForm: DoctorForm = {
  name: "", email: "", phone: "", specialization: "", qualification: "",
  experience: "", consultationFee: "", availability: "Mon-Fri 9am-5pm",
};

export default function Doctors() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [showDialog, setShowDialog] = useState(false);
  const [editDoctor, setEditDoctor] = useState<{ id: number } & DoctorForm | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [viewAppts, setViewAppts] = useState<number | null>(null);
  const [form, setForm] = useState<DoctorForm>(emptyForm);

  const utils = trpc.useUtils();
  const { data: doctors, isLoading } = trpc.doctors.list.useQuery();
  const { data: doctorAppts } = trpc.appointments.list.useQuery(
    { doctorId: viewAppts ?? 0 },
    { enabled: !!viewAppts }
  );

  const createMutation = trpc.doctors.create.useMutation({
    onSuccess: () => {
      toast.success("Doctor profile created");
      utils.doctors.list.invalidate();
      setShowDialog(false);
      setForm(emptyForm);
    },
    onError: (e) => toast.error(e.message),
  });

  const updateMutation = trpc.doctors.update.useMutation({
    onSuccess: () => {
      toast.success("Doctor profile updated");
      utils.doctors.list.invalidate();
      setEditDoctor(null);
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = trpc.doctors.delete.useMutation({
    onSuccess: () => {
      toast.success("Doctor removed");
      utils.doctors.list.invalidate();
      setDeleteId(null);
    },
    onError: (e) => toast.error(e.message),
  });

  const handleCreate = () => {
    if (!form.name || !form.specialization) {
      toast.error("Name and specialization are required");
      return;
    }
    createMutation.mutate({
      ...form,
      experience: form.experience ? parseInt(form.experience) : undefined,
    });
  };

  const handleUpdate = () => {
    if (!editDoctor) return;
    const { id: _id, ...editFields } = editDoctor;
    updateMutation.mutate({
      id: editDoctor.id,
      ...editFields,
      experience: editDoctor.experience ? parseInt(editDoctor.experience) : undefined,
    });
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium tracking-[0.15em] uppercase text-muted-foreground mb-1">Medical Staff</p>
          <h1 className="font-serif text-4xl font-bold text-foreground">Doctors</h1>
          <div className="w-16 h-px bg-border mt-3" />
        </div>
        {isAdmin && (
          <Button onClick={() => setShowDialog(true)} className="gap-2">
            <Plus className="h-4 w-4" /> Add Doctor
          </Button>
        )}
      </div>

      {/* Doctor Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-48 w-full" />)}
        </div>
      ) : !doctors || doctors.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Stethoscope className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="text-sm text-muted-foreground mb-4">No doctors registered yet</p>
          {isAdmin && <Button onClick={() => setShowDialog(true)}>Add First Doctor</Button>}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {doctors.map((d) => (
            <Card key={d.id} className="border shadow-none hover:shadow-sm transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center text-lg font-serif font-bold text-foreground">
                    {d.name.charAt(0)}
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded font-medium ${d.status === "active" ? "badge-active" : "badge-inactive"}`}>
                    {d.status}
                  </span>
                </div>
                <h3 className="font-serif text-lg font-bold text-foreground">Dr. {d.name}</h3>
                <p className="text-sm text-accent font-medium">{d.specialization}</p>
                {d.qualification && <p className="text-xs text-muted-foreground mt-1">{d.qualification}</p>}
                <div className="mt-4 pt-4 border-t border-border space-y-1.5">
                  {d.experience !== null && d.experience !== undefined && (
                    <p className="text-xs text-muted-foreground">{d.experience} years experience</p>
                  )}
                  {d.consultationFee && parseFloat(String(d.consultationFee)) > 0 && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <DollarSign className="h-3 w-3" /> ${parseFloat(String(d.consultationFee)).toFixed(0)} consultation fee
                    </p>
                  )}
                  {d.availability && (
                    <p className="text-xs text-muted-foreground">{d.availability}</p>
                  )}
                  {d.phone && <p className="text-xs text-muted-foreground">{d.phone}</p>}
                </div>
                <div className="mt-4 flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1 gap-1" onClick={() => setViewAppts(d.id)}>
                    <CalendarDays className="h-3.5 w-3.5" /> Appointments
                  </Button>
                  {isAdmin && (
                    <>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditDoctor({ id: d.id, name: d.name, email: d.email ?? "", phone: d.phone ?? "", specialization: d.specialization, qualification: d.qualification ?? "", experience: String(d.experience ?? ""), consultationFee: String(d.consultationFee ?? ""), availability: d.availability ?? "" })}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteId(d.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Doctor Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Add Doctor Profile</DialogTitle>
            <div className="w-full h-px bg-border mt-2" />
          </DialogHeader>
          <DoctorFormFields form={form} setForm={setForm} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create Profile"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Doctor Dialog */}
      <Dialog open={editDoctor !== null} onOpenChange={() => setEditDoctor(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Edit Doctor Profile</DialogTitle>
            <div className="w-full h-px bg-border mt-2" />
          </DialogHeader>
          {editDoctor && (
            <DoctorFormFields
              form={editDoctor}
              setForm={(f) => setEditDoctor(prev => prev ? { ...prev, ...f } : null)}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDoctor(null)}>Cancel</Button>
            <Button onClick={handleUpdate} disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <Dialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">Remove Doctor</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">This will permanently remove the doctor profile.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteId && deleteMutation.mutate({ id: deleteId })} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? "Removing..." : "Remove"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Appointments Dialog */}
      <Dialog open={viewAppts !== null} onOpenChange={() => setViewAppts(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">Doctor Appointments</DialogTitle>
            <div className="w-full h-px bg-border mt-2" />
          </DialogHeader>
          <div className="max-h-96 overflow-y-auto">
            {!doctorAppts || doctorAppts.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No appointments found</p>
            ) : (
              doctorAppts.map((a) => (
                <div key={a.appointment.id} className="flex items-center gap-4 py-3 border-b border-border last:border-0">
                  <div className="text-sm font-medium w-24 text-muted-foreground">{a.appointment.appointmentDate ? String(a.appointment.appointmentDate).slice(0, 10) : "—"}</div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{a.patient?.firstName} {a.patient?.lastName}</p>
                    <p className="text-xs text-muted-foreground">{a.appointment.appointmentTime?.slice(0, 5)} · {a.appointment.type}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded font-medium ${a.appointment.status === "scheduled" ? "badge-scheduled" : a.appointment.status === "completed" ? "badge-completed" : "badge-cancelled"}`}>
                    {a.appointment.status}
                  </span>
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewAppts(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DoctorFormFields({ form, setForm }: { form: DoctorForm; setForm: (f: DoctorForm) => void }) {
  return (
    <div className="grid grid-cols-2 gap-4 py-2">
      <div className="col-span-2 space-y-1.5">
        <Label>Full Name *</Label>
        <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Dr. Jane Smith" />
      </div>
      <div className="col-span-2 space-y-1.5">
        <Label>Specialization *</Label>
        <Select value={form.specialization} onValueChange={(v) => setForm({ ...form, specialization: v })}>
          <SelectTrigger><SelectValue placeholder="Select specialization" /></SelectTrigger>
          <SelectContent>
            {SPECIALIZATIONS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>Email</Label>
        <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="doctor@hospital.com" />
      </div>
      <div className="space-y-1.5">
        <Label>Phone</Label>
        <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 555 0000" />
      </div>
      <div className="space-y-1.5">
        <Label>Qualification</Label>
        <Input value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} placeholder="MBBS, MD" />
      </div>
      <div className="space-y-1.5">
        <Label>Experience (years)</Label>
        <Input type="number" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} placeholder="10" />
      </div>
      <div className="space-y-1.5">
        <Label>Consultation Fee ($)</Label>
        <Input type="number" value={form.consultationFee} onChange={(e) => setForm({ ...form, consultationFee: e.target.value })} placeholder="150" />
      </div>
      <div className="space-y-1.5">
        <Label>Availability</Label>
        <Input value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} placeholder="Mon-Fri 9am-5pm" />
      </div>
    </div>
  );
}
