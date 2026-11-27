"use client";

import {
  Bell,
  CalendarClock,
  CalendarOff,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Receipt,
  Settings,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/profile", label: "My Profile", icon: UserRound },
  { href: "/attendance", label: "Attendance", icon: LogIn },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/visits", label: "Customer Visits", icon: MapPin },
  { href: "/expenses", label: "Expenses", icon: Receipt },
  { href: "/daily-reports", label: "Daily Reports", icon: FileText },
  { href: "/location", label: "My Location", icon: MapPin },
  { href: "/tasks", label: "My Tasks", icon: ClipboardList },
  { href: "/reports", label: "Work Reports", icon: FileText },
  { href: "/history", label: "Attendance History", icon: CalendarClock },
  { href: "/leave", label: "Leave Requests", icon: CalendarOff },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar({
  unread,
  mode,
  name,
  role,
  onLogout,
  onNavigate,
}: {
  unread: number;
  mode: "demo" | "supabase";
  name: string;
  role: string;
  onLogout: () => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <aside className="flex h-full w-[240px] shrink-0 flex-col border-r border-slate-100 bg-white text-slate-600">
      <div className="flex items-center gap-3 px-5 pb-4 pt-5">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#efe8ff] text-[#6d4aff]">
          <MapPin size={16} />
        </span>
        <div className="min-w-0">
          <p className="text-[15px] font-semibold leading-none tracking-tight text-ink">FieldTrack</p>
          <p className="mt-1 text-[11px] text-slate-400">{mode === "supabase" ? "Connected" : "Preview"}</p>
        </div>
      </div>
      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3">
        {items.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition ${
                active ? "bg-[#f4efff] text-[#6d4aff]" : "text-slate-500 hover:bg-slate-50 hover:text-ink"
              }`}
            >
              <Icon size={18} strokeWidth={1.75} />
              <span className="flex-1">{item.label}</span>
              {item.href === "/notifications" && unread > 0 ? (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1.5 text-[10px] font-semibold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
      <div className="m-3 rounded-2xl bg-slate-50 p-3">
        <p className="truncate text-[13px] font-semibold text-ink">{name}</p>
        <p className="truncate text-[12px] text-slate-400">{role}</p>
        <button
          type="button"
          onClick={onLogout}
          className="mt-3 flex w-full items-center gap-2 rounded-xl px-2 py-2 text-[13px] font-medium text-slate-500 transition hover:bg-white hover:text-ink"
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
