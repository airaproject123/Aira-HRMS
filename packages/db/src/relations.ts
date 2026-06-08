import { relations } from "drizzle-orm";
import {
  tenants, branches, users, roles, permissions, rolePermissions, userRoles,
} from "./schema/iam";
import { departments, designations, employees } from "./schema/employees";
import { shifts, attendanceLogs } from "./schema/attendance";
import { leaveTypes, leaveBalances, leaveRequests } from "./schema/leave";
import { salaryStructures, payrollRuns, payslips } from "./schema/payroll";

export const tenantsRelations = relations(tenants, ({ many }) => ({
  branches: many(branches),
  users: many(users),
  employees: many(employees),
}));

export const branchesRelations = relations(branches, ({ one, many }) => ({
  tenant: one(tenants, { fields: [branches.tenantId], references: [tenants.id] }),
  employees: many(employees),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  tenant: one(tenants, { fields: [users.tenantId], references: [tenants.id] }),
  roles: many(userRoles),
}));

export const rolesRelations = relations(roles, ({ one, many }) => ({
  tenant: one(tenants, { fields: [roles.tenantId], references: [tenants.id] }),
  permissions: many(rolePermissions),
  users: many(userRoles),
}));

export const permissionsRelations = relations(permissions, ({ many }) => ({
  roles: many(rolePermissions),
}));

export const rolePermissionsRelations = relations(rolePermissions, ({ one }) => ({
  role: one(roles, { fields: [rolePermissions.roleId], references: [roles.id] }),
  permission: one(permissions, { fields: [rolePermissions.permissionId], references: [permissions.id] }),
}));

export const userRolesRelations = relations(userRoles, ({ one }) => ({
  user: one(users, { fields: [userRoles.userId], references: [users.id] }),
  role: one(roles, { fields: [userRoles.roleId], references: [roles.id] }),
}));

export const departmentsRelations = relations(departments, ({ one, many }) => ({
  tenant: one(tenants, { fields: [departments.tenantId], references: [tenants.id] }),
  branch: one(branches, { fields: [departments.branchId], references: [branches.id] }),
  parent: one(departments, { fields: [departments.parentId], references: [departments.id], relationName: "dept_parent" }),
  employees: many(employees),
}));

export const designationsRelations = relations(designations, ({ one }) => ({
  tenant: one(tenants, { fields: [designations.tenantId], references: [tenants.id] }),
}));

export const employeesRelations = relations(employees, ({ one, many }) => ({
  tenant: one(tenants, { fields: [employees.tenantId], references: [tenants.id] }),
  branch: one(branches, { fields: [employees.branchId], references: [branches.id] }),
  user: one(users, { fields: [employees.userId], references: [users.id] }),
  department: one(departments, { fields: [employees.departmentId], references: [departments.id] }),
  designation: one(designations, { fields: [employees.designationId], references: [designations.id] }),
  manager: one(employees, { fields: [employees.managerId], references: [employees.id], relationName: "emp_manager" }),
  attendance: many(attendanceLogs),
  leaveRequests: many(leaveRequests),
}));

export const shiftsRelations = relations(shifts, ({ one }) => ({
  tenant: one(tenants, { fields: [shifts.tenantId], references: [tenants.id] }),
}));

export const attendanceLogsRelations = relations(attendanceLogs, ({ one }) => ({
  tenant: one(tenants, { fields: [attendanceLogs.tenantId], references: [tenants.id] }),
  employee: one(employees, { fields: [attendanceLogs.employeeId], references: [employees.id] }),
  shift: one(shifts, { fields: [attendanceLogs.shiftId], references: [shifts.id] }),
}));

export const leaveTypesRelations = relations(leaveTypes, ({ one, many }) => ({
  tenant: one(tenants, { fields: [leaveTypes.tenantId], references: [tenants.id] }),
  balances: many(leaveBalances),
  requests: many(leaveRequests),
}));

export const leaveBalancesRelations = relations(leaveBalances, ({ one }) => ({
  employee: one(employees, { fields: [leaveBalances.employeeId], references: [employees.id] }),
  leaveType: one(leaveTypes, { fields: [leaveBalances.leaveTypeId], references: [leaveTypes.id] }),
}));

export const leaveRequestsRelations = relations(leaveRequests, ({ one }) => ({
  employee: one(employees, { fields: [leaveRequests.employeeId], references: [employees.id] }),
  leaveType: one(leaveTypes, { fields: [leaveRequests.leaveTypeId], references: [leaveTypes.id] }),
}));

export const salaryStructuresRelations = relations(salaryStructures, ({ one }) => ({
  employee: one(employees, { fields: [salaryStructures.employeeId], references: [employees.id] }),
}));

export const payrollRunsRelations = relations(payrollRuns, ({ one, many }) => ({
  tenant: one(tenants, { fields: [payrollRuns.tenantId], references: [tenants.id] }),
  payslips: many(payslips),
}));

export const payslipsRelations = relations(payslips, ({ one }) => ({
  run: one(payrollRuns, { fields: [payslips.payrollRunId], references: [payrollRuns.id] }),
  employee: one(employees, { fields: [payslips.employeeId], references: [employees.id] }),
}));
