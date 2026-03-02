import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useLocation, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ArrowLeft, Brain, Save, User, Phone, FileText, Shield } from "lucide-react";
import { Streamdown } from "streamdown";

export default function PatientDetail() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const patientId = parseInt(id ?? "0");
  const [editing, setEditing] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});

  const utils = trpc.useUtils();
  const { data: patient, isLoading } = trpc.patients.get.useQuery(
    { id: patientId },
    { enabled: !!patientId }
  );

  // Sync form when patient data loads
  if (patient && !editing && Object.keys(form).length === 0) {
    setForm({
      firstName: patient.firstName,
      lastName: patient.lastName,
      age: String(patient.age ?? ""),
      gender: patient.gender,
      bloodGroup: patient.bloodGroup ?? "",
      phone: patient.phone ?? "",
      email: patient.email ?? "",
      address: patient.address ?? "",
      medicalHistory: patient.medicalHistory ?? "",
      allergies: patient.allergies ?? "",
      currentMedications: patient.currentMedications ?? "",
      emergencyContact: patient.emergencyContact ?? "",
      emergencyContactName: patient.emergencyContactName ?? "",
      insuranceProvider: patient.insuranceProvider ?? "",
      insuranceNumber: patient.insuranceNumber ?? "",
      status: patient.status,
    });
  }

  const updateMutation = trpc.patients.update.useMutation({
    onSuccess: () => {
      toast.success("Patient record updated");
      utils.patients.get.invalidate({ id: patientId });
      setEditing(false);
    },
    onError: (e) => toast.error(e.message),
  });

  const aiMutation = trpc.ai.summarizePatient.useMutation({
    onSuccess: (data) => setAiSummary(typeof data.summary === 'string' ? data.summary : null),
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="max-w-4xl mx-auto text-center py-16">
        <p className="text-muted-foreground">Patient not found</p>
        <Button variant="outline" className="mt-4" onClick={() => setLocation("/patients")}>
          Back to Patients
        </Button>
      </div>
    );
  }

  const statusColors: Record<string, string> = {
    active: "badge-active", inactive: "badge-inactive", discharged: "badge-discharged",
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <button onClick={() => setLocation("/patients")} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground mb-3 transition-colors">
            <ArrowLeft className="h-3 w-3" /> Back to Patients
          </button>
          <h1 className="font-serif text-4xl font-bold text-foreground">
            {patient.firstName} {patient.lastName}
          </h1>
          <div className="flex items-center gap-3 mt-2">
            <span className="font-mono text-xs text-muted-foreground">{patient.patientId}</span>
            <span className={`text-xs px-2 py-0.5 rounded font-medium ${statusColors[patient.status]}`}>
              {patient.status}
            </span>
          </div>
          <div className="w-16 h-px bg-border mt-3" />
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => aiMutation.mutate({ patientId })}
            disabled={aiMutation.isPending}
          >
            <Brain className="h-4 w-4" />
            {aiMutation.isPending ? "Analyzing..." : "AI Summary"}
          </Button>
          {editing ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
              <Button size="sm" className="gap-2" onClick={() => {
                updateMutation.mutate({
                  id: patientId,
                  ...form,
                  age: form.age ? parseInt(form.age) : undefined,
                  gender: form.gender as "male" | "female" | "other",
                  status: form.status as "active" | "inactive" | "discharged",
                });
              }} disabled={updateMutation.isPending}>
                <Save className="h-4 w-4" />
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => setEditing(true)}>Edit Record</Button>
          )}
        </div>
      </div>

      {/* AI Summary */}
      {aiSummary && (
        <Card className="border border-foreground/20 bg-foreground text-background shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="font-serif text-lg text-background flex items-center gap-2">
              <Brain className="h-4 w-4" /> AI Medical Summary
            </CardTitle>
            <div className="w-full h-px bg-background/20 mt-1" />
          </CardHeader>
          <CardContent>
            <div className="text-sm text-background/90 leading-relaxed prose prose-invert prose-sm max-w-none">
              <Streamdown>{aiSummary}</Streamdown>
            </div>
            <Button variant="ghost" size="sm" className="mt-3 text-background/60 hover:text-background" onClick={() => setAiSummary(null)}>
              Dismiss
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Personal Info */}
        <Card className="lg:col-span-2 border shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="font-serif text-lg flex items-center gap-2">
              <User className="h-4 w-4" /> Personal Information
            </CardTitle>
            <div className="w-full h-px bg-border mt-2" />
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              {editing ? (
                <>
                  <div className="space-y-1.5">
                    <Label>First Name</Label>
                    <Input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Last Name</Label>
                    <Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Age</Label>
                    <Input type="number" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Gender</Label>
                    <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v })}>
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
                    <Label>Status</Label>
                    <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                        <SelectItem value="discharged">Discharged</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </>
              ) : (
                <>
                  <InfoRow label="First Name" value={patient.firstName} />
                  <InfoRow label="Last Name" value={patient.lastName} />
                  <InfoRow label="Age" value={patient.age ? `${patient.age} years` : "—"} />
                  <InfoRow label="Gender" value={patient.gender} capitalize />
                  <InfoRow label="Blood Group" value={patient.bloodGroup ?? "—"} />
                  <InfoRow label="Status" value={patient.status} capitalize />
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Contact Info */}
        <Card className="border shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="font-serif text-lg flex items-center gap-2">
              <Phone className="h-4 w-4" /> Contact
            </CardTitle>
            <div className="w-full h-px bg-border mt-2" />
          </CardHeader>
          <CardContent className="space-y-3">
            {editing ? (
              <>
                <div className="space-y-1.5">
                  <Label>Phone</Label>
                  <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Email</Label>
                  <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Address</Label>
                  <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Emergency Contact</Label>
                  <Input value={form.emergencyContactName} onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })} placeholder="Name" />
                  <Input value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} placeholder="Phone" className="mt-1.5" />
                </div>
              </>
            ) : (
              <>
                <InfoRow label="Phone" value={patient.phone ?? "—"} />
                <InfoRow label="Email" value={patient.email ?? "—"} />
                <InfoRow label="Address" value={patient.address ?? "—"} />
                <div className="pt-2 border-t border-border">
                  <p className="text-xs text-muted-foreground mb-1">Emergency Contact</p>
                  <p className="text-sm font-medium">{patient.emergencyContactName ?? "—"}</p>
                  <p className="text-sm text-muted-foreground">{patient.emergencyContact ?? "—"}</p>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Medical Info */}
      <Card className="border shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="font-serif text-lg flex items-center gap-2">
            <FileText className="h-4 w-4" /> Medical Information
          </CardTitle>
          <div className="w-full h-px bg-border mt-2" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {editing ? (
              <>
                <div className="space-y-1.5">
                  <Label>Medical History</Label>
                  <textarea className="w-full rounded border border-input bg-background px-3 py-2 text-sm min-h-[100px] resize-y focus:outline-none focus:ring-1 focus:ring-ring" value={form.medicalHistory} onChange={(e) => setForm({ ...form, medicalHistory: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Allergies</Label>
                  <textarea className="w-full rounded border border-input bg-background px-3 py-2 text-sm min-h-[100px] resize-y focus:outline-none focus:ring-1 focus:ring-ring" value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Current Medications</Label>
                  <textarea className="w-full rounded border border-input bg-background px-3 py-2 text-sm min-h-[100px] resize-y focus:outline-none focus:ring-1 focus:ring-ring" value={form.currentMedications} onChange={(e) => setForm({ ...form, currentMedications: e.target.value })} />
                </div>
              </>
            ) : (
              <>
                <MedicalBlock label="Medical History" value={patient.medicalHistory} />
                <MedicalBlock label="Allergies" value={patient.allergies} highlight />
                <MedicalBlock label="Current Medications" value={patient.currentMedications} />
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Insurance */}
      <Card className="border shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="font-serif text-lg flex items-center gap-2">
            <Shield className="h-4 w-4" /> Insurance
          </CardTitle>
          <div className="w-full h-px bg-border mt-2" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            {editing ? (
              <>
                <div className="space-y-1.5">
                  <Label>Insurance Provider</Label>
                  <Input value={form.insuranceProvider} onChange={(e) => setForm({ ...form, insuranceProvider: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Insurance Number</Label>
                  <Input value={form.insuranceNumber} onChange={(e) => setForm({ ...form, insuranceNumber: e.target.value })} />
                </div>
              </>
            ) : (
              <>
                <InfoRow label="Provider" value={patient.insuranceProvider ?? "—"} />
                <InfoRow label="Policy Number" value={patient.insuranceNumber ?? "—"} />
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function InfoRow({ label, value, capitalize }: { label: string; value: string; capitalize?: boolean }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
      <p className={`text-sm font-medium text-foreground ${capitalize ? "capitalize" : ""}`}>{value}</p>
    </div>
  );
}

function MedicalBlock({ label, value, highlight }: { label: string; value?: string | null; highlight?: boolean }) {
  return (
    <div>
      <p className="text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground mb-2">{label}</p>
      <p className={`text-sm leading-relaxed ${highlight && value ? "text-amber-700 font-medium" : "text-foreground"}`}>
        {value || <span className="text-muted-foreground italic">None recorded</span>}
      </p>
    </div>
  );
}
