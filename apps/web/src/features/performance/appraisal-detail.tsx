import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, ArrowLeft, Star, MessageSquare } from "lucide-react";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { RequirePermission } from "@/app/require-permission";
import type { AppraisalRow, Feedback360Row } from "@airaos/types";

export function AppraisalDetailPage() {
  const { cycleId } = useParams<{ cycleId: string }>();
  const qc = useQueryClient();

  // For simplicity we load all appraisals for this cycle, but realistically this would be scoped to user or HR
  const { data: appraisals, isLoading } = useQuery<(AppraisalRow & { employeeName: string })[]>({
    queryKey: ["performance", "cycle", cycleId, "appraisals"],
    queryFn: () => apiClient.get(`/performance/appraisal-cycles/${cycleId}/appraisals`),
    enabled: !!cycleId,
  });

  const [activeAppraisalId, setActiveAppraisalId] = useState<string | null>(null);
  
  // Feedback view
  const { data: feedbacks, isLoading: loadingFeedback } = useQuery<(Feedback360Row & { reviewerName: string | null })[]>({
    queryKey: ["performance", "appraisals", activeAppraisalId, "feedback"],
    queryFn: () => apiClient.get(`/performance/appraisals/${activeAppraisalId}/feedback`),
    enabled: !!activeAppraisalId,
  });

  if (isLoading) return <div className="p-8 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-brand" /></div>;

  return (
    <div className="space-y-6 animate-in">
      <div className="flex items-center gap-4">
        <Link to="/performance">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Appraisals</h1>
          <p className="text-sm text-muted-foreground">Manage 360-degree feedback and ratings</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-3">
          {appraisals?.length === 0 ? (
            <div className="card-elevated p-4 text-center text-sm text-muted-foreground border-dashed">
              No appraisals in this cycle.
            </div>
          ) : (
            appraisals?.map((app) => (
              <button
                key={app.id}
                onClick={() => setActiveAppraisalId(app.id)}
                className={`w-full text-left card-elevated p-4 transition-colors ${activeAppraisalId === app.id ? "border-brand bg-brand-50/50 ring-1 ring-brand" : "hover:border-brand-200"}`}
              >
                <div className="flex justify-between items-center">
                  <span className="font-medium text-sm">{app.employeeName}</span>
                  {app.rating ? (
                    <span className="flex items-center text-xs font-bold text-amber-500">
                      <Star className="h-3 w-3 mr-1 fill-amber-500" /> {app.rating}/5
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">Pending</span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>

        <div className="md:col-span-2">
          {activeAppraisalId ? (
            <div className="card-elevated p-6 space-y-6">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-brand" /> 360-Degree Feedback
              </h2>
              
              {loadingFeedback ? (
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              ) : feedbacks?.length === 0 ? (
                <p className="text-sm text-muted-foreground italic">No feedback submitted yet.</p>
              ) : (
                <div className="space-y-4">
                  {feedbacks?.map((fb) => (
                    <div key={fb.id} className="bg-secondary/50 rounded-lg p-4 text-sm">
                      <p className="font-medium mb-2">{fb.reviewerName ?? "Anonymous"}</p>
                      <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-sans">
                        {JSON.stringify(fb.responses, null, 2)}
                      </pre>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="card-elevated p-12 text-center text-muted-foreground border-dashed h-full flex flex-col items-center justify-center">
              <Star className="h-8 w-8 text-muted-foreground/30 mb-4" />
              Select an employee appraisal from the list to view their 360-degree feedback and performance summary.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
