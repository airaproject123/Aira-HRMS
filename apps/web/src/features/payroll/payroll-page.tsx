import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Wallet, Plus, Play, Lock, ChevronRight, TrendingUp, TrendingDown,
  Calendar, Clock, AlertCircle, CheckCircle2, Loader2, BarChart3,
} from "lucide-react";
import type { PayrollRunRow } from "@airaos/types";
import { apiClient, ApiError } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, Field } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { RequirePermission } from "@/app/require-permission";
import { useNavigate } from "react-router-dom";

// ── Status mapping ─────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  draft: { tone: "default", icon: Clock, label: "Draft", glow: "shadow-slate-200/50" },
  processing: { tone: "info", icon: Loader2, label: "Processing", glow: "shadow-indigo-200/50" },
  completed: { tone: "success", icon: CheckCircle2, label: "Completed", glow: "shadow-emerald-200/50" },
  locked: { tone: "warning", icon: Lock, label: "Locked", glow: "shadow-amber-200/50" },
  failed: { tone: "danger", icon: AlertCircle, label: "Failed", glow: "shadow-red-200/50" },
};

function formatCurrency(n: number | null | undefined): string {
  if (n == null) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

function formatMonth(period: string): string {
  const [y, m] = period.split("-");
  const date = new Date(Number(y), Number(m) - 1);
  return date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

function getDefaultPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

// ── Payroll Run Card ───────────────────────────────────────────────────────

function RunCard({ run, onProcess, onLock, isProcessing, isLocking }: {
  run: PayrollRunRow;
  onProcess: () => void;
  onLock: () => void;
  isProcessing: boolean;
  isLocking: boolean;
}) {
  const navigate = useNavigate();
  const cfg = STATUS_CONFIG[run.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.draft;
  const StatusIcon = cfg.icon;

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border border-border/60 bg-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${cfg.glow} cursor-pointer`}
      onClick={() => navigate(`/payroll/runs/${run.id}`)}
      role="button"
      tabIndex={0}
      id={`payroll-run-${run.id}`}
    >
      {/* Top accent bar */}
      <div className="brand-gradient h-1 w-full opacity-60 transition-opacity group-hover:opacity-100" />

      <div className="p-5">
        {/* Header row */}
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">
              {formatMonth(run.periodMonth)}
            </h3>
            <p className="mt-0.5 text-xs font-medium text-muted-foreground">
              Period: {run.periodMonth}
            </p>
          </div>
          <Badge tone={cfg.tone} className="flex items-center gap-1.5">
            <StatusIcon className={`h-3 w-3 ${run.status === "processing" ? "animate-spin" : ""}`} />
            {cfg.label}
          </Badge>
        </div>

        {/* Financial summary */}
        <div className="mt-5 grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
              Total Gross
            </p>
            <p className="text-xl font-bold tracking-tight text-foreground">
              {formatCurrency(run.totals?.gross)}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
              Total Net
            </p>
            <p className="text-xl font-bold tracking-tight text-emerald-600">
              {formatCurrency(run.totals?.net)}
            </p>
          </div>
        </div>

        {/* Deductions highlight */}
        {run.totals && (
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2">
            <TrendingDown className="h-3.5 w-3.5 text-rose-500" />
            <span className="text-xs font-medium text-muted-foreground">Total Deductions</span>
            <span className="ml-auto text-sm font-semibold text-rose-600">
              {formatCurrency(run.totals.gross - run.totals.net)}
            </span>
          </div>
        )}

        {/* Footer actions */}
        <div className="mt-4 flex items-center justify-between border-t border-border/50 pt-4">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" />
            {run.processedAt
              ? `Processed ${new Date(run.processedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`
              : `Created ${new Date(run.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`
            }
          </div>
          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
            {run.status === "draft" && (
              <RequirePermission permission="payroll.run">
                <Button
                  variant="brand"
                  size="sm"
                  onClick={onProcess}
                  disabled={isProcessing}
                  id={`process-run-${run.id}`}
                >
                  {isProcessing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                  Process
                </Button>
              </RequirePermission>
            )}
            {run.status === "completed" && (
              <RequirePermission permission="payroll.lock">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onLock}
                  disabled={isLocking}
                  id={`lock-run-${run.id}`}
                >
                  {isLocking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Lock className="h-3.5 w-3.5" />}
                  Lock
                </Button>
              </RequirePermission>
            )}
            <ChevronRight className="h-4 w-4 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Stat Tile ──────────────────────────────────────────────────────────────

function StatTile({ label, value, sub, icon: Icon, gradient }: {
  label: string;
  value: string | number;
  sub?: string;
  icon: typeof Wallet;
  gradient: string;
}) {
  return (
    <div className="card-elevated overflow-hidden rounded-2xl">
      <div className="flex items-center gap-4 p-5">
        <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${gradient}`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
        <div className="min-w-0">
          <p className="text-2xl font-bold tracking-tight">{value}</p>
          <p className="truncate text-sm text-muted-foreground">{label}</p>
          {sub && <p className="truncate text-xs text-muted-foreground/70">{sub}</p>}
        </div>
      </div>
    </div>
  );
}

// ── Loading Skeleton ───────────────────────────────────────────────────────

function RunSkeleton() {
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5">
      <div className="flex items-start justify-between">
        <div>
          <Skeleton className="h-6 w-32" />
          <Skeleton className="mt-2 h-3 w-20" />
        </div>
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
      <div className="mt-5 grid grid-cols-2 gap-4">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-8 w-28" />
      </div>
      <Skeleton className="mt-5 h-8 w-full rounded-lg" />
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export function PayrollPage() {
  const qc = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [period, setPeriod] = useState(getDefaultPeriod());
  const [createError, setCreateError] = useState<string | null>(null);

  const { data: runs, isLoading } = useQuery<PayrollRunRow[]>({
    queryKey: ["payroll", "runs"],
    queryFn: () => apiClient.get<PayrollRunRow[]>("/payroll/runs"),
  });

  const createRun = useMutation({
    mutationFn: () => apiClient.post("/payroll/runs", { periodMonth: period }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["payroll"] }); setCreateOpen(false); setCreateError(null); },
    onError: (e) => setCreateError(e instanceof ApiError ? e.message : "Failed to create run"),
  });

  const processRun = useMutation({
    mutationFn: (id: string) => apiClient.post(`/payroll/runs/${id}/process`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payroll"] }),
  });

  const lockRun = useMutation({
    mutationFn: (id: string) => apiClient.post(`/payroll/runs/${id}/lock`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payroll"] }),
  });

  // Derive stats from runs
  const completedRuns = runs?.filter((r) => r.status === "completed" || r.status === "locked") ?? [];
  const latestCompleted = completedRuns[0];
  const totalDisbursed = completedRuns.reduce((sum, r) => sum + (r.totals?.net ?? 0), 0);

  return (
    <div className="space-y-8 animate-in">
      {/* Page header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="brand-gradient grid h-10 w-10 place-items-center rounded-xl">
              <Wallet className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Payroll</h1>
              <p className="text-sm text-muted-foreground">
                Manage payroll runs, salary components, and employee compensation
              </p>
            </div>
          </div>
        </div>
        <RequirePermission permission="payroll.run">
          <Button variant="brand" onClick={() => { setCreateOpen(true); setCreateError(null); }} id="create-payroll-run-btn">
            <Plus className="h-4 w-4" /> New Payroll Run
          </Button>
        </RequirePermission>
      </div>

      {/* KPI Tiles */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Total Runs"
          value={runs?.length ?? 0}
          icon={BarChart3}
          gradient="bg-gradient-to-br from-indigo-500 to-violet-600"
        />
        <StatTile
          label="Completed"
          value={completedRuns.length}
          icon={CheckCircle2}
          gradient="bg-gradient-to-br from-emerald-500 to-teal-600"
        />
        <StatTile
          label="Total Net Disbursed"
          value={formatCurrency(totalDisbursed)}
          sub="All locked runs"
          icon={TrendingUp}
          gradient="bg-gradient-to-br from-cyan-500 to-blue-600"
        />
        <StatTile
          label="Latest Net Pay"
          value={formatCurrency(latestCompleted?.totals?.net)}
          sub={latestCompleted ? formatMonth(latestCompleted.periodMonth) : "No runs yet"}
          icon={Wallet}
          gradient="bg-gradient-to-br from-amber-500 to-orange-600"
        />
      </div>

      {/* Runs grid */}
      <div>
        <h2 className="mb-4 text-base font-semibold tracking-tight">Payroll Runs</h2>
        {isLoading && (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => <RunSkeleton key={i} />)}
          </div>
        )}

        {!isLoading && (!runs || runs.length === 0) && (
          <Card className="card-elevated">
            <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-indigo-100 to-violet-100">
                <Wallet className="h-6 w-6 text-indigo-600" />
              </div>
              <div>
                <p className="font-semibold">No payroll runs yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Create your first payroll run to calculate employee salaries.
                </p>
              </div>
              <RequirePermission permission="payroll.run">
                <Button variant="brand" className="mt-2" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4" /> Create First Run
                </Button>
              </RequirePermission>
            </CardContent>
          </Card>
        )}

        {!isLoading && runs && runs.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {runs.map((run) => (
              <RunCard
                key={run.id}
                run={run}
                onProcess={() => processRun.mutate(run.id)}
                onLock={() => lockRun.mutate(run.id)}
                isProcessing={processRun.isPending && processRun.variables === run.id}
                isLocking={lockRun.isPending && lockRun.variables === run.id}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create Run Dialog */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Payroll Run"
        description="Select the month and year to process payroll for."
      >
        <div className="space-y-4">
          {createError && (
            <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {createError}
            </div>
          )}
          <Field label="Period (YYYY-MM)">
            <Input
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              placeholder="2026-06"
              id="payroll-run-period-input"
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button
              variant="brand"
              disabled={createRun.isPending || !/^\d{4}-\d{2}$/.test(period)}
              onClick={() => createRun.mutate()}
              id="confirm-create-run-btn"
            >
              {createRun.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Create Run
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
