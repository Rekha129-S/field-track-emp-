"use client";

import { Card, PageTitle } from "@/components/ui";
import { usePortal } from "@/context/PortalContext";
import { downloadCsv } from "@/lib/download";
import { formatDate, formatMinutes, formatTime, todayKey } from "@/lib/format";
import { CalendarDays, Download } from "lucide-react";
import { useMemo, useState } from "react";

export default function HistoryPage() {
  const { data } = usePortal();
  const thisMonth = todayKey().slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const months = useMemo(() => {
    const recordedMonths = (data?.attendance ?? []).map((row) => row.workDate.slice(0, 7));
    const firstYear = Math.min(Number(thisMonth.slice(0, 4)), ...recordedMonths.map((key) => Number(key.slice(0, 4))));
    const [currentYear, currentMonth] = thisMonth.split("-").map(Number);
    const firstMonth = firstYear * 12;
    const lastMonth = currentYear * 12 + currentMonth - 1;
    return Array.from({ length: lastMonth - firstMonth + 1 }, (_, index) => {
      const monthNumber = lastMonth - index;
      return `${Math.floor(monthNumber / 12)}-${String((monthNumber % 12) + 1).padStart(2, "0")}`;
    });
  }, [data, thisMonth]);
  if (!data) return null;
  const rows = [
    ...(month === "all" ? data.attendance : data.attendance.filter((row) => row.workDate.startsWith(month))),
  ].sort(
    (a, b) => b.workDate.localeCompare(a.workDate) || (b.checkIn ?? "").localeCompare(a.checkIn ?? ""),
  );
  const total = rows.reduce((sum, row) => sum + (row.workMinutes ?? 0), 0);
  const calendarMonth = month === "all" ? thisMonth : month;
  const [yearText, monthText] = calendarMonth.split("-");
  const year = Number(yearText);
  const monthIndex = Number(monthText) - 1;
  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const presentDates = new Set(data.attendance.filter((row) => row.checkIn).map((row) => row.workDate));
  const approvedLeaves = data.leaves.filter((leave) => leave.status === "approved");
  const today = todayKey();
  const calendarDays = Array.from({ length: daysInMonth }, (_, index) => {
    const day = index + 1;
    const date = `${calendarMonth}-${String(day).padStart(2, "0")}`;
    const weekday = new Date(year, monthIndex, day).getDay();
    const isLeave = approvedLeaves.some((leave) => leave.startDate <= date && leave.endDate >= date);
    const status = presentDates.has(date)
      ? "present"
      : date > today || weekday === 0 || weekday === 6 || isLeave
        ? "blank"
        : "absent";
    return { day, date, status };
  });
  const presentDays = calendarDays.filter((day) => day.status === "present").length;
  const absentDays = calendarDays.filter((day) => day.status === "absent").length;
  const sessionOrder = new Map<string, number>();
  const sessionCounts = new Map<string, number>();
  const chronologicalRows = [...rows].sort(
    (a, b) => a.workDate.localeCompare(b.workDate) || (a.checkIn ?? "").localeCompare(b.checkIn ?? ""),
  );
  for (const row of chronologicalRows) {
    const number = (sessionCounts.get(row.workDate) ?? 0) + 1;
    sessionCounts.set(row.workDate, number);
    sessionOrder.set(row.id, number);
  }
  const monthLabel = new Date(year, monthIndex, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });

  function downloadHistory() {
    downloadCsv(`fieldtrack-attendance-${month === "all" ? "all-time" : month}.csv`, [
      ["Date", "Shift", "Check in", "Check out", "Hours", "Check-in latitude", "Check-in longitude", "Checkout photos"],
      ...rows.map((row) => [
        row.workDate,
        sessionOrder.get(row.id) ?? 1,
        row.checkIn ? formatTime(row.checkIn) : "",
        row.checkOut ? formatTime(row.checkOut) : "Pending",
        formatMinutes(row.workMinutes),
        row.checkInLat ?? "",
        row.checkInLng ?? "",
        row.checkoutPhotos?.join(" | ") ?? "",
      ]),
    ]);
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <PageTitle title="Attendance History" subtitle={`${rows.length} shifts · ${formatMinutes(total)} logged`} />
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-sm">
            <span className="mb-1 block font-medium text-slate-500">Month</span>
            <select value={month} onChange={(event) => setMonth(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2">
              <option value="all">All months</option>
              {months.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
          <button type="button" onClick={downloadHistory} disabled={rows.length === 0} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">
            <Download size={16} /> Download CSV
          </button>
        </div>
      </div>
      <Card className="mb-4">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <CalendarDays size={18} className="text-emerald-700" />
              <h3 className="font-semibold text-ink">Monthly attendance</h3>
            </div>
            <p className="mt-1 text-sm text-slate-500">{monthLabel} · weekends and approved leave stay unmarked</p>
          </div>
          <div className="flex gap-3 text-xs font-medium">
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-emerald-500" />Present {presentDays}</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-rose-500" />Absent {absentDays}</span>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
            <span key={day} className="py-1 text-[11px] font-semibold text-slate-400">{day}</span>
          ))}
          {Array.from({ length: firstWeekday }, (_, index) => <span key={`empty-${index}`} />)}
          {calendarDays.map(({ day, date, status }) => (
            <span
              key={date}
              aria-label={`${date}: ${status === "blank" ? "weekend, approved leave, or future date" : status}`}
              title={`${date} · ${status === "blank" ? "weekend, approved leave, or future date" : status}`}
              className={`flex aspect-square flex-col items-center justify-center gap-0.5 rounded-xl text-sm font-semibold ${
                status === "blank" ? "text-slate-400" : "text-ink"
              }`}
            >
              {day}
              {status !== "blank" ? (
                <i className={`h-1.5 w-1.5 rounded-full ${status === "present" ? "bg-emerald-500" : "bg-rose-500"}`} />
              ) : null}
            </span>
          ))}
        </div>
      </Card>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-slate-500">
            <tr>
              <th className="pb-3 font-medium">Date</th>
              <th className="pb-3 font-medium">Check in</th>
              <th className="pb-3 font-medium">Check out</th>
              <th className="pb-3 font-medium">Hours</th>
              <th className="pb-3 font-medium">Check-in pin</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-6 text-slate-500">No attendance yet. Check in to start a record.</td>
              </tr>
            ) : null}
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-slate-100 hover:bg-slate-50/80">
                <td className="py-3 font-medium">
                  {formatDate(row.workDate)}
                  {sessionCounts.get(row.workDate)! > 1 ? (
                    <span className="ml-1 text-xs text-slate-400">· Shift {sessionOrder.get(row.id)}</span>
                  ) : null}
                </td>
                <td className="py-3">{formatTime(row.checkIn)}</td>
                <td className="py-3">{row.checkOut ? formatTime(row.checkOut) : "Pending"}</td>
                <td className="py-3">{formatMinutes(row.workMinutes)}</td>
                <td className="py-3 text-slate-500">
                  {row.checkInLat != null && row.checkInLng != null ? `${row.checkInLat.toFixed(4)}, ${row.checkInLng.toFixed(4)}` : "--"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
