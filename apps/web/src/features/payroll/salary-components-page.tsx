import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus, Pencil, Trash2, MoreHorizontal, Search,
  Loader2, AlertCircle, Layers, ArrowLeft,
  Hash, Calculator, BarChart3,
} from "lucide-react";
import type { SalaryComponentRow, CreateSalaryComponentDto } from "@airaos/types";
import { apiClient, ApiError } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Dialog, Field } from "@/components/ui/dialog";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Dropdown, DropdownItem } from "@/components/ui/dropdown";
import { RequirePermission } from "@/app/require-permission";
import { useNavigate } from "react-router-dom";

// ── Type badge config ──────────────────────────────────────────────────────

const TYPE_CONFIG: Record<string, { tone: "success" | "danger" | "info"; label: string }> = {
  earning: { tone: "success", label: "Earning" },
  deduction: { tone: "danger", label: "Deduction" },
  statutory: { tone: "info", label: "Statutory" },
};

const CALC_LABELS: Record<string, string> = {
  fixed: "Fixed Amount",
  percentage: "Percentage",
  formula: "Formula",
  slab: "Slab-based",
};

function ruleDescription(comp: SalaryComponentRow): string {
  const rule = comp.rule as Record<string, unknown>;
  switch (comp.calcType) {
    case "fixed":
      return `₹${Number(rule.amount ?? 0).toLocaleString("en-IN")}`;
    case "percentage":
      return `${rule.percent ?? 0}% of ${rule.base ?? "CTC"}`;
    case "formula":
      return String(rule.expr ?? "—");
    case "slab":
      return `${(rule.slabs as unknown[])?.length ?? 0} slabs`;
    default:
      return "—";
  }
}

// ── Component Form Dialog ──────────────────────────────────────────────────

