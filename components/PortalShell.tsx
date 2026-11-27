"use client";

import { Sidebar } from "@/components/Sidebar";
import { usePortal } from "@/context/PortalContext";
import { api } from "@/lib/api";
import { Bell, CheckCircle2, ClipboardList, Clock3, LayoutDashboard, Menu, Search, UserRound, X, XCircle } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

const titles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/profile": "My Profile",
  "/attendance": "Attendance",
  "/customers": "Customers",
  "/visits": "Customer Visits",
  "/expenses": "Expenses",
  "/daily-reports": "Daily Reports",
  "/location": "My Location",
  "/tasks": "My Tasks",
  "/reports": "Work Reports",
  "/history": "Attendance History",
  "/leave": "Leave Requests",
  "/notifications": "Notifications",
  "/settings": "Settings",
};

const mobileNavigation = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/attendance", label: "Shift", icon: Clock3 },
  { href: "/tasks", label: "Tasks", icon: ClipboardList },
  { href: "/notifications", label: "Inbox", icon: Bell },
  { href: "/profile", label: "Profile", icon: UserRound },
];

export function PortalShell({ children }: { children: React.ReactNode }) {
  const { data, loadError, toast, dismissToast, unread, logout } = usePortal();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoError, setDemoError] = useState("");
  const pathname = usePathname();
  const router = useRouter();
  const matches = useMemo(
    () =>
      Object.entries(titles).filter(([, label]) => label.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 6),
    [query],
  );

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.getElementById("portal-search")?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function continueWithDemo() {
    setDemoBusy(true);
    setDemoError("");
    try {
      await api("/api/auth/login", { method: "POST", body: JSON.stringify({ demo: true }) });
      window.location.assign("/dashboard");
    } catch (error) {
      setDemoError(error instanceof Error ? error.message : "Could not open the demo workspace.");
    } finally {
      setDemoBusy(false);
    }
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const initials = data ? nameInitials(data.profile.fullName) : "";

  return (
    <div className="min-h-screen bg-[#eef2f7]">
      <div className="flex h-screen overflow-hidden">
        {data ? (
          <>
            <div className={`fixed inset-y-0 left-0 z-30 transition md:static ${open ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
              <Sidebar
                unread={unread}
                mode={data.mode}
                name={data.profile.fullName}
                role={`${data.profile.designation} · ${data.profile.employeeCode}`}
                onLogout={logout}
                onNavigate={() => setOpen(false)}
              />
            </div>
            {open ? <button aria-label="Close menu" className="fixed inset-0 z-20 bg-slate-900/40 md:hidden" onClick={() => setOpen(false)} /> : null}
          </>
        ) : (
          <div className="hidden w-[260px] shrink-0 bg-sidebar md:block" />
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-3 border-b border-slate-100 bg-white px-4 md:h-16 md:px-6">
            <button
              type="button"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-slate-200 text-slate-600 md:hidden"
              onClick={() => setOpen((value) => !value)}
              aria-label={open ? "Close navigation" : "Open navigation"}
            >
              {open ? <X size={16} /> : <Menu size={16} />}
            </button>
            <p className="shrink-0 text-[14px] font-semibold text-ink sm:hidden">{titles[pathname] ?? "FieldTrack"}</p>
            <p className="hidden shrink-0 text-[14px] font-medium text-slate-700 sm:block">
              {greeting} <span aria-hidden>👋</span>
            </p>
            <form
              className="relative mx-auto hidden w-full max-w-md md:block"
              onSubmit={(event) => {
                event.preventDefault();
                const next = matches[0];
                if (!next) return;
                setSearchOpen(false);
                setQuery("");
                router.push(next[0]);
              }}
            >
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                id="portal-search"
                placeholder="Search anything..."
                aria-label="Search pages"
                className="h-10 w-full rounded-full border border-slate-200 bg-slate-50 pl-9 pr-16 text-[13px] outline-none focus:border-violet-300 focus:bg-white"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                Ctrl K
              </span>
              {searchOpen && query.trim() ? (
                <div className="absolute left-0 right-0 top-12 z-20 overflow-hidden rounded-2xl border border-slate-100 bg-white py-1 shadow-lg">
                  {matches.length === 0 ? <p className="px-3 py-2 text-[13px] text-slate-400">No matching page</p> : null}
                  {matches.map(([href, label]) => (
                    <button
                      key={href}
                      type="button"
                      className="block w-full px-3 py-2 text-left text-[13px] text-ink hover:bg-slate-50"
                      onClick={() => {
                        setSearchOpen(false);
                        setQuery("");
                        router.push(href);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              ) : null}
            </form>
            <div className="ml-auto flex items-center gap-2">
              <Link href="/notifications" className="relative grid h-9 w-9 place-items-center rounded-full text-slate-600 hover:bg-slate-50" aria-label="Notifications">
                <Bell size={16} />
                {unread > 0 ? <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" /> : null}
              </Link>
              <span className="hidden rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-700 sm:inline">Employee</span>
              {data ? (
                <Link href="/profile" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-[12px] font-semibold text-slate-600" aria-label={data.profile.fullName}>
                  {initials}
                </Link>
              ) : null}
            </div>
          </header>
          <main className="flex-1 overflow-auto bg-[#f7f8fb] px-3 py-4 pb-20 md:px-6 md:py-6 md:pb-6">
            <div className="mx-auto max-w-6xl">
              {data ? children : loadError ? (
                <LoadError
                  message={loadError}
                  demoBusy={demoBusy}
                  demoError={demoError}
                  onContinueWithDemo={() => void continueWithDemo()}
                />
              ) : <LoadingState />}
            </div>
          </main>
        </div>
        <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200/80 bg-white/95 px-2 pt-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(15,23,42,0.06)] backdrop-blur md:hidden">
          <div className="mx-auto grid max-w-lg grid-cols-5">
            {mobileNavigation.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold transition ${
                    active ? "text-[#12a879]" : "text-slate-400 hover:text-slate-600"
                  }`}
                >
                  <Icon size={19} strokeWidth={active ? 2.3 : 1.8} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
        {toast ? (
          <button
            type="button"
            onClick={dismissToast}
            className="fixed bottom-5 right-5 z-40 flex max-w-sm items-start gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-ink shadow-xl"
          >
            {toast.kind === "ok" ? <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" size={18} /> : <XCircle className="mt-0.5 shrink-0 text-rose-600" size={18} />}
            {toast.text}
          </button>
        ) : null}
      </div>
    </div>
  );
}

function nameInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "E";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function LoadingState() {
  return (
    <div className="space-y-4" aria-label="Loading your portal">
      <div className="h-24 animate-pulse rounded-2xl bg-white" />
      <div className="grid gap-3 md:grid-cols-3">
        <div className="h-20 animate-pulse rounded-2xl bg-white" />
        <div className="h-20 animate-pulse rounded-2xl bg-white" />
        <div className="h-20 animate-pulse rounded-2xl bg-white" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="h-64 animate-pulse rounded-2xl bg-white" />
        <div className="h-64 animate-pulse rounded-2xl bg-white" />
      </div>
    </div>
  );
}

function LoadError({
  message,
  demoBusy,
  demoError,
  onContinueWithDemo,
}: {
  message: string;
  demoBusy: boolean;
  demoError: string;
  onContinueWithDemo: () => void;
}) {
  return (
    <section role="alert" className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-ink">Couldn’t load your workspace</h2>
      <p className="mt-2 text-sm text-rose-700">{message}</p>
      <p className="mt-3 text-sm text-slate-600">
        If this workspace uses Supabase, run <code className="rounded bg-slate-100 px-1">supabase/schema.sql</code> in its SQL Editor, then reload.
      </p>
      <p className="mt-3 text-sm text-slate-600">Or switch to the local demo workspace; its data is separate from Supabase.</p>
      {demoError ? <p className="mt-3 text-sm text-rose-700">{demoError}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onContinueWithDemo}
          disabled={demoBusy}
          className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {demoBusy ? "Opening demo…" : "Continue with demo data"}
        </button>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-50"
        >
          Reload workspace
        </button>
      </div>
    </section>
  );
}
