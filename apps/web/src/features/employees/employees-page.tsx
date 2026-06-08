import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, MoreHorizontal, Pencil, Trash2, ChevronLeft, ChevronRight, Users } from "lucide-react";
import type { EmployeeRow } from "@airaos/types";
import { apiClient, ApiError } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, THead, TBody, TR, TH, TD, SortableTH } from "@/components/ui/table";
import { Dropdown, DropdownItem } from "@/components/ui/dropdown";
import { Dialog } from "@/components/ui/dialog";
import { RequirePermission } from "@/app/require-permission";
import { EmployeeFormDialog } from "./employee-form-dialog";

const statusTone: Record<string, "success" | "warning" | "danger" | "info" | "default"> = {
  active: "success",
  onboarding: "info",
  on_notice: "warning",
  exited: "danger",
};

const FILTERS = ["all", "active", "onboarding", "on_notice", "exited"] as const;
const PAGE_SIZE = 10;

export function EmployeesPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<(typeof FILTERS)[number]>("all");
  const [sort, setSort] = useState<string>("-createdAt");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<EmployeeRow | null>(null);
  const [deleting, setDeleting] = useState<EmployeeRow | null>(null);

  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(PAGE_SIZE),
    sort,
    ...(q ? { q } : {}),
    ...(status !== "all" ? { status } : {}),
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: ["employees", { q, status, sort, page }],
    queryFn: () => apiClient.page<EmployeeRow[]>(`/employees?${params.toString()}`),
    placeholderData: keepPreviousData,
  });

  const rows = data?.data ?? [];
  const total = data?.meta?.total ?? 0;
  const pageCount = data?.meta?.pageCount ?? 1;

  const del = useMutation({
    mutationFn: (id: string) => apiClient.del(`/employees/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      setDeleting(null);
    },
  });

  const onSort = (next: string) => {
    setSort(next);
    setPage(1);
  };
  const resetTo = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Employees</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {total} {total === 1 ? "person" : "people"} in your organisation
          </p>
        </div>
        <RequirePermission permission="employee.write">
          <Button variant="brand" onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus className="h-4 w-4" /> Add employee
          </Button>
        </RequirePermission>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search name, code or email…"
            value={q}
            onChange={(e) => resetTo(setQ)(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-1 rounded-lg border bg-secondary/40 p-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => resetTo(setStatus)(f)}
              className={
                "rounded-md px-3 py-1 text-xs font-medium capitalize transition " +
                (status === f ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")
              }
            >
              {f.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <Card className="overflow-hidden p-0">
        <Table>
          <THead>
            <TR className="hover:bg-transparent">
              <SortableTH field="fullName" sort={sort} onSort={onSort}>Employee</SortableTH>
              <SortableTH field="employeeCode" sort={sort} onSort={onSort}>Code</SortableTH>
              <TH>Email</TH>
              <SortableTH field="dateOfJoining" sort={sort} onSort={onSort}>Joined</SortableTH>
              <SortableTH field="status" sort={sort} onSort={onSort}>Status</SortableTH>
              <TH className="w-12" />
            </TR>
          </THead>
          <TBody>
            {isLoading &&
              Array.from({ length: 6 }).map((_, i) => (
                <TR key={i} className="hover:bg-transparent">
                  <TD><div className="flex items-center gap-3"><Skeleton className="h-9 w-9 rounded-full" /><Skeleton className="h-4 w-32" /></div></TD>
                  <TD><Skeleton className="h-4 w-16" /></TD>
                  <TD><Skeleton className="h-4 w-40" /></TD>
                  <TD><Skeleton className="h-4 w-20" /></TD>
                  <TD><Skeleton className="h-5 w-16 rounded-full" /></TD>
                  <TD />
                </TR>
              ))}

            {!isLoading && rows.length === 0 && (
              <TR className="hover:bg-transparent">
                <TD colSpan={6}>
                  <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                    <div className="grid h-12 w-12 place-items-center rounded-full bg-secondary">
                      <Users className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium">{isError ? "Couldn't load employees" : "No employees found"}</p>
                      <p className="text-sm text-muted-foreground">
                        {q || status !== "all" ? "Try clearing filters." : "Add your first employee to get started."}
                      </p>
                    </div>
                  </div>
                </TD>
              </TR>
            )}

            {rows.map((e) => (
              <TR key={e.id}>
                <TD>
                  <div className="flex items-center gap-3">
                    <Avatar name={e.fullName} className="h-9 w-9" />
                    <span className="font-medium">{e.fullName}</span>
                  </div>
                </TD>
                <TD><span className="font-mono text-xs text-muted-foreground">{e.employeeCode}</span></TD>
                <TD className="text-muted-foreground">{e.email}</TD>
                <TD className="text-muted-foreground">{e.dateOfJoining}</TD>
                <TD><Badge tone={statusTone[e.status] ?? "default"} className="capitalize">{e.status.replace("_", " ")}</Badge></TD>
                <TD>
                  <RequirePermission permission="employee.write" fallback={<span />}>
                    <Dropdown
                      trigger={
                        <span className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground">
                          <MoreHorizontal className="h-4 w-4" />
                        </span>
                      }
                    >
                      {(close) => (
                        <>
                          <DropdownItem onClick={() => { close(); setEditing(e); setFormOpen(true); }}>
                            <Pencil className="h-4 w-4" /> Edit
                          </DropdownItem>
                          <DropdownItem destructive onClick={() => { close(); setDeleting(e); }}>
                            <Trash2 className="h-4 w-4" /> Delete
                          </DropdownItem>
                        </>
                      )}
                    </Dropdown>
                  </RequirePermission>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-border/70 px-4 py-3">
          <p className="text-sm text-muted-foreground">
            Page <span className="font-medium text-foreground">{page}</span> of {pageCount}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" /> Prev
            </Button>
            <Button variant="outline" size="sm" disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)}>
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      <EmployeeFormDialog open={formOpen} onClose={() => setFormOpen(false)} employee={editing} />

      <Dialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete employee"
        description={`This will archive ${deleting?.fullName}. The record is soft-deleted and can be restored.`}
      >
        {del.isError && (
          <p className="mb-3 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {del.error instanceof ApiError ? del.error.message : "Failed to delete"}
          </p>
        )}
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
