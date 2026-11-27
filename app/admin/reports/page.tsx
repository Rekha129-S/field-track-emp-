"use client";

import { useAdmin } from "@/components/admin/AdminContext";
import { formatDate, formatMinutes, formatTime } from "@/lib/format";

function download(filename: string, rows: string[][]) {
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const { data, error, loading } = useAdmin();
  if (loading) return <p className="text-sm text-slate-500">Loading reports…</p>;
  if (!data) return <p className="text-sm text-rose-600">{error}</p>;
  const names = new Map(data.staff.map((person) => [person.id, person.fullName]));

  function exportAttendance() {
    download("attendance.csv", [
      ["Employee", "Date", "Check in", "Check out", "Hours", "Late"],
      ...data!.attendance.map((row) => [
        names.get(row.userId) || "",
        row.workDate,
        formatTime(row.checkIn),
        formatTime(row.checkOut),
        formatMinutes(row.workMinutes),
        row.late ? "Yes" : "No",
      ]),
    ]);
  }

  function exportTasks() {
    download("tasks.csv", [
      ["Employee", "Task", "Priority", "Status", "Due"],
      ...data!.tasks.map((task) => [names.get(task.userId) || "", task.title, task.priority, task.status, task.dueDate]),
    ]);
  }

  function exportLocations() {
    download("locations.csv", [
      ["Employee", "Address", "Latitude", "Longitude", "Shared at"],
      ...data!.locations.map((ping) => [names.get(ping.userId) || "", ping.address, String(ping.lat), String(ping.lng), ping.sharedAt]),
    ]);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Reports</h1>
          <p className="text-sm text-slate-500">Download a spreadsheet or print this page as a PDF.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportAttendance} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium">Attendance Excel</button>
          <button onClick={exportLocations} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium">Locations Excel</button>
          <button onClick={exportTasks} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium">Tasks Excel</button>
          <button onClick={() => window.print()} className="rounded-xl bg-[#6d4aff] px-3 py-2 text-sm font-semibold text-white">Print PDF</button>
        </div>
      </div>
      <section className="grid gap-3 sm:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-sm text-slate-500">Hours this month</p><p className="text-2xl font-semibold">{data.stats.monthHours}h</p></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-sm text-slate-500">Attendance rows</p><p className="text-2xl font-semibold">{data.attendance.length}</p></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-sm text-slate-500">Tasks completed</p><p className="text-2xl font-semibold">{data.stats.tasksDone}</p></article>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold">Work reports</h2>
        <ul className="mt-3 space-y-3">
          {data.reports.map((report) => (
            <li key={report.id}>
              <p className="text-sm font-medium">{names.get(report.userId)} · {report.title}</p>
              <p className="text-sm text-slate-500">{report.summary}</p>
              <p className="text-xs text-slate-400">{formatDate(report.createdAt)}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
