"use client";

import { usePortal } from "@/context/PortalContext";
import { CheckInButton } from "@/components/CheckInButton";
import { CheckoutButton } from "@/components/CheckoutButton";
import { firstName, formatDate, formatMinutes, formatTime, todayKey } from "@/lib/format";
import type { Task } from "@/lib/types";
import { Calendar, CalendarClock, Clock3, ClipboardList, FileText, LogIn, LogOut, MapPin, Receipt, Route, ShoppingBag, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

export default function DashboardPage() {
  const { data, today, pending, tracking } = usePortal();
  const dayAttendance = data?.attendance.find((row) => row.workDate === todayKey() && row.isDailyRecord) ?? today;
  const now = useNow(Boolean(dayAttendance?.checkIn && !dayAttendance?.checkOut));
  if (!data) return null;

  const checkedOut = Boolean(dayAttendance?.checkOut);
  const onShift = Boolean(
    dayAttendance?.checkIn &&
    !dayAttendance.checkOut &&
    (!dayAttendance.isDailyRecord || dayAttendance.status === "present")
  );
  const dayVisits = data.visits.filter((visit) => visit.attendanceId === dayAttendance?.id);
  const activeVisit = dayVisits.find((visit) => !visit.checkOut);
  const completedVisits = dayVisits.filter((visit) => visit.checkOut).length;
  const travelExpenses = data.expenses.filter((expense) => expense.expenseDate === todayKey() && expense.category === "travel");
  const totalKilometers = travelExpenses.reduce((sum, expense) => sum + expense.kilometers, 0);
  const todayTravelExpenses = travelExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const monthlyExpenses = data.expenses
    .filter((expense) => expense.expenseDate.slice(0, 7) === todayKey().slice(0, 7))
    .reduce((sum, expense) => sum + expense.amount, 0);
  const dailyStatus = dayAttendance?.isDailyRecord ? dayAttendance.status : undefined;
  const attendanceComplete = dailyStatus === "leave" || dailyStatus === "weekly_off";
  const dailyAttendanceClosed = Boolean(dayAttendance?.isDailyRecord && dayAttendance.checkOut);
  const place = data.profile.city || "Field site";
  const activeTasks = data.tasks.filter((task) => task.status !== "completed");
  const workedMinutesToday = data.attendance
    .filter((row) => row.workDate === todayKey() && (!dayAttendance?.isDailyRecord || row.isDailyRecord))
    .reduce((sum, row) => sum + (row.workMinutes ?? 0), 0);
  const hoursToday = onShift && dayAttendance?.checkIn
    ? elapsedClock(dayAttendance.checkIn, now, workedMinutesToday)
    : formatMinutes(workedMinutesToday);
  const openTasks = data.tasks.filter((task) => task.status !== "completed").slice(0, 3);
  const pendingLeave = data.leaves.filter((leave) => leave.status === "pending").length;

  return (
    <div className="grid items-start gap-3 sm:gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
      <div className="space-y-3 sm:space-y-4">
        <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#edf8f0] via-[#e2f3e7] to-[#d4eddd] px-4 py-4 text-[#173c2a] shadow-sm sm:px-6 sm:py-5">
          <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/60 blur-2xl" aria-hidden />
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-800">{formatDate(todayKey())} · MY WORKDAY</p>
          <h2 className="mt-1.5 text-[24px] font-bold tracking-tight sm:mt-2 sm:text-[30px]">Welcome, {firstName(data.profile.fullName)}</h2>
          <p className="mt-1 text-[13px] text-emerald-900/70">{onShift ? "You’re on shift. Keep up the great work." : "Your field day, all in one place."}</p>
          <div className="pointer-events-none absolute bottom-0 right-5 flex h-16 items-end gap-1.5 opacity-60" aria-hidden>
            {[28, 46, 34, 58, 40, 52, 30, 48, 36, 44].map((height, index) => (
              <span key={index} className="w-2.5 rounded-t-md bg-emerald-600/25" style={{ height }} />
            ))}
          </div>
        </section>

        <section className="rounded-[26px] border border-slate-100 bg-white p-3 shadow-sm sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
                <MapPin size={18} />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Today&apos;s work site</p>
                <p className="text-[15px] font-semibold text-ink">{place}</p>
              </div>
            </div>
            <div className="text-right">
              <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                onShift ? "bg-emerald-50 text-emerald-700" : checkedOut ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-700"
              }`}>
                {onShift ? "On-site" : checkedOut ? "Shift closed" : "Off-site"}
              </span>
              <p className="mt-2 text-[12px] text-slate-500">09:30–18:30</p>
            </div>
          </div>
          <div className="my-3 grid grid-cols-2 gap-2 rounded-2xl bg-slate-50 p-2.5 sm:my-4 sm:p-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Check in</p>
              <p className="mt-1 text-[14px] font-semibold text-ink">{dayAttendance?.checkIn ? formatTime(dayAttendance.checkIn) : "Not yet"}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Check out</p>
              <p className="mt-1 text-[14px] font-semibold text-ink">{dayAttendance?.checkOut ? formatTime(dayAttendance.checkOut) : onShift ? "On shift" : "Not yet"}</p>
            </div>
          </div>
          {onShift ? (
            <CheckoutButton
              disabled={pending !== null || Boolean(activeVisit)}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#e84d5b] text-[14px] font-semibold text-white transition hover:bg-[#d83d4b] disabled:opacity-70 sm:h-12"
            >
              <LogOut size={16} />
              {activeVisit ? "Check out of customer visit first" : pending === "check-out" ? "Uploading photos…" : "Check out"}
            </CheckoutButton>
          ) : attendanceComplete ? (
            <Link href="/attendance" className="flex h-11 w-full items-center justify-center rounded-2xl bg-slate-100 text-sm font-semibold text-slate-600 sm:h-12">
              Attendance marked: {dailyStatus === "leave" ? "Leave" : "Weekly Off"}
            </Link>
          ) : dailyAttendanceClosed ? (
            <Link href="/attendance" className="flex h-11 w-full items-center justify-center rounded-2xl bg-slate-100 text-sm font-semibold text-slate-600 sm:h-12">
              Shift closed for today
            </Link>
          ) : (
            <CheckInButton
              disabled={pending !== null}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#12a879] text-[14px] font-semibold text-white transition hover:bg-[#0f956b] disabled:opacity-70 sm:h-12"
            >
              <LogIn size={16} />
              {pending === "check-in" ? "Checking in…" : "Check in"}
            </CheckInButton>
          )}
          <p className="mt-2 text-center text-[11px] text-slate-500 sm:mt-3">
            {dailyAttendanceClosed
              ? "Your attendance is complete for today."
              : attendanceComplete
                ? "Today's attendance is marked."
                : tracking === "blocked"
                  ? "Turn on location to check in and keep live tracking on."
                  : tracking === "live"
                    ? "Verified at your current location"
                    : "Check-in asks for location. Live tracking stays on until you check out."}
          </p>
        </section>

        <section>
          <h3 className="mb-2 px-1 text-[13px] font-semibold text-ink">Today&apos;s attendance summary</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <QuickStat href="/attendance" icon={<Calendar size={16} />} label="Today's attendance" value={dailyStatus === "present" || onShift ? "Present" : dailyStatus === "leave" ? "Leave" : dailyStatus === "weekly_off" ? "Weekly Off" : "Not marked"} tone="emerald" />
            <QuickStat href="/attendance" icon={<LogIn size={16} />} label="Morning check-in" value={formatTime(dayAttendance?.checkIn)} tone="sky" />
            <QuickStat href="/attendance" icon={<LogOut size={16} />} label="Attendance check-out" value={formatTime(dayAttendance?.checkOut)} tone="violet" />
            <QuickStat href="/visits" icon={<Users size={16} />} label="Visits completed" value={`${completedVisits}/5`} tone="emerald" />
            <QuickStat href="/visits" icon={<MapPin size={16} />} label="Remaining visits" value={String(Math.max(0, 5 - dayVisits.length))} tone="amber" />
            <QuickStat href="/expenses" icon={<Route size={16} />} label="Total kilometres" value={`${totalKilometers} km`} tone="sky" />
            <QuickStat href="/expenses" icon={<Receipt size={16} />} label="Travel expenses today" value={money(todayTravelExpenses)} tone="violet" />
            <QuickStat href="/expenses" icon={<ShoppingBag size={16} />} label="Monthly expenses" value={money(monthlyExpenses)} tone="amber" />
            <QuickStat href="/attendance" icon={<Clock3 size={16} />} label="Total working hours" value={hoursToday} tone="emerald" />
          </div>
        </section>

        <section>
          <h3 className="mb-2 px-1 text-[13px] font-semibold text-ink">Quick actions</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <QuickStat href="/attendance" icon={<LogIn size={16} />} label="Mark Attendance" value="Open" tone="emerald" />
            <QuickStat href="/visits" icon={<Users size={16} />} label="Add Customer Visit" value="Open" tone="violet" />
            <QuickStat href="/daily-reports" icon={<FileText size={16} />} label="View Daily Report" value="Open" tone="sky" />
            <QuickStat href="/expenses" icon={<Receipt size={16} />} label="Add Expense" value="Open" tone="amber" />
            <QuickStat href="/expenses" icon={<CalendarClock size={16} />} label="View Expense History" value="Open" tone="emerald" />
          </div>
        </section>

        <section>
          <h3 className="mb-2 px-1 text-[13px] font-semibold text-ink">Other overview</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <QuickStat href="/tasks" icon={<ClipboardList size={16} />} label="Open tasks" value={String(activeTasks.length)} tone="violet" />
            <QuickStat href="/location" icon={<MapPin size={16} />} label="Location" value={tracking === "live" ? "Sharing" : data.profile.locationSharing ? "Ready" : "Off"} tone="sky" />
            <QuickStat href="/leave" icon={<CalendarClock size={16} />} label="Pending leave" value={String(pendingLeave)} tone="amber" />
            <QuickStat href="/attendance" icon={<Clock3 size={16} />} label="Work hours today" value={hoursToday} tone="emerald" />
          </div>
        </section>
      </div>

      <aside className="rounded-[26px] border border-slate-100 bg-white p-3 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[14px] font-semibold text-ink">Coming up</h3>
          <Link href="/tasks" className="text-[13px] font-semibold text-emerald-600">
            View all
          </Link>
        </div>
        <Block icon={<Sparkles size={14} />} title="Your tasks">
          {openTasks.length === 0 ? <Empty text="No upcoming events" /> : openTasks.map((task) => <TaskRow key={task.id} task={task} />)}
        </Block>
      </aside>
    </div>
  );
}

function Block({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="border-t border-slate-100 py-3 first:border-t-0">
      <p className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {icon}
        {title}
      </p>
      {children}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="py-1 text-[13px] text-slate-400">{text}</p>;
}

function money(value: number) {
  return value.toLocaleString("en-IN", { style: "currency", currency: "INR" });
}

function QuickStat({
  href,
  icon,
  label,
  value,
  tone,
}: {
  href: string;
  icon: ReactNode;
  label: string;
  value: string;
  tone: "emerald" | "violet" | "sky" | "amber";
}) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-700",
    violet: "bg-violet-50 text-violet-700",
    sky: "bg-sky-50 text-sky-700",
    amber: "bg-amber-50 text-amber-700",
  };
  return (
    <Link href={href} className="min-w-0 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <span className={`grid h-8 w-8 place-items-center rounded-xl ${tones[tone]}`}>{icon}</span>
      <p className="mt-2 truncate text-[11px] font-medium text-slate-500">{label}</p>
      <p className="truncate text-[15px] font-bold text-ink">{value}</p>
    </Link>
  );
}

function TaskRow({ task }: { task: Task }) {
  return (
    <Link href="/tasks" className="block truncate py-1 text-[13px] font-medium text-ink hover:text-emerald-700">
      {task.title}
    </Link>
  );
}

function useNow(running: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [running]);
  return now;
}

function elapsedClock(startIso: string, now: number, previousMinutes = 0) {
  const total = previousMinutes * 60 + Math.max(0, Math.floor((now - new Date(startIso).getTime()) / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

