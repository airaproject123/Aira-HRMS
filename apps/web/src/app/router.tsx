import { createBrowserRouter } from "react-router-dom";
import { ProtectedRoute } from "./layouts/protected-route";
import { DashboardShell } from "./layouts/dashboard-shell";
import { LoginPage } from "@/features/auth/login-page";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { EmployeesPage } from "@/features/employees/employees-page";
import { AttendancePage } from "@/features/attendance/attendance-page";
import { LeavePage } from "@/features/leave/leave-page";
import { PayrollPage } from "@/features/payroll/payroll-page";
import { PayrollRunDetailPage } from "@/features/payroll/payroll-run-detail";
import { SalaryComponentsPage } from "@/features/payroll/salary-components-page";
import { SalaryStructuresPage } from "@/features/payroll/salary-structures-page";

import { WorkflowPage } from "@/features/workflow/workflow-page";
import { WorkflowInstancesPage } from "@/features/workflow/workflow-instances-page";
import { RecruitmentPage } from "@/features/recruitment/recruitment-page";
import { JobDetailPage } from "@/features/recruitment/job-detail-page";
import { CandidateForm } from "@/features/recruitment/candidate-form";
import { PerformancePage } from "@/features/performance/performance-page";
import { AppraisalDetailPage } from "@/features/performance/appraisal-detail";
import { SettingsPage } from "@/features/settings/settings-page";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <DashboardShell />,
        children: [
          { path: "/", element: <DashboardPage /> },
          { path: "/employees", element: <EmployeesPage /> },
          { path: "/attendance", element: <AttendancePage /> },
          { path: "/leave", element: <LeavePage /> },
          // Payroll module
          { path: "/payroll", element: <PayrollPage /> },
          { path: "/payroll/runs/:id", element: <PayrollRunDetailPage /> },
          { path: "/payroll/components", element: <SalaryComponentsPage /> },
          { path: "/payroll/structures", element: <SalaryStructuresPage /> },
          // Workflow module
          { path: "/workflow", element: <WorkflowPage /> },
          { path: "/workflow/instances", element: <WorkflowInstancesPage /> },
          // Recruitment module
          { path: "/recruitment", element: <RecruitmentPage /> },
          { path: "/recruitment/jobs/:jobId", element: <JobDetailPage /> },
          { path: "/recruitment/jobs/:jobId/apply", element: <CandidateForm /> },
          // Performance module
          { path: "/performance", element: <PerformancePage /> },
          { path: "/performance/cycles/:cycleId", element: <AppraisalDetailPage /> },
          // System
          { path: "/settings", element: <SettingsPage /> },
        ],
      },
    ],
  },
]);
