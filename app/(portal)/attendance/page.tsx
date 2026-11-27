"use client";

import { Card, GhostButton, PageTitle, PrimaryButton, SelectField, AreaField } from "@/components/ui";
import { CheckInButton } from "@/components/CheckInButton";
import { CheckoutButton } from "@/components/CheckoutButton";
import { usePortal } from "@/context/PortalContext";
import { formatDate, formatMinutes, formatTime, todayKey } from "@/lib/format";
import type { AttendanceInput, AttendanceStatus } from "@/lib/types";
import { useEffect, useState } from "react";

const INITIAL_DETAILS: AttendanceInput = {
  workType: "field_work",
  workingArea: "city",
  travelMode: "private",
  remarks: "",
};

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: "Present",
  leave: "Leave",
  weekly_off: "Weekly Off",
};

export default function AttendancePage() {
  const { data, today, pending, markAttendance, resetToday } = usePortal();
  const [status, setStatus] = useState<AttendanceStatus>("present");
  const [details, setDetails] = useState(INITIAL_DETAILS);
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  if (!data) return null;

  const day = data.attendance.find((row) => row.workDate === todayKey() && row.isDailyRecord) ?? today;
  const onShift = Boolean(day?.status === "present" && day.checkIn && !day.checkOut);
  const checkedOut = Boolean(day?.checkOut);
  const activeVisit = data.visits.find((visit) => visit.attendanceId === day?.id && !visit.checkOut);
  const alreadyMarked = Boolean(day?.isDailyRecord);
  const displayStatus = day?.status ?? (day?.checkIn ? "present" : null);
  const isPending = pending === "mark-attendance";

  return (
    <div>
      <PageTitle title="Employee Attendance" subtitle="One daily attendance record, with customer visits and expenses linked to it." />
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <div className="grid gap-3 sm:grid-cols-3">
            <Info label="Employee" value={data.profile.fullName} />
            <Info label="Date" value={formatDate(todayKey())} />
            <Info label="Current time" value={formatTime(new Date(clock).toISOString())} />
          </div>

          {!alreadyMarked ? (
            <div className="mt-5 space-y-4">
              <SelectField
                label="Attendance status"
                value={status}
                onChange={(event) => setStatus(event.target.value as AttendanceStatus)}
              >
                <option value="present">Present</option>
                <option value="leave">Leave</option>
                <option value="weekly_off">Weekly Off</option>
              </SelectField>
              <div className="grid gap-3 sm:grid-cols-3">
                <SelectField
                  label="Work type"
                  value={details.workType}
                  onChange={(event) => setDetails((current) => ({ ...current, workType: event.target.value as AttendanceInput["workType"] }))}
                >
                  <option value="field_work">Field Work</option>
                  <option value="office_sitting">Office Sitting</option>
                  <option value="both">Both</option>
                </SelectField>
                <SelectField
                  label="Working area"
                  value={details.workingArea}
                  onChange={(event) => setDetails((current) => ({ ...current, workingArea: event.target.value as AttendanceInput["workingArea"] }))}
                >
                  <option value="city">City</option>
                  <option value="ex_city">Ex-City</option>
                  <option value="tour">Tour</option>
                </SelectField>
                <SelectField
                  label="Travelling mode"
                  value={details.travelMode}
                  onChange={(event) => setDetails((current) => ({ ...current, travelMode: event.target.value as AttendanceInput["travelMode"] }))}
                >
                  <option value="private">Private</option>
                  <option value="public">Public</option>
                </SelectField>
              </div>
              <AreaField
                label="Day remarks"
                value={details.remarks}
                onChange={(event) => setDetails((current) => ({ ...current, remarks: event.target.value }))}
                placeholder="Add notes for today's attendance."
              />
              <div className="flex flex-wrap gap-3">
                {status === "present" ? (
                  <CheckInButton
                    attendanceInput={details}
                    disabled={pending !== null}
                    className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {pending === "check-in" ? "Marking attendance…" : "Mark Present & Check In"}
                  </CheckInButton>
                ) : (
                  <PrimaryButton
                    type="button"
                    onClick={() => void markAttendance(status, details)}
                    disabled={pending !== null}
                  >
                    {isPending ? "Saving…" : `Mark ${STATUS_LABELS[status]}`}
                  </PrimaryButton>
                )}
              </div>
              {status === "present" ? (
                <p className="text-xs text-slate-500">A live front-camera selfie and location permission are required for Present check-in.</p>
              ) : null}
            </div>
          ) : (
            <>
              <dl className="mt-5 grid gap-3 sm:grid-cols-3">
                <Info label="Status" value={displayStatus ? STATUS_LABELS[displayStatus] : "Not marked"} />
                <Info label="Morning check-in" value={formatTime(day?.checkIn)} />
                <Info label="Attendance check-out" value={day?.checkOut ? formatTime(day.checkOut) : onShift ? "On shift" : "--"} />
                <Info label="Work type" value={workTypeLabel(day?.workType)} />
                <Info label="Working area" value={areaLabel(day?.workingArea)} />
                <Info label="Travelling mode" value={day?.travelMode === "public" ? "Public" : day?.travelMode === "private" ? "Private" : "--"} />
                <Info label="Working hours" value={formatMinutes(day?.workMinutes)} />
              </dl>
              {day?.remarks ? <p className="mt-3 whitespace-pre-line text-sm text-slate-600">Day remarks: {day.remarks}</p> : null}
              <div className="mt-5 flex flex-wrap gap-3">
                <CheckoutButton
                  disabled={!onShift || pending !== null || Boolean(activeVisit)}
                  className="rounded-xl bg-[#ff5a5f] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {activeVisit ? "Check out of customer visit first" : pending === "check-out" ? "Checking out…" : "End-of-day Check Out"}
                </CheckoutButton>
                {data.mode === "demo" ? (
                  <GhostButton type="button" onClick={() => void resetToday()} disabled={pending !== null || !day?.isDailyRecord}>
                    Reset today&apos;s demo attendance
                  </GhostButton>
                ) : null}
              </div>
              {activeVisit ? (
                <p className="mt-3 text-sm text-amber-700">Finish the active visit with {activeVisit.distributorName} before checking out.</p>
              ) : null}
            </>
          )}
        </Card>

        <Card>
          <h3 className="font-semibold text-ink">Recent attendance</h3>
          <ul className="mt-3 divide-y divide-slate-100">
            {data.attendance.slice(0, 8).map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span>
                  {formatDate(row.workDate)}
                  {row.isDailyRecord && row.status && row.status !== "present" ? (
                    <span className="ml-2 text-xs text-slate-500">{STATUS_LABELS[row.status]}</span>
                  ) : null}
                </span>
                <span className="text-right text-slate-500">
                  {row.checkIn ? `${formatTime(row.checkIn)} – ${formatTime(row.checkOut)}` : STATUS_LABELS[row.status ?? "present"]}
                  {row.workMinutes != null ? ` · ${formatMinutes(row.workMinutes)}` : ""}
                </span>
              </li>
            ))}
            {data.attendance.length === 0 ? <li className="py-3 text-sm text-slate-500">No attendance records yet.</li> : null}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-semibold text-ink">{value}</dd>
    </div>
  );
}

function workTypeLabel(value: AttendanceInput["workType"] | null | undefined) {
  if (value === "field_work") return "Field Work";
  if (value === "office_sitting") return "Office Sitting";
  if (value === "both") return "Both";
  return "--";
}

function areaLabel(value: AttendanceInput["workingArea"] | null | undefined) {
  if (value === "city") return "City";
  if (value === "ex_city") return "Ex-City";
  if (value === "tour") return "Tour";
  return "--";
}
