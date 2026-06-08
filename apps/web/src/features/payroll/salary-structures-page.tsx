import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus, Pencil, Search, Loader2, AlertCircle,
  ArrowLeft, IndianRupee, Users, Layers, Calendar,
} from "lucide-react";
import type { SalaryComponentRow, EmployeeRow } from "@airaos/types";
import { apiClient, ApiError } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Dialog, Field } from "@/components/ui/dialog";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Avatar } from "@/components/ui/avatar";
import { RequirePermission } from "@/app/require-permission";
import { useNavigate } from "react-router-dom";

// ── Helpers ────────────────────────────────────────────────────────────────

function inr(v: string | number | null | undefined): string {
  if (v == null) return "—";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(v));
}

interface StructureListItem {
  structure: {
    id: string;
    tenantId: string;
    employeeId: string;
    ctcAnnual: string;
    effectiveFrom: string;
    components: { componentId: string; override?: Record<string, unknown> }[];
    createdAt: string;
  };
  employeeName: string | null;
  employeeCode: string | null;
}

// ── Structure Form Dialog ──────────────────────────────────────────────────

function StructureFormDialog({
  open,
  onClose,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  editing: StructureListItem | null;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const [employeeId, setEmployeeId] = useState(editing?.structure.employeeId ?? "");
  const [ctcAnnual, setCtcAnnual] = useState(editing ? Number(editing.structure.ctcAnnual) : 0);
  const [effectiveFrom, setEffectiveFrom] = useState(editing?.structure.effectiveFrom ?? new Date().toISOString().slice(0, 10));
  const [selectedComponents, setSelectedComponents] = useState<string[]>(
    editing?.structure.components.map((c) => c.componentId) ?? [],
  );

  // Fetch employees + components for dropdowns
  const { data: employeesEnv } = useQuery({
    queryKey: ["employees", "dropdown"],
    queryFn: () => apiClient.page<EmployeeRow[]>("/employees?pageSize=100&status=active"),
  });
  const employees = employeesEnv?.data ?? [];

  const { data: components } = useQuery<SalaryComponentRow[]>({
    queryKey: ["salary-components"],
    queryFn: () => apiClient.get<SalaryComponentRow[]>("/payroll/components"),
  });

  const toggleComponent = (id: string) => {
    setSelectedComponents((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  };

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        employeeId,
        ctcAnnual,
        effectiveFrom,
        components: selectedComponents.map((id) => ({ componentId: id })),
      };
      return editing
        ? apiClient.patch(`/payroll/structures/${editing.structure.id}`, payload)
        : apiClient.post("/payroll/structures", payload);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["salary-structures"] }); onClose(); setError(null); },
    onError: (e) => setError(e instanceof ApiError ? e.message : "Save failed"),
  });

  const monthlyCTC = ctcAnnual / 12;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editing ? "Edit Salary Structure" : "Assign Salary Structure"}
      description="Define CTC and select applicable salary components for this employee."
      className="max-w-lg"
    >
      <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
        {error && (
          <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" /> {error}
          </div>
        )}

        {!editing && (
          <Field label="Employee">
            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              id="structure-employee"
            >
              <option value="">Select employee…</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName} ({emp.employeeCode})
                </option>
              ))}
            </select>
          </Field>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Annual CTC (₹)">
            <Input
              type="number"
              value={ctcAnnual || ""}
              onChange={(e) => setCtcAnnual(Number(e.target.value))}
              placeholder="600000"
              id="structure-ctc"
            />
          </Field>
          <Field label="Effective From">
            <Input
              type="date"
              value={effectiveFrom}
              onChange={(e) => setEffectiveFrom(e.target.value)}
              id="structure-effective"
            />
          </Field>
        </div>

        {/* CTC preview */}
        {ctcAnnual > 0 && (
          <div className="flex items-center gap-3 rounded-xl border border-indigo-200/60 bg-indigo-50/30 p-3">
            <IndianRupee className="h-4 w-4 text-indigo-600" />
            <div>
              <p className="text-sm font-medium text-indigo-700">Monthly CTC: {inr(monthlyCTC)}</p>
              <p className="text-xs text-indigo-600/70">Annual: {inr(ctcAnnual)}</p>
            </div>
          </div>
        )}

        {/* Component selection */}
        <div className="space-y-2">
          <p className="text-sm font-medium">Applicable Components</p>
          <div className="rounded-xl border border-border/60 bg-slate-50/50 p-3 space-y-1.5 max-h-48 overflow-y-auto">
            {(!components || components.length === 0) && (
              <p className="py-4 text-center text-xs text-muted-foreground">
                No salary components defined. Create them first.
              </p>
            )}
            {(components ?? []).map((comp) => {
              const checked = selectedComponents.includes(comp.id);
              return (
                <label
                  key={comp.id}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm cursor-pointer transition ${
                    checked ? "bg-indigo-50 border border-indigo-200" : "hover:bg-white border border-transparent"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleComponent(comp.id)}
                    className="h-4 w-4 rounded border-input text-primary focus:ring-ring"
                  />
                  <div className="flex-1 min-w-0">
                    <span className="font-medium">{comp.name}</span>
                    <span className="ml-2 font-mono text-xs text-muted-foreground">{comp.code}</span>
                  </div>
                  <Badge
                    tone={comp.type === "earning" ? "success" : comp.type === "statutory" ? "info" : "danger"}
                    className="text-[10px]"
                  >
                    {comp.type}
                  </Badge>
                </label>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">{selectedComponents.length} components selected</p>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-border/50">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            variant="brand"
            disabled={save.isPending || (!editing && !employeeId) || ctcAnnual <= 0 || selectedComponents.length === 0}
            onClick={() => save.mutate()}
            id="save-structure-btn"
          >
            {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {editing ? "Update" : "Assign"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export function SalaryStructuresPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StructureListItem | null>(null);

  const { data: structures, isLoading } = useQuery<StructureListItem[]>({
    queryKey: ["salary-structures"],
    queryFn: () => apiClient.get<StructureListItem[]>("/payroll/structures"),
  });

  const filtered = (structures ?? []).filter((s) =>
    !q ||
    (s.employeeName ?? "").toLowerCase().includes(q.toLowerCase()) ||
    (s.employeeCode ?? "").toLowerCase().includes(q.toLowerCase()),
  );

  const totalCTC = filtered.reduce((sum, s) => sum + Number(s.structure.ctcAnnual), 0);

  return (
    <div className="space-y-7 animate-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/payroll")}
            className="grid h-10 w-10 place-items-center rounded-xl border border-border/70 bg-card text-muted-foreground transition hover:bg-secondary hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-3">
            <div className="brand-gradient grid h-10 w-10 place-items-center rounded-xl">
              <Users className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Salary Structures</h1>
              <p className="text-sm text-muted-foreground">
                CTC assignments for {structures?.length ?? 0} employees
              </p>
            </div>
          </div>
        </div>
        <RequirePermission permission="payroll.run">
          <Button variant="brand" onClick={() => { setEditing(null); setFormOpen(true); }} id="assign-structure-btn">
            <Plus className="h-4 w-4" /> Assign Structure
          </Button>
        </RequirePermission>
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-elevated flex items-center gap-4 rounded-2xl p-5">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600">
            <Users className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-2xl font-bold tracking-tight">{structures?.length ?? 0}</p>
            <p className="text-sm text-muted-foreground">Employees with CTC</p>
          </div>
        </div>
        <div className="card-elevated flex items-center gap-4 rounded-2xl p-5">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600">
            <IndianRupee className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-2xl font-bold tracking-tight">{inr(totalCTC)}</p>
            <p className="text-sm text-muted-foreground">Total Annual CTC</p>
          </div>
        </div>
        <div className="card-elevated flex items-center gap-4 rounded-2xl p-5">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600">
            <Layers className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-2xl font-bold tracking-tight">
              {structures?.length ? inr(totalCTC / structures.length) : "—"}
            </p>
            <p className="text-sm text-muted-foreground">Average CTC</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative w-full sm:w-72">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search employees…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" id="search-structures" />
      </div>

      {/* Table */}
      <Card className="card-elevated overflow-hidden p-0">
        <Table>
          <THead>
            <TR className="hover:bg-transparent">
              <TH>Employee</TH>
              <TH>Annual CTC</TH>
              <TH>Monthly CTC</TH>
              <TH>Effective From</TH>
              <TH>Components</TH>
              <TH className="w-12" />
            </TR>
          </THead>
          <TBody>
            {isLoading && Array.from({ length: 4 }).map((_, i) => (
              <TR key={i} className="hover:bg-transparent">
                <TD><div className="flex items-center gap-3"><Skeleton className="h-9 w-9 rounded-full" /><Skeleton className="h-4 w-32" /></div></TD>
                <TD><Skeleton className="h-4 w-24" /></TD>
                <TD><Skeleton className="h-4 w-24" /></TD>
                <TD><Skeleton className="h-4 w-20" /></TD>
                <TD><Skeleton className="h-5 w-8 rounded-full" /></TD>
                <TD />
              </TR>
            ))}

            {!isLoading && filtered.length === 0 && (
              <TR className="hover:bg-transparent">
                <TD colSpan={6}>
                  <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                    <div className="grid h-12 w-12 place-items-center rounded-full bg-secondary">
                      <IndianRupee className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <p className="font-medium">No salary structures assigned</p>
                    <p className="text-sm text-muted-foreground">
                      Assign CTC to employees so payroll can calculate their salaries.
                    </p>
                  </div>
                </TD>
              </TR>
            )}

            {filtered.map((item) => (
              <TR key={item.structure.id}>
                <TD>
                  <div className="flex items-center gap-3">
                    <Avatar name={item.employeeName ?? "?"} className="h-9 w-9" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{item.employeeName ?? "Unknown"}</p>
                      <p className="truncate text-xs text-muted-foreground font-mono">{item.employeeCode ?? "—"}</p>
                    </div>
                  </div>
                </TD>
                <TD className="font-semibold tabular-nums">{inr(item.structure.ctcAnnual)}</TD>
                <TD className="text-muted-foreground tabular-nums">{inr(Number(item.structure.ctcAnnual) / 12)}</TD>
                <TD>
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    {item.structure.effectiveFrom}
                  </div>
                </TD>
                <TD>
                  <Badge tone="info">{item.structure.components.length}</Badge>
                </TD>
                <TD>
                  <RequirePermission permission="payroll.run" fallback={<span />}>
                    <button
                      onClick={() => { setEditing(item); setFormOpen(true); }}
                      className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </RequirePermission>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>

      {/* Form */}
      <StructureFormDialog
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        editing={editing}
      />
    </div>
  );
}