function ComponentFormDialog({
  open,
  onClose,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  editing: SalaryComponentRow | null;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(editing?.name ?? "");
  const [code, setCode] = useState(editing?.code ?? "");
  const [type, setType] = useState<string>(editing?.type ?? "earning");
  const [calcType, setCalcType] = useState<string>(editing?.calcType ?? "fixed");
  const [sequence, setSequence] = useState(editing ? Number(editing.sequence) : 0);
  const [taxable, setTaxable] = useState(editing ? editing.taxable === "true" : true);

  // Rule fields
  const rule = (editing?.rule ?? {}) as Record<string, unknown>;
  const [amount, setAmount] = useState<number>(Number(rule.amount ?? 0));
  const [base, setBase] = useState<string>(String(rule.base ?? "BASIC"));
  const [percent, setPercent] = useState<number>(Number(rule.percent ?? 0));
  const [expr, setExpr] = useState<string>(String(rule.expr ?? ""));
  const [cap, setCap] = useState<number | "">(rule.cap != null ? Number(rule.cap) : "");

  // Reset when editing changes
  useState(() => {
    if (editing) {
      setName(editing.name);
      setCode(editing.code);
      setType(editing.type);
      setCalcType(editing.calcType);
      setSequence(Number(editing.sequence));
      setTaxable(editing.taxable === "true");
      const r = editing.rule as Record<string, unknown>;
      setAmount(Number(r.amount ?? 0));
      setBase(String(r.base ?? "BASIC"));
      setPercent(Number(r.percent ?? 0));
      setExpr(String(r.expr ?? ""));
      setCap(r.cap != null ? Number(r.cap) : "");
    }
  });

  function buildRule(): Record<string, unknown> {
    const r: Record<string, unknown> = {};
    if (calcType === "fixed") r.amount = amount;
    if (calcType === "percentage") { r.base = base; r.percent = percent; }
    if (calcType === "formula") { r.expr = expr; }
    if (cap !== "") r.cap = Number(cap);
    return r;
  }

  const save = useMutation({
    mutationFn: () => {
      const payload: CreateSalaryComponentDto = {
        name, code, type: type as "earning" | "deduction" | "statutory",
        calcType: calcType as "fixed" | "percentage" | "formula" | "slab",
        rule: buildRule(),
        taxable, sequence,
      };
      return editing
        ? apiClient.patch(`/payroll/components/${editing.id}`, payload)
        : apiClient.post("/payroll/components", payload);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["salary-components"] }); onClose(); setError(null); },
    onError: (e) => setError(e instanceof ApiError ? e.message : "Save failed"),
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editing ? "Edit Component" : "New Salary Component"}
      description="Define a salary component that can be assigned to employees."
      className="max-w-lg"
    >
      <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
        {error && (
          <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" /> {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Basic Pay" id="comp-name" />
          </Field>
          <Field label="Code">
            <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="BASIC" id="comp-code" />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              id="comp-type"
            >
              <option value="earning">Earning</option>
              <option value="deduction">Deduction</option>
              <option value="statutory">Statutory</option>
            </select>
          </Field>
          <Field label="Calculation">
            <select
              value={calcType}
              onChange={(e) => setCalcType(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              id="comp-calc-type"
            >
              <option value="fixed">Fixed Amount</option>
              <option value="percentage">Percentage</option>
              <option value="formula">Formula</option>
              <option value="slab">Slab-based</option>
            </select>
          </Field>
        </div>

        {/* Dynamic rule fields */}
        <div className="rounded-xl border border-border/60 bg-slate-50/50 p-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/70">Rule Configuration</p>

          {calcType === "fixed" && (
            <Field label="Amount (₹ / month)">
              <Input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} id="comp-amount" />
            </Field>
          )}

          {calcType === "percentage" && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Base Variable">
                <Input value={base} onChange={(e) => setBase(e.target.value.toUpperCase())} placeholder="BASIC" id="comp-base" />
              </Field>
              <Field label="Percentage (%)">
                <Input type="number" value={percent} onChange={(e) => setPercent(Number(e.target.value))} id="comp-percent" />
              </Field>
            </div>
          )}

          {calcType === "formula" && (
            <Field label="Expression">
              <Input value={expr} onChange={(e) => setExpr(e.target.value)} placeholder="BASIC * 0.5" id="comp-expr" />
              <p className="mt-1 text-xs text-muted-foreground">Use component codes as variables (e.g., BASIC, HRA)</p>
            </Field>
          )}

          {calcType === "slab" && (
            <p className="text-xs text-muted-foreground">Slab configuration is managed via the rule JSON. Contact your admin for slab setup.</p>
          )}

          <Field label="Cap (optional, ₹)">
            <Input type="number" value={cap} onChange={(e) => setCap(e.target.value === "" ? "" : Number(e.target.value))} placeholder="No cap" id="comp-cap" />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Sequence">
            <Input type="number" value={sequence} onChange={(e) => setSequence(Number(e.target.value))} id="comp-sequence" />
          </Field>
          <Field label="Taxable">
            <div className="flex h-9 items-center gap-3 px-1">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={taxable}
                  onChange={(e) => setTaxable(e.target.checked)}
                  className="h-4 w-4 rounded border-input text-primary focus:ring-ring"
                  id="comp-taxable"
                />
                Taxable
              </label>
            </div>
          </Field>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-border/50">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            variant="brand"
            disabled={save.isPending || !name || !code}
            onClick={() => save.mutate()}
            id="save-component-btn"
          >
            {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {editing ? "Update" : "Create"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export function SalaryComponentsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SalaryComponentRow | null>(null);
  const [deleting, setDeleting] = useState<SalaryComponentRow | null>(null);

  const { data: components, isLoading } = useQuery<SalaryComponentRow[]>({
    queryKey: ["salary-components"],
    queryFn: () => apiClient.get<SalaryComponentRow[]>("/payroll/components"),
  });

  const del = useMutation({
    mutationFn: (id: string) => apiClient.del(`/payroll/components/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["salary-components"] }); setDeleting(null); },
  });

  const filtered = (components ?? []).filter((c) =>
    !q || c.name.toLowerCase().includes(q.toLowerCase()) || c.code.toLowerCase().includes(q.toLowerCase()),
  );

  const earnings = filtered.filter((c) => c.type === "earning");
  const deductions = filtered.filter((c) => c.type === "deduction" || c.type === "statutory");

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
          <div>
            <div className="flex items-center gap-3">
              <div className="brand-gradient grid h-10 w-10 place-items-center rounded-xl">
                <Layers className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">Salary Components</h1>
                <p className="text-sm text-muted-foreground">
                  {components?.length ?? 0} components configured
                </p>
              </div>
            </div>
          </div>
        </div>
        <RequirePermission permission="payroll.run">
          <Button variant="brand" onClick={() => { setEditing(null); setFormOpen(true); }} id="add-component-btn">
            <Plus className="h-4 w-4" /> Add Component
          </Button>
        </RequirePermission>
      </div>

      {/* Summary tiles */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-elevated flex items-center gap-4 rounded-2xl p-5">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600">
            <Hash className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-2xl font-bold tracking-tight">{earnings.length}</p>
            <p className="text-sm text-muted-foreground">Earning Components</p>
          </div>
        </div>
        <div className="card-elevated flex items-center gap-4 rounded-2xl p-5">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-rose-500 to-pink-600">
            <Calculator className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-2xl font-bold tracking-tight">{deductions.length}</p>
            <p className="text-sm text-muted-foreground">Deductions</p>
          </div>
        </div>
        <div className="card-elevated flex items-center gap-4 rounded-2xl p-5">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600">
            <BarChart3 className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-2xl font-bold tracking-tight">{filtered.length}</p>
            <p className="text-sm text-muted-foreground">Total Components</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative w-full sm:w-72">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search components…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="pl-9"
          id="search-components"
        />
      </div>

      {/* Table */}
      <Card className="card-elevated overflow-hidden p-0">
        <Table>
          <THead>
            <TR className="hover:bg-transparent">
              <TH>Component</TH>
              <TH>Code</TH>
              <TH>Type</TH>
              <TH>Calculation</TH>
              <TH>Rule</TH>
              <TH>Seq</TH>
              <TH className="w-12" />
            </TR>
          </THead>
          <TBody>
            {isLoading && Array.from({ length: 4 }).map((_, i) => (
              <TR key={i} className="hover:bg-transparent">
                <TD><Skeleton className="h-4 w-32" /></TD>
                <TD><Skeleton className="h-4 w-16" /></TD>
                <TD><Skeleton className="h-5 w-16 rounded-full" /></TD>
                <TD><Skeleton className="h-4 w-20" /></TD>
                <TD><Skeleton className="h-4 w-24" /></TD>
                <TD><Skeleton className="h-4 w-8" /></TD>
                <TD />
              </TR>
            ))}

            {!isLoading && filtered.length === 0 && (
              <TR className="hover:bg-transparent">
                <TD colSpan={7}>
                  <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                    <div className="grid h-12 w-12 place-items-center rounded-full bg-secondary">
                      <Layers className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <p className="font-medium">No salary components</p>
                    <p className="text-sm text-muted-foreground">
                      Add components like Basic, HRA, PF, ESI to build salary structures.
                    </p>
                  </div>
                </TD>
              </TR>
            )}

            {filtered.map((comp) => {
              const tc = TYPE_CONFIG[comp.type] ?? { tone: "default" as const, label: comp.type };
              return (
                <TR key={comp.id}>
                  <TD className="font-medium">{comp.name}</TD>
                  <TD><span className="font-mono text-xs text-muted-foreground">{comp.code}</span></TD>
                  <TD><Badge tone={tc.tone} className="capitalize">{tc.label}</Badge></TD>
                  <TD className="text-muted-foreground text-xs">{CALC_LABELS[comp.calcType] ?? comp.calcType}</TD>
                  <TD>
                    <span className="inline-block max-w-[160px] truncate rounded-md bg-slate-50 px-2 py-0.5 font-mono text-xs text-muted-foreground">
                      {ruleDescription(comp)}
                    </span>
                  </TD>
                  <TD className="text-center text-muted-foreground">{comp.sequence}</TD>
                  <TD>
                    <RequirePermission permission="payroll.run" fallback={<span />}>
                      <Dropdown
                        trigger={
                          <span className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground">
                            <MoreHorizontal className="h-4 w-4" />
                          </span>
                        }
                      >
                        {(close) => (
                          <>
                            <DropdownItem onClick={() => { close(); setEditing(comp); setFormOpen(true); }}>
                              <Pencil className="h-4 w-4" /> Edit
                            </DropdownItem>
                            <DropdownItem destructive onClick={() => { close(); setDeleting(comp); }}>
                              <Trash2 className="h-4 w-4" /> Delete
                            </DropdownItem>
                          </>
                        )}
                      </Dropdown>
                    </RequirePermission>
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      </Card>

      {/* Form Dialog */}
      <ComponentFormDialog
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        editing={editing}
      />

      {/* Delete Confirmation */}
      <Dialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete Component"
        description={`This will permanently remove "${deleting?.name}" (${deleting?.code}). Components in use by salary structures will lose this item.`}
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
          <Button variant="destructive" disabled={del.isPending} onClick={() => deleting && del.mutate(deleting.id)}>
            {del.isPending ? "Deleting…" : "Delete"}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
