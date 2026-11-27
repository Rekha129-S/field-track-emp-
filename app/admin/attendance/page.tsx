"use client";

import { useAdmin } from "@/components/admin/AdminContext";
import { formatDate, formatMinutes, formatTime } from "@/lib/format";
import { useState } from "react";

export default function AttendancePage() {
  const { data, error, loading, save } = useAdmin();
  const [day, setDay] = useState("");
  if (loading) return <p className="text-sm text-slate-500">Loading attendance…</p>;
  if (!data) return <p className="text-sm text-rose-600">{error}</p>;
  const names = new Map(data.staff.map((person) => [person.id, person.fullName]));
  const rows = data.attendance
    .filter((row) => !day || row.workDate === day)
    .sort((a, b) => b.workDate.localeCompare(a.workDate));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Attendance</h1>
          <p className="text-sm text-slate-500">Check-in, check-out, working hours, and late arrivals after {data.settings.lateAfter}.</p>
        </div>
        <input type="date" value={day} onChange={(event) => setDay(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" />
      </div>
      <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-2 font-medium">Employee</th>
              <th className="px-4 py-2 font-medium">Date</th>
              <th className="px-4 py-2 font-medium">In</th>
              <th className="px-4 py-2 font-medium">Out</th>
              <th className="px-4 py-2 font-medium">Hours</th>
              <th className="px-4 py-2 font-medium">Late</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-slate-100">
                <td className="px-4 py-2">{names.get(row.userId)}</td>
                <td className="px-4 py-2">{formatDate(row.workDate)}</td>
                <td className="px-4 py-2">{formatTime(row.checkIn)}</td>
                <td className="px-4 py-2">{formatTime(row.checkOut)}</td>
                <td className="px-4 py-2">{formatMinutes(row.workMinutes)}</td>
                <td className="px-4 py-2">{row.late ? "Late" : "On time"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white">
        <h2 className="px-4 py-3 text-sm font-semibold">Leave requests</h2>
        <div className="divide-y divide-slate-100">
          {data.leaves.map((leave) => (
            <div key={leave.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <p className="font-medium">{names.get(leave.userId)} · {leave.type}</p>
                <p className="text-slate-500">{formatDate(leave.startDate)} – {formatDate(leave.endDate)} · {leave.reason}</p>
              </div>
              {leave.status === "pending" ? (
                <div className="flex gap-2">
                  <button onClick={() => save({ action: "review-leave", id: leave.id, leaveStatus: "approved" })} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-white">Approve</button>
                  <button onClick={() => save({ action: "review-leave", id: leave.id, leaveStatus: "rejected" })} className="rounded-lg bg-rose-600 px-3 py-1.5 text-white">Reject</button>
                </div>
              ) : (
                <span className="text-slate-500">{leave.status}</span>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
