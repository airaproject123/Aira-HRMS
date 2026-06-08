import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { Loader2, ArrowLeft, UploadCloud } from "lucide-react";
import { Link } from "react-router-dom";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";

export function CandidateForm() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [resume, setResume] = useState<File | null>(null);

  const apply = useMutation({
    mutationFn: async () => {
      // Stub: in a real implementation we'd upload the resume to Storage here
      // and get the `resumeStorageKey`, then send that in the body.
      return apiClient.post("/recruitment/candidates", {
        fullName,
        email,
        phone,
        jobId, // Links candidate to application
      });
    },
    onSuccess: () => {
      navigate(`/recruitment/jobs/${jobId}`);
    },
  });

  return (
    <div className="max-w-xl mx-auto space-y-6 animate-in py-8">
      <div className="flex items-center gap-4">
        <Link to={`/recruitment/jobs/${jobId}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Add Candidate</h1>
          <p className="text-sm text-muted-foreground">Add a new applicant to this role</p>
        </div>
      </div>

      <div className="card-elevated p-6 space-y-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <input
              type="text"
              required
              className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand bg-transparent"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email Address</label>
            <input
              type="email"
              required
              className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand bg-transparent"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Phone Number</label>
            <input
              type="tel"
              className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand bg-transparent"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Resume (PDF, optional)</label>
            <div className="mt-1 flex justify-center rounded-lg border border-dashed border-border px-6 py-8">
              <div className="text-center">
                <UploadCloud className="mx-auto h-12 w-12 text-muted-foreground/30" aria-hidden="true" />
                <div className="mt-4 flex text-sm leading-6 text-muted-foreground justify-center">
                  <label
                    htmlFor="file-upload"
                    className="relative cursor-pointer rounded-md font-semibold text-brand focus-within:outline-none hover:text-brand-600"
                  >
                    <span>Upload a file</span>
                    <input id="file-upload" name="file-upload" type="file" className="sr-only" onChange={(e) => setResume(e.target.files?.[0] ?? null)} accept=".pdf,.doc,.docx" />
                  </label>
                  <p className="pl-1">or drag and drop</p>
                </div>
                <p className="text-xs leading-5 text-muted-foreground mt-1">
                  {resume ? <span className="text-foreground font-medium">{resume.name}</span> : "PDF, DOC up to 5MB"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-border">
          <Button 
            onClick={() => apply.mutate()} 
            disabled={!fullName || !email || apply.isPending}
            className="min-w-[120px]"
          >
            {apply.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Submit
          </Button>
        </div>
      </div>
    </div>
  );
}
