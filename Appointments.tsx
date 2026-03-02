import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Plus, CalendarDays, Clock, AlertTriangle, CheckCircle } from "lucide-react";
import { format, addDays } from "date-fns";

const STATUS_COLORS: Record<string, string> = {
  scheduled: "badge-scheduled", confirmed: "badge-confirmed",
  completed: "badge-completed", cancelled: "badge-cancelled", "no-show": "badge-no-show",
};

type BookingForm = {
  patientId: string; doctorId: string; appointmentDate: string;
  appointmentTime: string; duration: string; type: string; reason: string;
};

const emptyBooking: BookingForm = {
  patientId: "", doctorId: "", appointmentDate: format(new Date(), "yyyy-MM-dd"),
  appointmentTime: "09:00", duration: "30", type: "consultation", reason: "",
};

export default function Appointments() {
  const [dateFilter, setDateFilter] = useState(format(new Date(), "yyyy-MM-dd"));
  const [statusFilter, setStatusFilter] = useState("all");
  const [showDialog, setShowDialog] = useState(false);
  const [booking, setBooking] = useState<BookingForm>(emptyBooking);
  const [updateDialog, setUpdateDialog] = useState<{ id: number; status: string } | null>(null);

  const utils = trpc.useUtils();

  const { data: appointments, isLoading } = trpc.appointments.list.useQuery({
    date: dateFilter || undefined,
    status: statusFilter === "all" ? undefined : statusFilter,
  });

  const { data: patients } = trpc.patients.list.useQuery({ status: "active" });
  const { data: doctors } = trpc.doctors.list.useQuery({ status: "active" });

  // Check availability when doctor, date, time selected
  const availabilityInput = useMemo(() => ({
    doctorId: parseInt(booking.doctorId || "0"),
    date: booking.appointmentDate,
    time: booking.appointmentTime,
    duration: parseInt(booking.duration || "30"),
  }), [booking.doctorId, booking.appointmentDate, booking.appointmentTime, booking.duration]);

  const { data: availability } = trpc.appointments.checkAvailability.useQuery(
    availabilityInput,
    { enabled: !!booking.doctorId && !!booking.appointmentDate && !!booking.appointmentTime }
  );

  const createMutation = trpc.appointments.create.useMutation({
    onSuccess: () => {
      toast.success("Appointment booked successfully");
      utils.appointments.list.invalidate();
      utils.dashboard.metrics.invalidate();
      setShowDialog(false);
      setBooking(emptyBooking);
    },
    onError: (e) => toast.error(e.message),
  });

  const updateMutation = trpc.appointments.update.useMutation({
    onSuccess: () => {
      toast.success("Appointment updated");
      utils.appointments.list.invalidate();
      setUpdateDialog(null);
    },
    onError: (e) => toast.error(e.message),
  });

  const handleBook = () => {
    if (!booking.patientId || !booking.doctorId || !booking.appointmentDate || !booking.appointmentTime) {
      toast.error("Please fill in all required fields");
      return;
    }
    if (availability && !availability.available) {
      toast.error("This time slot is not available. Please choose another time.");
      return;
    }
    createMutation.mutate({
      patientId: parseInt(booking.patientId),
      doctorId: parseInt(booking.doctorId),
      appointmentDate: booking.appointmentDate,
      appointmentTime: booking.appointmentTime,
      duration: parseInt(booking.duration),
      type: booking.type as "consultation" | "follow-up" | "emergency" | "routine",
      reason: booking.reason || undefined,
    });
  };

  const timeSlots = Array.from({ length: 20 }, (_, i) => {
    const h = Math.floor(i / 2) + 8;
    const m = i % 2 === 0 ? "00" : "30";
    return `${String(h).padStart(2, "0")}:${m}`;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium tracking-[0.15em] uppercase text-muted-foreground mb-1">Schedule</p>
          <h1 className="font-serif text-4xl font-bold text-foreground">Appointments</h1>
          <div className="w-16 h-px bg-border mt-3" />
        </div>
        <Button onClick={() => setShowDialog(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Book Appointment
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-44"
          />
          <Button variant="outline" size="sm" onClick={() => setDateFilter(format(new Date(), "yyyy-MM-dd"))}>
            Today
          </Button>
          <Button variant="outline" size="sm" onClick={() => setDateFilter("")}>
            All Dates
          </Button>
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="scheduled">Scheduled</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Appointments Table */}
      <Card className="border shadow-none">
        <CardHeader className="pb-0">
          <div className="flex items-center justify-between">
            <CardTitle className="font-serif text-lg">
              {isLoading ? "Loading..." : `${appointments?.length ?? 0} Appointment${(appointments?.length ?? 0) !== 1 ? "s" : ""}`}
              {dateFilter && <span className="text-sm font-normal text-muted-foreground ml-2">— {format(new Date(dateFilter + "T00:00:00"), "MMMM d, yyyy")}</span>}
            </CardTitle>
          </div>
          <div className="w-full h-px bg-border mt-3" />
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : !appointments || appointments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <CalendarDays className="h-10 w-10 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">No appointments found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Date & Time</th>
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Patient</th>
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Doctor</th>
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Type</th>
                    <th className="text-left px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Status</th>
                    <th className="text-right px-6 py-3 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((a) => (
                    <tr key={a.appointment.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{a.appointment.appointmentDate ? format(new Date(a.appointment.appointmentDate + "T00:00:00"), "MMM d, yyyy") : "—"}</p>
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {a.appointment.appointmentTime?.slice(0, 5)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium">{a.patient?.firstName} {a.patient?.lastName}</p>
                        <p className="text-xs text-muted-foreground">{a.patient?.patientId}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium">Dr. {a.doctor?.name}</p>
                        <p className="text-xs text-muted-foreground">{a.doctor?.specialization}</p>
                      </td>
                      <td className="px-6 py-4 capitalize text-muted-foreground">{a.appointment.type}</td>
                      <td className="px-6 py-4">
                        <span className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_COLORS[a.appointment.status] ?? "bg-secondary"}`}>
                          {a.appointment.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {["scheduled", "confirmed"].includes(a.appointment.status) && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setUpdateDialog({ id: a.appointment.id, status: a.appointment.status })}
                          >
                            Update
                          </Button>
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

      {/* Book Appointment Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Book Appointment</DialogTitle>
            <div className="w-full h-px bg-border mt-2" />
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Patient *</Label>
              <Select value={booking.patientId} onValueChange={(v) => setBooking({ ...booking, patientId: v })}>
                <SelectTrigger><SelectValue placeholder="Select patient" /></SelectTrigger>
                <SelectContent>
                  {patients?.map(p => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.firstName} {p.lastName} ({p.patientId})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Doctor *</Label>
              <Select value={booking.doctorId} onValueChange={(v) => setBooking({ ...booking, doctorId: v })}>
                <SelectTrigger><SelectValue placeholder="Select doctor" /></SelectTrigger>
                <SelectContent>
                  {doctors?.map(d => (
                    <SelectItem key={d.id} value={String(d.id)}>
                      Dr. {d.name} — {d.specialization}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Date *</Label>
                <Input type="date" value={booking.appointmentDate} min={format(new Date(), "yyyy-MM-dd")} onChange={(e) => setBooking({ ...booking, appointmentDate: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Time *</Label>
                <Select value={booking.appointmentTime} onValueChange={(v) => setBooking({ ...booking, appointmentTime: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {timeSlots.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Availability Indicator */}
            {booking.doctorId && booking.appointmentDate && booking.appointmentTime && (
              <div className={`flex items-center gap-2 text-sm px-3 py-2 rounded border ${availability?.available ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-red-50 border-red-200 text-red-700"}`}>
                {availability?.available
                  ? <><CheckCircle className="h-4 w-4" /> Time slot is available</>
                  : <><AlertTriangle className="h-4 w-4" /> Doctor is not available at this time</>
                }
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Duration (minutes)</Label>
                <Select value={booking.duration} onValueChange={(v) => setBooking({ ...booking, duration: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15 min</SelectItem>
                    <SelectItem value="30">30 min</SelectItem>
                    <SelectItem value="45">45 min</SelectItem>
                    <SelectItem value="60">60 min</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={booking.type} onValueChange={(v) => setBooking({ ...booking, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="consultation">Consultation</SelectItem>
                    <SelectItem value="follow-up">Follow-up</SelectItem>
                    <SelectItem value="emergency">Emergency</SelectItem>
                    <SelectItem value="routine">Routine</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Reason for Visit</Label>
              <Input value={booking.reason} onChange={(e) => setBooking({ ...booking, reason: e.target.value })} placeholder="Brief description..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={handleBook} disabled={createMutation.isPending || (availability !== undefined && !availability.available)}>
              {createMutation.isPending ? "Booking..." : "Book Appointment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Update Status Dialog */}
      <Dialog open={updateDialog !== null} onOpenChange={() => setUpdateDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">Update Appointment Status</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {["confirmed", "completed", "cancelled", "no-show"].map(s => (
              <Button
                key={s}
                variant={updateDialog?.status === s ? "default" : "outline"}
                className="w-full justify-start capitalize"
                onClick={() => {
                  if (updateDialog) {
                    updateMutation.mutate({ id: updateDialog.id, status: s as "confirmed" | "completed" | "cancelled" | "no-show" });
                  }
                }}
                disabled={updateMutation.isPending}
              >
                <span className={`w-2 h-2 rounded-full mr-2 ${STATUS_COLORS[s]?.includes("emerald") ? "bg-emerald-500" : STATUS_COLORS[s]?.includes("blue") ? "bg-blue-500" : STATUS_COLORS[s]?.includes("red") ? "bg-red-500" : "bg-gray-400"}`} />
                {s.replace("-", " ")}
              </Button>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUpdateDialog(null)}>Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
