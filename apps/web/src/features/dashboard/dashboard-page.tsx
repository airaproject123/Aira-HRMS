import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Users, CalendarClock, CalendarOff, Wallet, ArrowRight, Plus } from "lucide-react";
import type { EmployeeRow } from "@airaos/types";
import { apiClient } from "@/lib/api";
import { useMe } from "@/hooks/use-me";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

function useCount(key: string, path: string, pick: (env: any) => number) {
  return useQuery({ queryKey: ["count", key], queryFn: async () => pick(await apiClient.page<any>(path)) });
}

function StatCard({
  label, value, icon: Icon, tint, loading, to,
}: {
  label: string; value: number | string; icon: typeof Users; tint: string; loading?: boolean; to: string;
}) {
  return (
    <Link to={to} className="group">
      <Card className="card-elevated transition-all group-hover:-translate-y-0.5 group-hover:shadow-md">
        <CardContent className="flex items-center gap-4 p-5">
          <div className={`grid h-12 w-12 place-items-center rounded-xl ${tint}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            {loading ? <Skeleton className="h-7 w-12" /> : <p className="text-2xl font-semibold tracking-tight">{value}</p>}
            <p className="truncate text-sm text-muted-foreground">{label}</p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

const statusTone: Record<string, "success" | "warning" | "danger" | "info" | "default"> = {
  active: "success", onboarding: "info", on_notice: "warning", exited: "danger",
};

export function DashboardPage() {
  const { data: me } = useMe();
  const first = me?.fullName?.split(" ")[0];

  const employees = useCount("employees", "/employees?pageSize=1", (e) => e.meta?.total ?? 0);
  const present = useCount("present", "/attendance/today", (e) => (e.data ?? []).length);
  const pendingLeave = useCount("pendingLeave", "/leave/requests/pending", (e) => (e.data ?? []).length);

  const recent = useQuery({
    queryKey: ["employees", "recent"],
    queryFn: () => apiClient.page<EmployeeRow[]>("/employees?pageSize=5&sort=-createdAt"),
  });

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Welcome back{first ? `, ${first}` : ""}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Here's what's happening across your organisation today.</p>
        </div>
        <Link
          to="/employees"
          className="brand-gradient inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:opacity-90"
        >
          <Plus className="h-4 w-4" /> Add employee
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Employees" value={employees.data ?? 0} loading={employees.isLoading} icon={Users} tint="bg-cyan-50 text-cyan-600" to="/employees" />
        <StatCard label="Present Today" value={present.data ?? 0} loading={present.isLoading} icon={CalendarClock} tint="bg-blue-50 text-blue-600" to="/attendance" />
        <StatCard label="Pending Leave" value={pendingLeave.data ?? 0} loading={pendingLeave.isLoading} icon={CalendarOff} tint="bg-violet-50 text-violet-600" to="/leave" />
        <StatCard label="Payroll Status" value="—" icon={Wallet} tint="bg-indigo-50 text-indigo-600" to="/payroll" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="card-elevated lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border/70 px-5 py-4">
            <h2 className="font-semibold tracking-tight">Recent hires</h2>
            <Link to="/employees" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="divide-y divide-border/70">
            {recent.isLoading &&
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3">
                  <Skeleton className="h-9 w-9 rounded-full" />
                  <Skeleton className="h-4 w-40" />
                </div>
              ))}
            {recent.data?.data.length === 0 && (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">No employees yet.</p>
            )}
            {recent.data?.data.map((e) => (
              <div key={e.id} className="flex items-center gap-3 px-5 py-3">
                <Avatar name={e.fullName} className="h-9 w-9" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{e.fullName}</p>
                  <p className="truncate text-xs text-muted-foreground">{e.email}</p>
                </div>
                <Badge tone={statusTone[e.status] ?? "default"} className="capitalize">{e.status.replace("_", " ")}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="card-elevated">
          <div className="border-b border-border/70 px-5 py-4">
            <h2 className="font-semibold tracking-tight">Quick actions</h2>
          </div>
          <div className="flex flex-col gap-1 p-3">
            {[
              { to: "/employees", label: "Manage employees", icon: Users },
              { to: "/attendance", label: "Today's attendance", icon: CalendarClock },
              { to: "/leave", label: "Review leave", icon: CalendarOff },
              { to: "/payroll", label: "Run payroll", icon: Wallet },
            ].map((a) => (
              <Link key={a.to} to={a.to} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-secondary hover:text-foreground">
                <a.icon className="h-[18px] w-[18px] text-slate-400" />
                {a.label}
                <ArrowRight className="ml-auto h-4 w-4 text-slate-300" />
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
