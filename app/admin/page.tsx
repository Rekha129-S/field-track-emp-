"use client";

import { useAdmin } from "@/components/admin/AdminContext";
import { formatDate } from "@/lib/format";

const cards = [
  ["total", "Total employees"],
  ["present", "Present today"],
  ["absent", "Absent"],
  ["activeField", "Active field staff"],
  ["online", "Online"],
  ["offline", "Offline"],
] as const;

export default function AdminDashboard() {
  const { data, error, loading } = useAdmin();
  if (loading) return <p className="text-sm text-slate-500">Loading dashboard…</p>;
  if (error || !data) return <p className="text-sm text-rose-600">{error || "Could not load the dashboard."}</p>;
  const max = Math.max(1, ...data.week.map((day) => day.present));
  const names = new Map(data.staff.map((person) => [person.id, person.fullName]));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Dashboard</h1>
        <p className="text-sm text-slate-500">Today’s field team, attendance, and open work.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(([key, label]) => (
          <div key={key} className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold">{data.stats[key]}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold">Attendance, last 7 days</h2>
          <div className="mt-4 flex h-40 items-end gap-2">
            {data.week.map((day) => (
              <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-28 w-full items-end rounded-lg bg-slate-50">
                  <div
                    className="w-full rounded-lg bg-[#6d4aff]"
                    style={{ height: `${Math.max(8, (day.present / max) * 100)}%` }}
                  />
                </div>
                <span className="text-[11px] text-slate-500">{formatDate(day.date).slice(0, 6)}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold">This month</h2>
          <dl className="mt-3 space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Working hours</dt><dd className="font-semibold">{data.stats.monthHours}h</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Late arrivals today</dt><dd className="font-semibold">{data.stats.late}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Open tasks</dt><dd className="font-semibold">{data.stats.tasksOpen}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Completed tasks</dt><dd className="font-semibold">{data.stats.tasksDone}</dd></div>
          </dl>
        </section>
      </div>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <h2 className="px-4 py-3 text-sm font-semibold">Today’s check-ins</h2>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-2 font-medium">Employee</th>
              <th className="px-4 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {data.staff
              .filter((person) => person.role === "employee")
              .map((person) => {
                const personRows = data.attendance.filter((item) => item.userId === person.id && item.workDate === data.week.at(-1)?.date);
                const row = personRows.find((item) => item.checkIn && !item.checkOut) ?? personRows[0];
                const status = !row?.checkIn ? "Absent" : row.checkOut ? "Checked out" : "On shift";
                return (
                  <tr key={person.id} className="border-t border-slate-100">
                    <td className="px-4 py-2">{names.get(person.id)}</td>
                    <td className="px-4 py-2">{status}{row?.late ? " · Late" : ""}</td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
