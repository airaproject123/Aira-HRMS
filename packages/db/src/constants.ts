/**
 * Shared seed/runtime constants. The standalone deployment seeds a single
 * default tenant; multi-tenant provisioning arrives with the AIRA OS merge.
 */
export const DEFAULT_TENANT_ID = "00000000-0000-0000-0000-000000000001";

/** Global permission keys (referenced by RBAC guard + @Permissions decorator). */
export const SYSTEM_PERMISSIONS = [
  { key: "employee.read", description: "View employees" },
  { key: "employee.write", description: "Create / update employees" },
  { key: "attendance.read", description: "View attendance" },
  { key: "attendance.write", description: "Record / edit attendance" },
  { key: "leave.read", description: "View leave" },
  { key: "leave.apply", description: "Apply for leave" },
  { key: "leave.approve", description: "Approve / reject leave" },
  { key: "payroll.read", description: "View payroll" },
  { key: "payroll.run", description: "Process payroll runs" },
  { key: "payroll.lock", description: "Lock payroll runs" },
  { key: "workflow.manage", description: "Configure workflows" },
  { key: "recruitment.manage", description: "Manage ATS" },
  { key: "performance.manage", description: "Manage performance" },
  { key: "iam.manage", description: "Manage users, roles, permissions" },
  { key: "audit.read", description: "Read audit log" },
] as const;

export type PermissionKey = (typeof SYSTEM_PERMISSIONS)[number]["key"];

/** System roles seeded per tenant with their permission grants. */
export const SYSTEM_ROLES: { key: string; name: string; permissions: PermissionKey[] | "*" }[] = [
  { key: "admin", name: "Administrator", permissions: "*" },
  {
    key: "hr_admin",
    name: "HR Admin",
    permissions: [
      "employee.read", "employee.write", "attendance.read", "attendance.write",
      "leave.read", "leave.approve", "payroll.read", "payroll.run", "payroll.lock",
      "workflow.manage", "recruitment.manage", "performance.manage", "audit.read",
    ],
  },
  {
    key: "manager",
    name: "Manager",
    permissions: ["employee.read", "attendance.read", "leave.read", "leave.approve", "performance.manage"],
  },
  {
    key: "employee",
    name: "Employee",
    permissions: ["attendance.write", "leave.read", "leave.apply"],
  },
];
