"use client";

import { Card, PageTitle } from "@/components/ui";
import { usePortal } from "@/context/PortalContext";
import { dailyAttendanceReports } from "@/lib/attendance-report";
import { formatDate, formatMinutes, formatTime } from "@/lib/format";
import type { AttendanceStatus } from "@/lib/types";

const STATUS: Record<AttendanceStatus, string> = {
  present: "Present",
  leave: "Leave",
  weekly_off: "Weekly Off",
};

const money = (value: number) => value.toLocaleString("en-IN", { style: "currency", currency: "INR" });

export default function DailyReportsPage() {
  const { data } = usePortal();
  if (!data) return null;
  const reports = dailyAttendanceReports(data);

  return (
    <div>
      <PageTitle title="Daily Attendance Reports" subtitle="Each report combines one attendance record with its customer visits and expenses. View today’s and previous workdays." />
      {reports.length === 0 ? (
        <Card><p className="font-semibold text-ink">No daily attendance reports yet</p><p className="mt-1 text-sm text-slate-500">Mark your attendance to create today&apos;s report.</p></Card>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => {
            const attendance = report.attendance;
            const status = attendance.status ?? (attendance.checkIn ? "present" : "leave");
            return (
              <Card key={attendance.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-ink">{formatDate(attendance.workDate)}</h3>
                    <p className="mt-1 text-sm text-slate-500">{data.profile.fullName} · {data.profile.employeeCode} · {data.profile.designation}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status === "present" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-700"}`}>{STATUS[status]}</span>
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  <Summary label="Morning check-in" value={formatTime(attendance.checkIn)} />
                  <Summary label="Attendance check-out" value={formatTime(attendance.checkOut)} />
                  <Summary label="Work type" value={label(attendance.workType)} />
                  <Summary label="Working area" value={areaLabel(attendance.workingArea)} />
                  <Summary label="Travelling mode" value={label(attendance.travelMode)} />
                  <Summary label="Total working hours" value={formatMinutes(report.workingMinutes)} />
                  <Summary label="Visits completed / pending" value={`${report.completedVisits} / ${report.pendingVisits}`} />
                  <Summary label="Visit slots remaining" value={`${report.remainingVisitSlots} of 5`} />
                  <Summary label="Total kilometres" value={`${report.totalKilometers.toLocaleString("en-IN")} km`} />
                  <Summary label="Travel expenses" value={money(report.travelExpenses)} />
                  <Summary label="All expenses" value={money(report.totalExpenses)} />
                </div>
                {attendance.remarks ? <p className="mt-3 whitespace-pre-line text-sm text-slate-600"><span className="font-semibold">Day remarks:</span> {attendance.remarks}</p> : null}

                <section className="mt-5">
                  <h4 className="font-semibold text-ink">Customer visits ({report.visits.length}/5)</h4>
                  {report.visits.length === 0 ? <p className="mt-2 text-sm text-slate-500">No customer visits recorded.</p> : null}
                  <div className="mt-2 divide-y divide-slate-100">
                    {report.visits.map((visit, index) => (
                      <article key={visit.id} className="grid gap-2 py-3 sm:grid-cols-[40px_1fr_auto]">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">{index + 1}</span>
                        <div>
                          <p className="font-semibold text-ink">{visit.distributorName}</p>
                          <p className="mt-1 text-sm text-slate-500">{formatTime(visit.checkIn)} – {formatTime(visit.checkOut)} · {visit.checkOut ? formatMinutes(visit.durationMinutes) : "Pending checkout"}</p>
                          <p className="text-xs text-slate-400">Check-in location: {coordinates(visit.checkInLat, visit.checkInLng)} · Check-out location: {coordinates(visit.checkOutLat, visit.checkOutLng)}</p>
                          {visit.remarks ? <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{visit.remarks}</p> : null}
                          {visit.feedback ? <p className="mt-1 text-xs capitalize text-slate-500">Feedback: {visit.feedback}</p> : null}
                          {visit.revisitDate ? <p className="mt-1 text-xs text-slate-500">Revisit {formatDate(visit.revisitDate)} at {visit.meetingTime}</p> : null}
                        </div>
                        <span className={`self-start rounded-full px-2.5 py-1 text-xs font-semibold ${visit.checkOut ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{visit.checkOut ? "Complete" : "Pending"}</span>
                      </article>
                    ))}
                  </div>
                </section>

                <section className="mt-5">
                  <h4 className="font-semibold text-ink">Expenses ({report.expenses.length})</h4>
                  {report.expenses.length === 0 ? <p className="mt-2 text-sm text-slate-500">No expenses recorded.</p> : null}
                  <ul className="mt-2 divide-y divide-slate-100">
                    {report.expenses.map((expense) => (
                      <li key={expense.id} className="flex flex-wrap items-start justify-between gap-2 py-2 text-sm">
                        <div>
                          <p className="font-medium capitalize text-ink">{expense.category} · {expense.description}</p>
                          {expense.category === "travel" ? <p className="text-xs text-slate-500">{expense.startLocation} → {expense.destination} · {expense.kilometers} km × {money(expense.ratePerKm)}/km · {expense.travelMode}</p> : null}
                          {expense.receiptUrl ? <a href={expense.receiptUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-emerald-700">{expense.receiptName || "View receipt"}</a> : null}
                        </div>
                        <span className="font-semibold text-ink">{money(expense.amount)}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-sm font-semibold text-ink">{value}</p></div>;
}

function label(value: string | null | undefined) {
  if (!value) return "--";
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function areaLabel(value: string | null | undefined) {
  if (value === "ex_city") return "Ex-City";
  return label(value);
}

function coordinates(lat: number | null, lng: number | null) {
  return lat == null || lng == null ? "Not shared" : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}
