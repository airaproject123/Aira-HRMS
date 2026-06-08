import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  GitBranch, CheckCircle2, XCircle, Clock, Loader2, ArrowLeft, Eye
} from "lucide-react";
import type { WorkflowInstanceRow, WorkflowRow } from "@airaos/types";
import { apiClient } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { RequirePermission } from "@/app/require-permission";
import { useNavigate } from "react-router-dom";

// ── Helpers ────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<string, { tone: "success" | "warning" | "danger" | "info" | "default"; label: string }> = {
  running: { tone: "info", label: "Running" },
  approved: { tone: "success", label: "Approved" },
  rejected: { tone: "danger", label: "Rejected" },
  escalated: { tone: "warning", label: "Escalated" },
};

function formatDate(iso: string | Date | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

// ── Main Page ──────────────────────────────────────────────────────────────

export function WorkflowInstancesPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: instances, isLoading: instancesLoading } = useQuery<WorkflowInstanceRow[]>({
    queryKey: ["workflow-instances"],
    queryFn: () => apiClient.get<WorkflowInstanceRow[]>("/workflow/instances"),
  });

  const { data: workflows } = useQuery<WorkflowRow[]>({
    queryKey: ["workflows"],
    queryFn: () => apiClient.get<WorkflowRow[]>("/workflow/definitions"),
  });

  const getWorkflowName = (id: string) => workflows?.find(w => w.id === id)?.name ?? "Unknown Workflow";
  const getStepName = (wfId: string, stepId: string | null) => {
    if (!stepId) return "—";
    const wf = workflows?.find(w => w.id === wfId);
    const step = wf?.definition?.steps?.find(s => s.id === stepId);
    return step?.name ?? "Unknown Step";
  };

  const actionMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "approve" | "reject" }) => 
      apiClient.post(`/workflow/instances/${id}/action`, { action }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["workflow-instances"] }),
  });

  return (
    <div className="space-y-7 animate-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate("/workflow")}
          className="grid h-10 w-10 place-items-center rounded-xl border border-border/70 bg-card text-muted-foreground transition hover:bg-secondary hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-3">
          <div className="brand-gradient grid h-10 w-10 place-items-center rounded-xl">
            <GitBranch className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Workflow Instances</h1>
            <p className="text-sm text-muted-foreground">Monitor running approvals and history</p>
          </div>
        </div>
      </div>

      {/* Table */}
      <Card className="card-elevated overflow-hidden p-0">
        <Table>
          <THead>
            <TR className="hover:bg-transparent">
              <TH>Entity</TH>
              <TH>Workflow</TH>
              <TH>Current Step</TH>
              <TH>Created</TH>
              <TH>Status</TH>
              <TH className="w-48 text-right">Actions</TH>
            </TR>
          </THead>
          <TBody>
            {instancesLoading && Array.from({ length: 4 }).map((_, i) => (
              <TR key={i} className="hover:bg-transparent">
                <TD><Skeleton className="h-5 w-32" /><Skeleton className="mt-1 h-3 w-16" /></TD>
                <TD><Skeleton className="h-4 w-24" /></TD>
                <TD><Skeleton className="h-5 w-32 rounded-full" /></TD>
                <TD><Skeleton className="h-4 w-20" /></TD>
                <TD><Skeleton className="h-5 w-16 rounded-full" /></TD>
                <TD />
              </TR>
            ))}

            {!instancesLoading && (!instances || instances.length === 0) && (
              <TR className="hover:bg-transparent">
                <TD colSpan={6}>
                  <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                    <div className="grid h-12 w-12 place-items-center rounded-full bg-secondary">
                      <Clock className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <p className="font-medium">No active instances</p>
                    <p className="text-sm text-muted-foreground">Approvals will appear here when triggered.</p>
                  </div>
                </TD>
              </TR>
            )}

            {(instances ?? []).map((instance) => {
              const cfg = STATUS_CONFIG[instance.status] ?? { tone: "default", label: "Unknown" };
              const isRunning = instance.status === "running";
              const isActing = actionMutation.isPending && actionMutation.variables?.id === instance.id;

              return (
                <TR key={instance.id}>
                  <TD>
                    <p className="font-medium">{instance.entityType}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">{instance.entityId.slice(0,8)}...</p>
                  </TD>
                  <TD className="text-sm font-medium">{getWorkflowName(instance.workflowId)}</TD>
                  <TD>
                    <div className="flex items-center gap-2">
                      {isRunning && <span className="flex h-2 w-2 shrink-0 animate-pulse rounded-full bg-indigo-500" />}
                      <span className="text-sm">{getStepName(instance.workflowId, instance.currentStep)}</span>
                    </div>
                  </TD>
                  <TD className="text-sm text-muted-foreground tabular-nums">{formatDate(instance.createdAt)}</TD>
                  <TD>
                    <Badge tone={cfg.tone}>{cfg.label}</Badge>
                  </TD>
                  <TD>
                    <div className="flex items-center justify-end gap-2">
                      {isRunning ? (
                        <RequirePermission permission="workflow.manage">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() => actionMutation.mutate({ id: instance.id, action: "reject" })}
                            disabled={isActing}
                          >
                            <XCircle className="mr-1 h-3 w-3" /> Reject
                          </Button>
                          <Button
                            variant="brand"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() => actionMutation.mutate({ id: instance.id, action: "approve" })}
                            disabled={isActing}
                          >
                            {isActing ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <CheckCircle2 className="mr-1 h-3 w-3" />}
                            Approve
                          </Button>
                        </RequirePermission>
                      ) : (
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-muted-foreground">
                          <Eye className="mr-1 h-3 w-3" /> View Log
                        </Button>
                      )}
                    </div>
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      </Card>
    </div>
  );
}
