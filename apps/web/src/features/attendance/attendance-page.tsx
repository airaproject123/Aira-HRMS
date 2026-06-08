import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, MapPin, Loader2, ArrowRight, Sun, Moon } from "lucide-react";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { RequirePermission } from "@/app/require-permission";

interface AttendanceRow {
  id: string;
  employeeId: string;
  checkIn: string | null;
  checkOut: string | null;
  status: "present" | "late" | "half_day" | "absent" | "on_leave" | "holiday" | "weekly_off";
  lateMinutes: number;
  overtimeMinutes: number;
}

function captureGeo(): Promise<{ lat: number; lng: number; accuracy?: number } | undefined> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(undefined);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }),
      () => resolve(undefined),
      { enableHighAccuracy: true, timeout: 5000 },
    );
  });
}

function formatTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

export function AttendancePage() {
  const qc = useQueryClient();
  const [view, setView] = useState<"today" | "weekly">("today");

  const { data: today, isLoading } = useQuery<AttendanceRow[]>({
    queryKey: ["attendance", "today"],
    queryFn: () => apiClient.get<AttendanceRow[]>("/attendance/today"),
  });

  const checkIn = useMutation({
    mutationFn: async () => apiClient.post("/attendance/check-in", { geo: await captureGeo() }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["attendance", "today"] }),
  });
  
  const checkOut = useMutation({
    mutationFn: async () => apiClient.post("/attendance/check-out", { geo: await captureGeo() }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["attendance", "today"] }),
  });

  // Basic stats
  const presentCount = today?.filter(r => r.status === "present" || r.status === "late").length ?? 0;
  const lateCount = today?.filter(r => r.lateMinutes > 0).length ?? 0;

  return (
    <div className="space-y-6 animate-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="brand-gradient grid h-10 w-10 place-items-center rounded-xl">
            <Clock className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Attendance</h1>
            <p className="text-sm text-muted-foreground">Real-time attendance tracking & shifts</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => checkIn.mutate()} disabled={checkIn.isPending} className="bg-emerald-600 hover:bg-emerald-700">
            {checkIn.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sun className="mr-2 h-4 w-4" />}
            Check In
          </Button>
          <Button variant="outline" onClick={() => checkOut.mutate()} disabled={checkOut.isPending}>
            {checkOut.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Moon className="mr-2 h-4 w-4" />}
            Check Out
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="flex flex-col justify-center p-5 card-elevated">
          <p className="text-sm font-medium text-muted-foreground">Present Today</p>
          <p className="mt-2 text-3xl font-bold tracking-tight">{presentCount}</p>
        </Card>
        <Card className="flex flex-col justify-center p-5 card-elevated">
          <p className="text-sm font-medium text-muted-foreground">Late Arrivals</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-amber-600">{lateCount}</p>
        </Card>
        <Card className="flex flex-col justify-center p-5 card-elevated bg-brand text-white">
          <p className="text-sm font-medium text-brand-100">My Shift</p>
          <div className="mt-2 flex items-center gap-2">
            <p className="text-xl font-bold tracking-tight">09:30 AM</p>
            <ArrowRight className="h-4 w-4 text-brand-200" />
            <p className="text-xl font-bold tracking-tight">06:30 PM</p>
          </div>
        </Card>
      </div>

      <div className="flex gap-4 border-b border-border/50 pb-1">
        <button
          className={`px-1 pb-2 text-sm font-medium transition-colors border-b-2 ${view === "today" ? "border-brand text-brand" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          onClick={() => setView("today")}
        >
          Today's Check-ins
        </button>
        <button
          className={`px-1 pb-2 text-sm font-medium transition-colors border-b-2 ${view === "weekly" ? "border-brand text-brand" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          onClick={() => setView("weekly")}
        >
          Weekly Report
        </button>
      </div>

      {view === "today" && (
        <Card className="card-elevated overflow-hidden p-0">
          <Table>
            <THead>
              <TR className="hover:bg-transparent">
                <TH>Employee</TH>
                <TH>Check In</TH>
                <TH>Check Out</TH>
                <TH>Late By</TH>
                <TH>Overtime</TH>
                <TH>Status</TH>
              </TR>
            </THead>
            <TBody>
              {isLoading ? (
                <TR>
                  <TD colSpan={6} className="h-24 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                  </TD>
                </TR>
              ) : today?.length === 0 ? (
                <TR>
                  <TD colSpan={6} className="h-32 text-center text-muted-foreground">
                    <MapPin className="mx-auto mb-2 h-6 w-6 opacity-40" />
                    No check-ins today
                  </TD>
                </TR>
              ) : (
                today?.map((r) => (
                  <TR key={r.id}>
                    <TD className="font-mono text-xs font-medium">{r.employeeId.slice(0, 8)}</TD>
                    <TD className="tabular-nums font-medium">{formatTime(r.checkIn)}</TD>
                    <TD className="tabular-nums text-muted-foreground">{formatTime(r.checkOut)}</TD>
                    <TD>
                      {r.lateMinutes > 0 ? (
                        <span className="text-rose-600 font-medium text-xs">{r.lateMinutes}m late</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TD>
                    <TD>
                      {r.overtimeMinutes > 0 ? (
                        <span className="text-emerald-600 font-medium text-xs">+{r.overtimeMinutes}m</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TD>
                    <TD>
                      <Badge tone={
                        r.status === "present" ? "success" :
                        r.status === "late" ? "warning" : "default"
                      }>
                        {r.status.replace("_", " ")}
                      </Badge>
                    </TD>
                  </TR>
                ))
              )}
            </TBody>
          </Table>
        </Card>
      )}

      {view === "weekly" && (
        <Card className="flex flex-col items-center justify-center p-12 text-center border-dashed">
          <Clock className="mb-4 h-8 w-8 text-muted-foreground/30" />
          <p className="text-lg font-medium">Weekly view coming soon</p>
          <p className="text-sm text-muted-foreground max-w-sm mt-1">
            We are working on integrating the weekly attendance grid. 
            For now, please use the Today tab for real-time tracking.
          </p>
        </Card>
      )}
    </div>
  );
}
