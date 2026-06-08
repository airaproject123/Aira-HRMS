import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, ArrowLeft, MoreHorizontal, UserPlus } from "lucide-react";
import { Link } from "react-router-dom";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RequirePermission } from "@/app/require-permission";
import type { JobRow, ApplicationRow } from "@airaos/types";

const STAGES = ["applied", "screening", "interview", "offer", "hired", "rejected"] as const;

export function JobDetailPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const qc = useQueryClient();

  const { data: job, isLoading: loadingJob } = useQuery<JobRow>({
    queryKey: ["ats", "job", jobId],
    queryFn: () => apiClient.get<JobRow>(`/recruitment/jobs/${jobId}`),
    enabled: !!jobId,
  });

  const { data: apps, isLoading: loadingApps } = useQuery<(ApplicationRow & { candidateName: string })[]>({
    queryKey: ["ats", "job", jobId, "applications"],
    queryFn: () => apiClient.get(`/recruitment/jobs/${jobId}/applications`),
    enabled: !!jobId,
  });

  const updateStage = useMutation({
    mutationFn: ({ id, stage }: { id: string, stage: string }) => 
      apiClient.patch(`/recruitment/applications/${id}/stage`, { stage }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ats", "job", jobId, "applications"] }),
  });

  if (loadingJob || loadingApps) {
    return <div className="p-8 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-brand" /></div>;
  }

  if (!job) return <div>Job not found</div>;

  return (
    <div className="space-y-6 animate-in">
      <div className="flex items-center gap-4">
        <Link to="/recruitment">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{job.title}</h1>
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <span>{job.openings} opening(s)</span>
            <span>&bull;</span>
            <Badge tone="default">{job.status}</Badge>
          </p>
        </div>
        
        <div className="ml-auto">
          <Link to={`/recruitment/jobs/${job.id}/apply`}>
            <Button>
              <UserPlus className="mr-2 h-4 w-4" /> Add Candidate
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4 px-1 min-h-[500px]">
        {STAGES.map((stage) => {
          const stageApps = apps?.filter(a => a.stage === stage) ?? [];
          return (
            <div key={stage} className="flex-shrink-0 w-80 flex flex-col gap-3">
              <div className="flex items-center justify-between font-medium text-sm text-foreground mb-2 px-1">
                <span className="capitalize">{stage}</span>
                <Badge tone="default" className="text-xs">{stageApps.length}</Badge>
              </div>

              {stageApps.length === 0 ? (
                <div className="card-elevated border-dashed p-4 text-center text-sm text-muted-foreground/60">
                  Empty
                </div>
              ) : (
                stageApps.map((app) => (
                  <div key={app.id} className="card-elevated p-4 cursor-grab active:cursor-grabbing hover:border-brand-200 transition-colors">
                    <p className="font-medium text-sm">{app.candidateName}</p>
                    <p className="text-xs text-muted-foreground mt-1">Applied: {new Date(app.createdAt).toLocaleDateString()}</p>
                    
                    <div className="mt-4 flex gap-1 justify-end">
                      {stage !== "rejected" && (
                        <button 
                          className="text-xs text-brand hover:underline"
                          onClick={() => {
                            const nextStageIdx = STAGES.indexOf(stage) + 1;
                            if (nextStageIdx < STAGES.length) {
                              updateStage.mutate({ id: app.id, stage: STAGES[nextStageIdx] as string });
                            }
                          }}
                        >
                          Advance &rarr;
                        </button>
                      )}
                      {stage !== "rejected" && stage !== "hired" && (
                        <button 
                          className="text-xs text-rose-600 hover:underline ml-3"
                          onClick={() => updateStage.mutate({ id: app.id, stage: "rejected" })}
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
