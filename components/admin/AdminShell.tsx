"use client";

import { api } from "@/lib/api";
import {
  Bell,
  Building2,
  CalendarCheck,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Settings,
  Users,
  FileBarChart,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AdminProvider, useAdmin } from "./AdminContext";

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/employees", label: "Employees", icon: Users },
  { href: "/admin/live", label: "Live tracking", icon: MapPinned },
  { href: "/admin/attendance", label: "Attendance", icon: CalendarCheck },
  { href: "/admin/tasks", label: "Tasks", icon: ClipboardList },
  { href: "/admin/reports", label: "Reports", icon: FileBarChart },
  { href: "/admin/departments", label: "Departments", icon: Building2 },
  { href: "/admin/notifications", label: "Notifications", icon: Bell },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data } = useAdmin();
  const admin = data?.staff.find((person) => person.role === "admin");

  async function signOut() {
    await api("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-ink lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-slate-200 bg-white lg:min-h-screen lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-2 px-4 py-4">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#6d4aff] text-sm font-semibold text-white">FT</span>
          <div>
            <p className="text-sm font-semibold">{data?.settings.companyName ?? "FieldTrack"}</p>
            <p className="text-xs text-slate-500">Admin console</p>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-3 lg:block lg:space-y-1 lg:px-3">
          {links.map((link) => {
            const active = pathname === link.href;
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${
                  active ? "bg-[#f4efff] text-[#6d4aff]" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon size={16} />
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="hidden border-t border-slate-100 px-4 py-4 lg:block">
          <p className="text-sm font-semibold">{admin?.fullName ?? "Manager"}</p>
          <p className="text-xs text-slate-500">{admin?.designation ?? "Admin"}</p>
          <button onClick={signOut} className="mt-3 flex items-center gap-2 text-sm font-medium text-slate-600">
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:px-6">
          <p className="text-sm text-slate-500">Field staff tracking</p>
          <button onClick={signOut} className="text-sm font-medium text-slate-600 lg:hidden">
            Sign out
          </button>
        </header>
        <main className="px-4 py-5 lg:px-6">{children}</main>
      </div>
    </div>
  );
}

export function AdminFrame({ children }: { children: React.ReactNode }) {
  return (
    <AdminProvider>
      <Shell>{children}</Shell>
    </AdminProvider>
  );
}
