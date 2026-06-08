import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Settings, MapPin, ShieldAlert, Loader2, Save, Building2, Plus, Globe } from "lucide-react";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { RequirePermission } from "@/app/require-permission";
import type { TenantRow, BranchRow } from "@airaos/types";

export function SettingsPage() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<"general" | "branches" | "security">("general");

  const { data: tenant, isLoading: loadingTenant } = useQuery<TenantRow>({
    queryKey: ["settings", "tenant"],
    queryFn: () => apiClient.get("/settings/tenant"),
  });

  const { data: branches, isLoading: loadingBranches } = useQuery<BranchRow[]>({
    queryKey: ["settings", "branches"],
    queryFn: () => apiClient.get("/settings/branches"),
  });

  const updateTenant = useMutation({
    mutationFn: (values: Partial<TenantRow>) => apiClient.patch("/settings/tenant", values),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", "tenant"] }),
  });

  if (loadingTenant) return <div className="p-8 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-brand" /></div>;

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in">
      <div className="flex items-center gap-3">
        <div className="brand-gradient grid h-10 w-10 place-items-center rounded-xl shadow-sm">
          <Settings className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">System Settings</h1>
          <p className="text-sm text-muted-foreground">Manage organization profile, branches, and security</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-8 items-start">
        {/* Sidebar Tabs */}
        <div className="w-full md:w-64 flex flex-col gap-1">
          <button
            onClick={() => setActiveTab("general")}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "general" ? "bg-brand/10 text-brand" : "text-slate-600 hover:bg-secondary"
            }`}
          >
            <Building2 className="h-4 w-4" /> General
          </button>
          <button
            onClick={() => setActiveTab("branches")}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "branches" ? "bg-brand/10 text-brand" : "text-slate-600 hover:bg-secondary"
            }`}
          >
            <MapPin className="h-4 w-4" /> Branches
          </button>
          <button
            onClick={() => setActiveTab("security")}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "security" ? "bg-rose-500/10 text-rose-600" : "text-slate-600 hover:bg-secondary"
            }`}
          >
            <ShieldAlert className="h-4 w-4" /> Danger Zone
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 w-full">
          {activeTab === "general" && (
            <div className="space-y-6">
              <div className="card-elevated p-6 space-y-4">
                <h2 className="text-lg font-semibold border-b border-border pb-2">Organization Profile</h2>
                <div className="grid gap-4">
                  <div>
                    <label className="text-sm font-medium text-slate-700">Company Name</label>
                    <input
                      type="text"
                      className="mt-1 w-full rounded-md border border-border px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand"
                      defaultValue={tenant?.name}
                      onBlur={(e) => {
                        if (e.target.value !== tenant?.name) updateTenant.mutate({ name: e.target.value });
                      }}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-700">Workspace Slug</label>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-muted-foreground bg-secondary px-3 py-2 rounded-l-md border border-r-0 border-border">hrms.airaos.io/</span>
                      <input
                        type="text"
                        className="flex-1 rounded-r-md border border-border px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand"
                        defaultValue={tenant?.slug}
                        readOnly
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Workspace slug cannot be changed after creation.</p>
                  </div>
                </div>
              </div>
              <div className="card-elevated p-6 space-y-4">
                <h2 className="text-lg font-semibold border-b border-border pb-2 flex items-center gap-2">
                  <Globe className="h-4 w-4 text-muted-foreground" /> Custom Domains
                </h2>
                <div className="bg-secondary/50 rounded-lg p-4 border border-border text-sm text-muted-foreground">
                  Your tenant is currently mapped to the wildcard subdomain <strong>{tenant?.slug}.airaos.io</strong>. To set up a custom domain (e.g., hrms.yourcompany.com), please contact AiraOS support.
                </div>
              </div>
            </div>
          )}

          {activeTab === "branches" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Configured Branches</h2>
                <RequirePermission permission="audit.read">
                  <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Branch</Button>
                </RequirePermission>
              </div>
              
              {loadingBranches ? (
                <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
              ) : branches?.length === 0 ? (
                <div className="card-elevated p-8 text-center text-muted-foreground border-dashed">
                  No branches configured.
                </div>
              ) : (
                <div className="grid gap-4">
                  {branches?.map(b => (
                    <div key={b.id} className="card-elevated p-4 flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{b.name} ({b.code})</p>
                        <p className="text-sm text-muted-foreground mt-0.5">Timezone: {b.timezone}</p>
                      </div>
                      <Button variant="ghost" size="sm">Edit</Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "security" && (
            <div className="space-y-6">
              <div className="border border-rose-200 rounded-lg overflow-hidden bg-rose-50">
                <div className="p-4 border-b border-rose-200 bg-rose-100/50">
                  <h3 className="font-semibold text-rose-700 flex items-center gap-2">
                    <ShieldAlert className="h-5 w-5" /> Danger Zone
                  </h3>
                </div>
                <div className="p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between border-b border-rose-100 pb-4">
                    <div>
                      <p className="font-medium text-rose-900">Export Organization Data</p>
                      <p className="text-sm text-rose-700">Download a complete JSON export of all employees, attendance, payroll, and settings.</p>
                    </div>
                    <Button variant="outline" className="text-rose-600 border-rose-200 hover:bg-rose-100">Export JSON</Button>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between pt-2">
                    <div>
                      <p className="font-medium text-rose-900">Delete Organization</p>
                      <p className="text-sm text-rose-700">Permanently remove this tenant and all associated data. This action is irreversible.</p>
                    </div>
                    <Button variant="destructive">Delete Organization</Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
