import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, Play, Lock, Download, ChevronDown, ChevronUp,
  Loader2, CheckCircle2, Clock, AlertCircle, Users, IndianRupee,
  TrendingUp, TrendingDown, FileText,
} from "lucide-react";
import type { PayrollRunRow, PayslipRow, PayslipBreakdownLine } from "@airaos/types";
import { apiClient } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { RequirePermission } from "@/app/require-permission";

// ── Helpers ────────────────────────────────────────────────────────────────

function inr(v: string | number | null | undefined): string {
  if (v == null) return "—";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(v));
}

function monthLabel(period: string): string {
  const [y, m] = period.split("-");
  return new Date(Number(y), Number(m) - 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

const STATUS_TONE: Record<string, "success" | "warning" | "danger" | "info" | "default"> = {
  draft: "default", processing: "info", completed: "success", locked: "warning", failed: "danger",
};

// ── Breakdown Expandable ───────────────────────────────────────────────────

function BreakdownPanel({ lines }: { lines: PayslipBreakdownLine[] }) {
  const earnings = lines.filter((l) => l.type === "earning");
  const deductions = lines.filter((l) => l.type === "deduction" || l.type === "statutory");

  return (
    <div className="grid gap-4 sm:grid-cols-2 animate-in">
      {/* Earnings */}
      <div className="rounded-xl border border-emerald-200/60 bg-emerald-50/30 p-4">
        <div className="mb-3 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-emerald-600" />
          <h4 className="text-sm font-semibold text-emerald-700">Earnings</h4>
        </div>
        <div className="space-y-2">
          {earnings.map((l) => (
            <div key={l.code} className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{l.name}</span>
              <span className="font-medium tabular-nums text-foreground">{inr(l.amount)}</span>
            </div>
          ))}
          {earnings.length === 0 && (
            <p className="text-xs text-muted-foreground">No earning components</p>
          )}
        </div>
      </div>

      {/* Deductions */}
      <div className="rounded-xl border border-rose-200/60 bg-rose-50/30 p-4">
        <div className="mb-3 flex items-center gap-2">
          <TrendingDown className="h-4 w-4 text-rose-600" />
          <h4 className="text-sm font-semibold text-rose-700">Deductions</h4>
        </div>
        <div className="space-y-2">
          {deductions.map((l) => (
            <div key={l.code} className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{l.name}</span>
              <span className="font-medium tabular-nums text-foreground">{inr(l.amount)}</span>
            </div>
          ))}
          {deductions.length === 0 && (
            <p className="text-xs text-muted-foreground">No deductions</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Payslip Row with expand ────────────────────────────────────────────────

function PayslipTableRow({ slip }: { slip: PayslipRow }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <TR
        className="cursor-pointer"
        onClick={() => setExpanded((v) => !v)}
      >
        <TD>
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-100 to-violet-100">
              <span className="text-xs font-bold text-indigo-700">
                {(slip.employeeName || "?").charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium">{slip.employeeName ?? "Unknown"}</p>
              <p className="truncate text-xs text-muted-foreground font-mono">{slip.employeeCode ?? "—"}</p>
            </div>
          </div>
        </TD>
        <TD className="tabular-nums font-semibold text-foreground">{inr(slip.gross)}</TD>
        <TD className="tabular-nums font-semibold text-rose-600">{inr(slip.deductions)}</TD>
        <TD>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1 text-sm font-bold tabular-nums text-emerald-700">
            <IndianRupee className="h-3.5 w-3.5" />
            {Number(slip.net).toLocaleString("en-IN")}
          </span>
        </TD>
        <TD className="text-muted-foreground tabular-nums">{slip.lopDays !== "0" ? `${slip.lopDays}d` : "—"}</TD>
        <TD>
          <button
            className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground transition hover:bg-secondary hover:text-foreground"
            aria-label="Toggle breakdown"
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </TD>
      </TR>
      {expanded && (
        <tr>
          <td colSpan={6} className="bg-slate-50/50 px-4 py-4 border-b border-border/70">
            <BreakdownPanel lines={slip.breakdown} />
          </td>
        </tr>
      )}
    </>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export function PayrollRunDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: run, isLoading: runLoading } = useQuery<PayrollRunRow>({
    queryKey: ["payroll", "run", id],
    queryFn: () => apiClient.get<PayrollRunRow>(`/payroll/runs/${id}`),
    enabled: !!id,
  });

  const { data: payslipData, isLoading: slipsLoading } = useQuery({
    queryKey: ["payroll", "payslips", id],
    queryFn: () => apiClient.get<Array<{ payslip: PayslipRow; employeeName: string; employeeCode: string }>>(`/payroll/runs/${id}/payslips`),
    enabled: !!id,
  });

  // Normalize payslip data
  const payslips: PayslipRow[] = (payslipData ?? []).map((row) => ({
    ...row.payslip,
    employeeName: row.employeeName,
    employeeCode: row.employeeCode,
  }));

  const processRun = useMutation({
    mutationFn: () => apiClient.post(`/payroll/runs/${id}/process`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payroll"] }),
  });

  const lockRun = useMutation({
    mutationFn: () => apiClient.post(`/payroll/runs/${id}/lock`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payroll"] }),
  });

  if (runLoading) {
    return (
      <div className="space-y-6 animate-in">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!run) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20">
        <AlertCircle className="h-8 w-8 text-muted-foreground" />
        <p className="font-medium">Payroll run not found</p>
        <Button variant="outline" onClick={() => navigate("/payroll")}>
          <ArrowLeft className="h-4 w-4" /> Back to Payroll
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-7 animate-in">
      {/* Back + Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/payroll")}
            className="grid h-10 w-10 place-items-center rounded-xl border border-border/70 bg-card text-muted-foreground transition hover:bg-secondary hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight">{monthLabel(run.periodMonth)}</h1>
              <Badge tone={STATUS_TONE[run.status] ?? "default"} className="capitalize">
                {run.status}
              </Badge>
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {payslips.length} {payslips.length === 1 ? "payslip" : "payslips"} generated
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {run.status === "draft" && (
            <RequirePermission permission="payroll.run">
              <Button variant="brand" onClick={() => processRun.mutate()} disabled={processRun.isPending} id="detail-process-btn">
                {processRun.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                Process Payroll
              </Button>
            </RequirePermission>
          )}
          {run.status === "completed" && (
            <RequirePermission permission="payroll.lock">
              <Button variant="outline" onClick={() => lockRun.mutate()} disabled={lockRun.isPending} id="detail-lock-btn">
                {lockRun.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                Lock Run
              </Button>
            </RequirePermission>
          )}
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-elevated overflow-hidden rounded-2xl">
          <div className="flex items-center gap-4 p-5">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600">
              <TrendingUp className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold tracking-tight">{inr(run.totals?.gross)}</p>
              <p className="text-sm text-muted-foreground">Total Gross</p>
            </div>
          </div>
        </div>
        <div className="card-elevated overflow-hidden rounded-2xl">
          <div className="flex items-center gap-4 p-5">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-rose-500 to-pink-600">
              <TrendingDown className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold tracking-tight">
                {run.totals ? inr(run.totals.gross - run.totals.net) : "—"}
              </p>
              <p className="text-sm text-muted-foreground">Total Deductions</p>
            </div>
          </div>
        </div>
        <div className="card-elevated overflow-hidden rounded-2xl">
          <div className="flex items-center gap-4 p-5">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600">
              <IndianRupee className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold tracking-tight text-emerald-600">{inr(run.totals?.net)}</p>
              <p className="text-sm text-muted-foreground">Total Net Pay</p>
            </div>
          </div>
        </div>
      </div>

      {/* Payslips Table */}
      <Card className="card-elevated overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-border/70 px-5 py-4">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <h2 className="font-semibold tracking-tight">Payslips</h2>
          </div>
          <p className="text-xs text-muted-foreground">Click a row to expand breakdown</p>
        </div>

        <Table>
          <THead>
            <TR className="hover:bg-transparent">
              <TH>Employee</TH>
              <TH>Gross</TH>
              <TH>Deductions</TH>
              <TH>Net Pay</TH>
              <TH>LOP</TH>
              <TH className="w-12" />
            </TR>
          </THead>
          <TBody>
            {slipsLoading && Array.from({ length: 4 }).map((_, i) => (
              <TR key={i} className="hover:bg-transparent">
                <TD><div className="flex items-center gap-3"><Skeleton className="h-9 w-9 rounded-full" /><Skeleton className="h-4 w-32" /></div></TD>
                <TD><Skeleton className="h-4 w-20" /></TD>
                <TD><Skeleton className="h-4 w-20" /></TD>
                <TD><Skeleton className="h-6 w-24 rounded-lg" /></TD>
                <TD><Skeleton className="h-4 w-8" /></TD>
                <TD />
              </TR>
            ))}

            {!slipsLoading && payslips.length === 0 && (
              <TR className="hover:bg-transparent">
                <TD colSpan={6}>
                  <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                    <div className="grid h-12 w-12 place-items-center rounded-full bg-secondary">
                      <Users className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <p className="font-medium">No payslips generated</p>
                    <p className="text-sm text-muted-foreground">
                      {run.status === "draft" ? "Process this run to generate payslips." : "No employees with salary structures found."}
                    </p>
                  </div>
                </TD>
              </TR>
            )}

            {payslips.map((slip) => (
              <PayslipTableRow key={slip.id} slip={slip} />
            ))}
          </TBody>
        </Table>
      </Card>
    </div>
  );
}
