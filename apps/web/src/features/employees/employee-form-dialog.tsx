import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createEmployeeSchema, type EmployeeRow } from "@airaos/types";
import { apiClient, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, Field } from "@/components/ui/dialog";

const STATUSES = ["onboarding", "active", "on_notice", "exited"] as const;

const empty = {
  employeeCode: "",
  fullName: "",
  email: "",
  phone: "",
  jobTitle: "",
  dateOfJoining: new Date().toISOString().slice(0, 10),
  status: "active" as (typeof STATUSES)[number],
};

export function EmployeeFormDialog({
  open,
  onClose,
  employee,
}: {
  open: boolean;
  onClose: () => void;
  employee?: EmployeeRow | null;
}) {
  const qc = useQueryClient();
  const editing = !!employee;
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      employee
        ? {
            employeeCode: employee.employeeCode,
            fullName: employee.fullName,
            email: employee.email,
            phone: employee.phone ?? "",
            jobTitle: ((employee as any).meta?.jobTitle as string) ?? "",
            dateOfJoining: employee.dateOfJoining,
            status: employee.status as (typeof STATUSES)[number],
          }
        : empty,
    );
  }, [open, employee]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        employeeCode: form.employeeCode.trim(),
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        dateOfJoining: form.dateOfJoining,
        status: form.status,
        meta: { jobTitle: form.jobTitle.trim() || undefined },
      };
      const parsed = createEmployeeSchema.safeParse(payload);
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid input");
      return editing
        ? apiClient.patch(`/employees/${employee!.id}`, parsed.data)
        : apiClient.post("/employees", parsed.data);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      onClose();
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : (e as Error).message),
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editing ? "Edit employee" : "Add employee"}
      description={editing ? "Update this employee's details." : "Create a new employee record."}
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          save.mutate();
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Employee code">
            <Input value={form.employeeCode} onChange={set("employeeCode")} placeholder="EMP-001" required />
          </Field>
          <Field label="Status">
            <select
              value={form.status}
              onChange={set("status")}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm capitalize shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s.replace("_", " ")}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Full name">
          <Input value={form.fullName} onChange={set("fullName")} placeholder="Jane Doe" required />
        </Field>
        <Field label="Email">
          <Input type="email" value={form.email} onChange={set("email")} placeholder="jane@airaos.io" required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Phone (optional)">
            <Input value={form.phone} onChange={set("phone")} placeholder="+91 …" />
          </Field>
          <Field label="Job Title / Designation">
            <Input value={form.jobTitle} onChange={set("jobTitle")} placeholder="Software Engineer" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date of joining">
            <Input type="date" value={form.dateOfJoining} onChange={set("dateOfJoining")} required />
          </Field>
        </div>

        {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? "Saving…" : editing ? "Save changes" : "Create employee"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
