import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { LineChart, Plus, Loader2, Target, Award } from "lucide-react";
import { Link } from "react-router-dom";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { RequirePermission } from "@/app/require-permission";
import type { OkrObjectiveRow, AppraisalCycleRow } from "@airaos/types";

export function PerformancePage() {
  const qc = useQueryClient();
  const [isCreatingOkr, setIsCreatingOkr] = useState(false);
  const [newOkrTitle, setNewOkrTitle] = useState("");

  const { data: okrs, isLoading: loadingOkrs } = useQuery<(OkrObjectiveRow & { employeeName: string | null })[]>({
    queryKey: ["performance", "okrs"],
    queryFn: () => apiClient.get("/performance/okrs"),
  });

  const { data: cycles, isLoading: loadingCycles } = useQuery<AppraisalCycleRow[]>({
    queryKey: ["performance", "appraisal-cycles"],
    queryFn: () => apiClient.get("/performance/appraisal-cycles"),
  });

  const createOkr = useMutation({
    mutationFn: (title: string) => apiClient.post("/performance/okrs", { title, period: "2026-H1", keyResults: [] }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["performance", "okrs"] });
      setIsCreatingOkr(false);
      setNewOkrTitle("");
    },
  });

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="brand-gradient grid h-10 w-10 place-items-center rounded-xl shadow-sm">
            <LineChart className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Performance & OKRs</h1>
            <p className="text-sm text-muted-foreground">Manage objectives and continuous feedback</p>
          </div>
        </div>

        <RequirePermission permission="performance.manage">
          <Button onClick={() => setIsCreatingOkr(true)} className="shadow-sm">
            <Plus className="mr-2 h-4 w-4" /> New OKR
          </Button>
        </RequirePermission>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* OKRs Section */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 border-b border-border pb-2">
            <Target className="h-5 w-5 text-brand" />
            <h2 className="text-lg font-semibold tracking-tight">Active OKRs</h2>
          </div>

          {isCreatingOkr && (
            <div className="card-elevated p-4 flex gap-2 items-center bg-brand-50 border border-brand-100">
              <input
                type="text"
                className="flex-1 rounded-md border border-border px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand"
                placeholder="e.g. Launch new enterprise platform"
                value={newOkrTitle}
                onChange={(e) => setNewOkrTitle(e.target.value)}
                autoFocus
              />
              <Button 
                onClick={() => createOkr.mutate(newOkrTitle)} 
                disabled={!newOkrTitle.trim() || createOkr.isPending}
              >
                {createOkr.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save
              </Button>
              <Button variant="ghost" onClick={() => setIsCreatingOkr(false)}>Cancel</Button>
            </div>
          )}

          {loadingOkrs ? (
            <div className="flex h-32 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : okrs?.length === 0 ? (
            <div className="card-elevated p-8 text-center text-muted-foreground border-dashed">
              No active OKRs found for this period.
            </div>
          ) : (
            <div className="space-y-3">
              {okrs?.map(okr => {
                const totalProgress = okr.keyResults.length 
                  ? Math.round(okr.keyResults.reduce((acc, kr) => acc + (kr.target > 0 ? (kr.current / kr.target) * 100 : 0), 0) / okr.keyResults.length)
                  : 0;

                return (
                  <div key={okr.id} className="card-elevated p-4 hover:border-brand-200 transition-colors">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-semibold">{okr.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {okr.employeeName ? `Owner: ${okr.employeeName}` : "Company OKR"} &bull; {okr.period}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-bold tracking-tight text-brand">{totalProgress}%</span>
                      </div>
                    </div>
                    
                    {okr.keyResults.length > 0 && (
                      <div className="mt-4 space-y-2">
                        {okr.keyResults.map((kr, idx) => {
                          const progress = kr.target > 0 ? (kr.current / kr.target) * 100 : 0;
                          return (
                            <div key={idx} className="text-sm">
                              <div className="flex justify-between text-muted-foreground text-xs mb-1">
                                <span>{kr.title}</span>
                                <span>{kr.current} / {kr.target}</span>
                              </div>
                              <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                                <div className="h-full bg-brand transition-all" style={{ width: `${Math.min(progress, 100)}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Appraisals Section */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 border-b border-border pb-2">
            <Award className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-semibold tracking-tight">Appraisal Cycles</h2>
          </div>

          {loadingCycles ? (
            <div className="flex h-32 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : cycles?.length === 0 ? (
            <div className="card-elevated p-8 text-center text-muted-foreground border-dashed">
              No appraisal cycles configured.
            </div>
          ) : (
            <div className="space-y-3">
              {cycles?.map(cycle => (
                <Link key={cycle.id} to={`/performance/cycles/${cycle.id}`} className="block group">
                  <div className="card-elevated p-4 flex items-center justify-between hover:border-emerald-200 transition-colors">
                    <div>
                      <p className="font-semibold group-hover:text-emerald-600 transition-colors">{cycle.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {new Date(cycle.startDate).toLocaleDateString()} - {new Date(cycle.endDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-muted-foreground group-hover:text-emerald-600">
                      &rarr;
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
