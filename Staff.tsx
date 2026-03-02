import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { UserCog, Shield } from "lucide-react";
import { useLocation } from "wouter";

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrator",
  doctor: "Doctor",
  nurse: "Nurse",
  receptionist: "Receptionist",
  user: "Staff",
};

const ROLE_COLORS: Record<string, string> = {
  admin: "bg-purple-50 text-purple-700 border border-purple-200",
  doctor: "bg-blue-50 text-blue-700 border border-blue-200",
  nurse: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  receptionist: "bg-amber-50 text-amber-700 border border-amber-200",
  user: "bg-gray-50 text-gray-600 border border-gray-200",
};

export default function Staff() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const isAdmin = user?.role === "admin";

  const utils = trpc.useUtils();
  const { data: staff, isLoading } = trpc.staff.list.useQuery();

  const updateRoleMutation = trpc.staff.updateRole.useMutation({
    onSuccess: () => {
      toast.success("Role updated successfully");
      utils.staff.list.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  if (!isAdmin) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <Shield className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
        <h2 className="font-serif text-2xl font-bold mb-2">Access Restricted</h2>
        <p className="text-sm text-muted-foreground mb-4">Only administrators can manage staff roles.</p>
        <Button variant="outline" onClick={() => setLocation("/")}>Return to Dashboard</Button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <p className="text-xs font-medium tracking-[0.15em] uppercase text-muted-foreground mb-1">Administration</p>
        <h1 className="font-serif text-4xl font-bold text-foreground">Staff Management</h1>
        <div className="w-16 h-px bg-border mt-3" />
      </div>

      {/* Info Banner */}
      <div className="flex items-start gap-3 p-4 bg-secondary rounded border border-border">
        <UserCog className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
        <div>
          <p className="text-sm font-medium">Role-Based Access Control</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Assign roles to control what each staff member can access. Doctors can manage their patients, nurses have limited access, and receptionists handle appointments and billing.
          </p>
        </div>
      </div>

      {/* Staff Table */}
      <Card className="border shadow-none">
        <CardHeader className="pb-0">
          <CardTitle className="font-serif text-lg">
            {isLoading ? "Loading..." : `${staff?.length ?? 0} Staff Member${(staff?.length ?? 0) !== 1 ? "s" : ""}`}
          </CardTitle>
          <div className="w-full h-px bg-border mt-3" />
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : !staff || staff.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <UserCog className="h-10 w-10 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">No staff members found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Name</th>
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Email</th>
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Current Role</th>
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Member Since</th>
                    <th className="text-right px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Change Role</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((member) => (
                    <tr key={member.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-sm font-semibold">
                            {member.name?.charAt(0).toUpperCase() ?? "?"}
                          </div>
                          <div>
                            <p className="font-medium">{member.name ?? "Unknown"}</p>
                            {member.id === user?.id && (
                              <p className="text-xs text-muted-foreground">(You)</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">{member.email ?? "—"}</td>
                      <td className="px-6 py-4">
                        <span className={`text-xs px-2 py-0.5 rounded font-medium ${ROLE_COLORS[member.role] ?? "bg-secondary"}`}>
                          {ROLE_LABELS[member.role] ?? member.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground text-xs">
                        {member.createdAt ? new Date(member.createdAt).toLocaleDateString() : "—"}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {member.id !== user?.id ? (
                          <Select
                            value={member.role}
                            onValueChange={(v) => updateRoleMutation.mutate({ userId: member.id, role: v as "admin" | "doctor" | "nurse" | "receptionist" | "user" })}
                            disabled={updateRoleMutation.isPending}
                          >
                            <SelectTrigger className="w-40 h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">Administrator</SelectItem>
                              <SelectItem value="doctor">Doctor</SelectItem>
                              <SelectItem value="nurse">Nurse</SelectItem>
                              <SelectItem value="receptionist">Receptionist</SelectItem>
                              <SelectItem value="user">Staff</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">Cannot change own role</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Role Permissions Reference */}
      <Card className="border shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="font-serif text-lg">Role Permissions Reference</CardTitle>
          <div className="w-full h-px bg-border mt-2" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { role: "admin", label: "Administrator", perms: ["Full system access", "Manage staff roles", "Delete records", "View all data"] },
              { role: "doctor", label: "Doctor", perms: ["View assigned patients", "Update medical records", "View appointments", "Generate notes"] },
              { role: "nurse", label: "Nurse", perms: ["View patient records", "Update vitals", "View appointments", "Limited billing"] },
              { role: "receptionist", label: "Receptionist", perms: ["Register patients", "Book appointments", "Generate invoices", "View schedule"] },
            ].map(({ role, label, perms }) => (
              <div key={role} className="p-4 rounded border border-border bg-muted/20">
                <span className={`text-xs px-2 py-0.5 rounded font-medium ${ROLE_COLORS[role]}`}>{label}</span>
                <ul className="mt-3 space-y-1">
                  {perms.map(p => (
                    <li key={p} className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <span className="w-1 h-1 rounded-full bg-muted-foreground/50 shrink-0" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
