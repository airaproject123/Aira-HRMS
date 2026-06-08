import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Users, CalendarClock, CalendarOff, Wallet, GitBranch,
  Briefcase, LineChart, Bell, LogOut, Search, ChevronRight, Settings,
  Layers, IndianRupee, Menu, X
} from "lucide-react";
import { useState } from "react";
import { useMe } from "@/hooks/use-me";
import { useAuth } from "@/app/auth-context";
import { cn } from "@/lib/utils";
import { AiraAppIcon } from "@/components/brand/logo";
import { BrandWatermark } from "@/components/brand/watermark";
import { Avatar } from "@/components/ui/avatar";
import { Dropdown, DropdownItem } from "@/components/ui/dropdown";
import { NotificationPanel } from "@/features/notifications/notification-panel";

interface NavItem {
  to: string;
  label: string;
  icon: typeof Users;
  permission?: string;
}

const NAV: { group: string; items: NavItem[] }[] = [
  { group: "Overview", items: [{ to: "/", label: "Dashboard", icon: LayoutDashboard }] },
  {
    group: "People",
    items: [
      { to: "/employees", label: "Employees", icon: Users, permission: "employee.read" },
      { to: "/attendance", label: "Attendance", icon: CalendarClock, permission: "attendance.read" },
      { to: "/leave", label: "Leave", icon: CalendarOff, permission: "leave.read" },
    ],
  },
  {
    group: "Operations",
    items: [
      { to: "/payroll", label: "Payroll", icon: Wallet, permission: "payroll.read" },
      { to: "/payroll/components", label: "Salary Components", icon: Layers, permission: "payroll.read" },
      { to: "/payroll/structures", label: "CTC Structures", icon: IndianRupee, permission: "payroll.read" },
      { to: "/workflow", label: "Workflows", icon: GitBranch, permission: "workflow.manage" },
    ],
  },
  {
    group: "Talent",
    items: [
      { to: "/recruitment", label: "Recruitment", icon: Briefcase, permission: "recruitment.manage" },
      { to: "/performance", label: "Performance", icon: LineChart, permission: "performance.manage" },
    ],
  },
  {
    group: "System",
    items: [
      { to: "/settings", label: "Settings", icon: Settings, permission: "audit.read" },
    ],
  },
];

export function DashboardShell() {
  const { data: me } = useMe();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const perms = new Set(me?.permissions ?? []);

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside className="hidden w-[260px] shrink-0 flex-col border-r border-border/70 bg-white lg:flex">
        <div className="flex h-16 items-center gap-3 px-5">
          <AiraAppIcon className="h-10 w-10" />
          <div className="leading-tight">
            <p className="text-sm font-bold tracking-tight">AIRAOS</p>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">HRMS</p>
          </div>
        </div>

        <nav className="flex-1 space-y-7 overflow-y-auto px-3 py-4">
          {NAV.map((section) => {
            const items = section.items.filter((i) => !i.permission || perms.has(i.permission));
            if (items.length === 0) return null;
            return (
              <div key={section.group}>
                <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/70">
                  {section.group}
                </p>
                <div className="space-y-0.5">
                  {items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === "/"}
                      className={({ isActive }) =>
                        cn(
                          "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all",
                          isActive
                            ? "bg-primary/10 text-primary"
                            : "text-slate-600 hover:bg-secondary hover:text-foreground",
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span className="brand-gradient absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full" />
                          )}
                          <item.icon className={cn("h-[18px] w-[18px] transition-colors", isActive ? "text-primary" : "text-slate-400 group-hover:text-slate-600")} />
                          {item.label}
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-border/70 p-3">
          <div className="flex items-center gap-3 rounded-lg px-2 py-2">
            <Avatar name={me?.fullName ?? "?"} className="h-9 w-9" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{me?.fullName ?? "…"}</p>
              <p className="truncate text-xs text-muted-foreground">{me?.email}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="relative z-40 flex h-16 shrink-0 items-center gap-4 border-b border-border/70 bg-white/80 px-4 md:px-6 backdrop-blur">
          <button 
            className="lg:hidden p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-md"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="relative hidden max-w-md flex-1 md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              placeholder="Search…"
              className="h-9 w-full rounded-lg border border-input bg-secondary/50 pl-9 pr-3 text-sm outline-none transition focus:border-primary/40 focus:bg-white focus:ring-2 focus:ring-ring/30"
            />
          </div>
          <div className="flex flex-1 items-center justify-end gap-2">
            <NotificationPanel />

            <Dropdown
              trigger={
                <div className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 transition hover:bg-secondary">
                  <Avatar name={me?.fullName ?? "?"} className="h-8 w-8" />
                  <div className="hidden text-left sm:block">
                    <p className="text-sm font-medium leading-none">{me?.fullName ?? "…"}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{me?.roles?.[0]?.name ?? ""}</p>
                  </div>
                  <ChevronRight className="hidden h-4 w-4 rotate-90 text-muted-foreground sm:block" />
                </div>
              }
            >
              {(close) => (
                <>
                  <div className="px-2.5 py-2">
                    <p className="text-sm font-medium">{me?.fullName}</p>
                    <p className="text-xs text-muted-foreground">{me?.email}</p>
                  </div>
                  <div className="my-1 h-px bg-border" />
                  <DropdownItem onClick={close}><Settings className="h-4 w-4" /> Settings</DropdownItem>
                  <DropdownItem destructive onClick={() => { close(); handleSignOut(); }}>
                    <LogOut className="h-4 w-4" /> Sign out
                  </DropdownItem>
                </>
              )}
            </Dropdown>
          </div>
        </header>

        <main className="relative flex-1 overflow-y-auto">
          <BrandWatermark />
          <div className="relative z-10 mx-auto max-w-7xl px-4 md:px-6 py-7">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Nav Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative flex w-64 flex-col bg-white overflow-y-auto h-full shadow-2xl animate-in slide-in-from-left">
            <div className="flex h-16 items-center justify-between px-5 border-b border-border/70">
              <div className="flex items-center gap-3">
                <AiraAppIcon className="h-8 w-8" />
                <div className="leading-tight">
                  <p className="text-sm font-bold tracking-tight">AIRAOS</p>
                </div>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="p-2 -mr-2 text-slate-500 hover:bg-slate-100 rounded-md">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <nav className="flex-1 space-y-6 px-3 py-4">
              {NAV.map((section) => {
                const items = section.items.filter((i) => !i.permission || perms.has(i.permission));
                if (items.length === 0) return null;
                return (
                  <div key={section.group}>
                    <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/70">
                      {section.group}
                    </p>
                    <div className="space-y-0.5">
                      {items.map((item) => (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          end={item.to === "/"}
                          onClick={() => setMobileMenuOpen(false)}
                          className={({ isActive }) =>
                            cn(
                              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all",
                              isActive
                                ? "bg-primary/10 text-primary"
                                : "text-slate-600 hover:bg-secondary"
                            )
                          }
                        >
                          <item.icon className="h-5 w-5" />
                          {item.label}
                        </NavLink>
                      ))}
                    </div>
                  </div>
                );
              })}
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}
