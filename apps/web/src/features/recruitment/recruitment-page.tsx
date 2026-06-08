import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Briefcase, Plus, Loader2, Users, MapPin, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RequirePermission } from "@/app/require-permission";
import type { JobRow } from "@airaos/types";

export function RecruitmentPage() {
  const qc = useQueryClient();
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");

  const { data: jobs, isLoading } = useQuery<JobRow[]>({
    queryKey: ["ats", "jobs"],
    queryFn: () => apiClient.get<JobRow[]>("/recruitment/jobs"),
  });

  const createJob = useMutation({
    mutationFn: (title: string) => apiClient.post("/recruitment/jobs", { title, openings: 1, status: "open" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ats", "jobs"] });
      setIsCreating(false);
      setNewTitle("");
    },
  });

  const activeJobs = jobs?.filter(j => j.status === "open")?.length ?? 0;

  return (
    <div className="space-y-6 animate-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="brand-gradient grid h-10 w-10 place-items-center rounded-xl shadow-sm">
            <Briefcase className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Recruitment (ATS)</h1>
            <p className="text-sm text-muted-foreground">Manage job openings and candidate pipelines</p>
          </div>
        </div>

        <RequirePermission permission="recruitment.manage">
          <Button onClick={() => setIsCreating(true)} className="shadow-sm">
            <Plus className="mr-2 h-4 w-4" /> Post a Job
          </Button>
        </RequirePermission>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card-elevated p-5 flex flex-col justify-center">
          <p className="text-sm font-medium text-muted-foreground">Active Openings</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-brand">{activeJobs}</p>
        </div>
        <div className="card-elevated p-5 flex flex-col justify-center">
          <p className="text-sm font-medium text-muted-foreground">Total Candidates</p>
          <p className="mt-2 text-3xl font-bold tracking-tight">--</p>
        </div>
        <div className="card-elevated p-5 flex flex-col justify-center border-dashed bg-muted/20">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Search className="h-4 w-4" />
            <span className="text-sm">Search Resumes (Coming soon)</span>
          </div>
        </div>
      </div>

      {isCreating && (
        <div className="card-elevated p-4 flex gap-2 items-center bg-brand-50 border border-brand-100">
          <input
            type="text"
            className="flex-1 rounded-md border border-border px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand"
            placeholder="e.g. Senior Frontend Engineer"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            autoFocus
          />
          <Button 
            onClick={() => createJob.mutate(newTitle)} 
            disabled={!newTitle.trim() || createJob.isPending}
          >
            {createJob.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save
          </Button>
          <Button variant="ghost" onClick={() => setIsCreating(false)}>Cancel</Button>
        </div>
      )}

      {isLoading ? (
        <div className="flex h-32 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : jobs?.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center card-elevated border-dashed">
          <Briefcase className="mb-4 h-8 w-8 text-muted-foreground/30" />
          <p className="text-lg font-medium">No active jobs</p>
          <p className="text-sm text-muted-foreground mt-1 mb-4">Post a new job opening to start accepting applications.</p>
          <RequirePermission permission="recruitment.manage">
            <Button variant="outline" onClick={() => setIsCreating(true)}>Create Job</Button>
          </RequirePermission>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {jobs?.map((job) => (
            <Link key={job.id} to={`/recruitment/jobs/${job.id}`} className="block group">
              <div className="card-elevated p-5 hover:border-brand-300 transition-colors h-full flex flex-col">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="font-semibold text-lg leading-tight group-hover:text-brand transition-colors">{job.title}</h3>
                  <Badge tone={job.status === "open" ? "success" : "default"}>{job.status}</Badge>
                </div>
                
                <div className="flex items-center gap-4 text-sm text-muted-foreground mt-auto">
                  <div className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" /> Hybrid
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="h-4 w-4" /> {job.openings} opening(s)
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
