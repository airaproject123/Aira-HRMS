import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  GitBranch, Plus, Trash2, Pencil, CheckCircle2, XCircle,
  Loader2, Search, ArrowRight, Save, Link as LinkIcon
} from "lucide-react";
import type { WorkflowRow, WorkflowUpsertDto, WorkflowStep } from "@airaos/types";
import { apiClient, ApiError } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, Field } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { RequirePermission } from "@/app/require-permission";
import { useNavigate } from "react-router-dom";

// ── Helpers ────────────────────────────────────────────────────────────────

const TRIGGER_LABELS: Record<string, string> = {
  leave_applied: "Leave Applied",
  employee_joined: "Employee Onboarding",
  payroll_signoff: "Payroll Sign-off",
};

// ── Form Dialog ────────────────────────────────────────────────────────────

function WorkflowFormDialog({
  open,
  onClose,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  editing: WorkflowRow | null;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(editing?.name ?? "");
  const [trigger, setTrigger] = useState(editing?.trigger ?? "leave_applied");
  const [isActive, setIsActive] = useState(editing?.isActive ?? true);
  const [steps, setSteps] = useState<WorkflowStep[]>(
    editing?.definition?.steps ?? [{ id: "step-1", name: "Manager Approval", approverRole: "manager", slaHours: 48 }]
  );

  const addStep = () => {
    setSteps([...steps, { id: `step-${Date.now()}`, name: "New Step", approverRole: "admin", slaHours: 24 }]);
  };

  const removeStep = (idx: number) => {
    setSteps(steps.filter((_, i) => i !== idx));
  };

  const updateStep = (idx: number, field: keyof WorkflowStep, value: string | number) => {
    const newSteps = [...steps];
    newSteps[idx] = { ...newSteps[idx], [field]: value } as WorkflowStep;
    setSteps(newSteps);
  };

  const save = useMutation({
    mutationFn: () => {
      const payload: WorkflowUpsertDto = { name, trigger, isActive, definition: { steps } };
      return editing
        ? apiClient.patch(`/workflow/definitions/${editing.id}`, payload)
        : apiClient.post("/workflow/definitions", payload);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["workflows"] }); onClose(); setError(null); },
    onError: (e) => setError(e instanceof ApiError ? e.message : "Save failed"),
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editing ? "Edit Workflow Definition" : "Create Workflow Definition"}
      description="Define the approval steps for a specific system trigger."
      className="max-w-2xl"
    >
      <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-1">
        {error && (
          <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            <XCircle className="h-4 w-4 shrink-0" /> {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Field label="Workflow Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Standard Leave Approval" />
          </Field>
          <Field label="Trigger Event">
            <select
              value={trigger}
              onChange={(e) => setTrigger(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {Object.entries(TRIGGER_LABELS).map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
              <option value="custom">Custom Event...</option>
            </select>
          </Field>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-input text-brand focus:ring-ring"
          />
          Active Workflow
        </label>

        {/* Step Builder */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold tracking-tight">Approval Steps</h4>
            <Button variant="outline" size="sm" onClick={addStep}>
              <Plus className="h-3.5 w-3.5" /> Add Step
            </Button>
          </div>
          
          <div className="space-y-3">
            {steps.length === 0 && (
              <p className="py-4 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                No steps defined. Workflow will auto-approve.
              </p>
            )}
            {steps.map((step, idx) => (
              <div key={step.id} className="relative flex items-start gap-3 rounded-xl border border-border/70 bg-slate-50/50 p-3 pr-10">
                <div className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                  {idx + 1}
                </div>
                <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
                  <Field label="Step Name">
                    <Input value={step.name} onChange={(e) => updateStep(idx, "name", e.target.value)} placeholder="e.g. Manager Review" />
                  </Field>
                  <Field label="Approver Role">
                    <select
                      value={step.approverRole || "manager"}
                      onChange={(e) => updateStep(idx, "approverRole", e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="manager">Direct Manager</option>
                      <option value="hr">HR Role</option>
                      <option value="admin">Admin Role</option>
                    </select>
                  </Field>
                  <Field label="SLA (Hours)">
                    <Input type="number" value={step.slaHours || 24} onChange={(e) => updateStep(idx, "slaHours", Number(e.target.value))} />
                  </Field>
                </div>
                <button
                  className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-rose-100 hover:text-rose-600 transition"
                  onClick={() => removeStep(idx)}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-border/50">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant="brand" disabled={save.isPending || !name} onClick={() => save.mutate()}>
            {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {editing ? "Save Changes" : "Create Workflow"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export function WorkflowPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<WorkflowRow | null>(null);

  const { data: workflows, isLoading } = useQuery<WorkflowRow[]>({
    queryKey: ["workflows"],
    queryFn: () => apiClient.get<WorkflowRow[]>("/workflow/definitions"),
  });

  const filtered = (workflows ?? []).filter((w) =>
    !q || w.name.toLowerCase().includes(q.toLowerCase()) || w.trigger.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="space-y-7 animate-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="brand-gradient grid h-10 w-10 place-items-center rounded-xl">
            <GitBranch className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Workflows</h1>
            <p className="text-sm text-muted-foreground">Manage approval engines and automation steps</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <RequirePermission permission="workflow.manage">
            <Button variant="outline" onClick={() => navigate("/workflow/instances")}>
              View Instances <ArrowRight className="h-4 w-4" />
            </Button>
            <Button variant="brand" onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4" /> Create Workflow
            </Button>
          </RequirePermission>
        </div>
      </div>

      {/* Search */}
      <div className="relative w-full sm:w-72">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search workflows..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
      </div>

      {/* Table */}
      <Card className="card-elevated overflow-hidden p-0">
        <Table>
          <THead>
            <TR className="hover:bg-transparent">
              <TH>Workflow Name</TH>
              <TH>Trigger Event</TH>
              <TH>Steps</TH>
              <TH>Status</TH>
              <TH className="w-12" />
            </TR>
          </THead>
          <TBody>
            {isLoading && Array.from({ length: 3 }).map((_, i) => (
              <TR key={i} className="hover:bg-transparent">
                <TD><Skeleton className="h-5 w-40" /></TD>
                <TD><Skeleton className="h-5 w-24 rounded-md" /></TD>
                <TD>
                  <div className="flex gap-2">
                    <Skeleton className="h-6 w-16 rounded-full" />
                    <Skeleton className="h-6 w-16 rounded-full" />
                  </div>
                </TD>
                <TD><Skeleton className="h-5 w-12 rounded-full" /></TD>
                <TD />
              </TR>
            ))}

            {!isLoading && filtered.length === 0 && (
              <TR className="hover:bg-transparent">
                <TD colSpan={5}>
                  <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                    <div className="grid h-12 w-12 place-items-center rounded-full bg-secondary">
                      <GitBranch className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <p className="font-medium">No workflows found</p>
                    <p className="text-sm text-muted-foreground">Create a workflow to automate approvals.</p>
                  </div>
                </TD>
              </TR>
            )}

            {filtered.map((wf) => (
              <TR key={wf.id}>
                <TD className="font-medium">{wf.name}</TD>
                <TD>
                  <div className="flex items-center gap-1.5 text-sm">
                    <LinkIcon className="h-3.5 w-3.5 text-muted-foreground" />
                    {TRIGGER_LABELS[wf.trigger] ?? wf.trigger}
                  </div>
                </TD>
                <TD>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {wf.definition.steps.map((s, idx) => (
                      <div key={s.id} className="flex items-center gap-1.5">
                        {idx > 0 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
                        <Badge tone="default" className="text-[10px] uppercase font-mono tracking-wide">
                          {s.approverRole || "System"}
                        </Badge>
                      </div>
                    ))}
                    {wf.definition.steps.length === 0 && (
                      <span className="text-xs text-muted-foreground italic">Auto-approve</span>
                    )}
                  </div>
                </TD>
                <TD>
                  <Badge tone={wf.isActive ? "success" : "default"}>
                    {wf.isActive ? "Active" : "Inactive"}
                  </Badge>
                </TD>
                <TD>
                  <RequirePermission permission="workflow.manage" fallback={<span />}>
                    <button
                      onClick={() => { setEditing(wf); setFormOpen(true); }}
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

      {formOpen && (
        <WorkflowFormDialog
          open={formOpen}
          onClose={() => { setFormOpen(false); setEditing(null); }}
          editing={editing}
        />
      )}
    </div>
  );
}
