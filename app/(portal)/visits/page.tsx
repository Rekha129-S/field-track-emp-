"use client";

import { AreaField, Card, PageTitle, PrimaryButton, SelectField, TextField } from "@/components/ui";
import { usePortal } from "@/context/PortalContext";
import { formatDate, formatMinutes, formatTime, todayKey } from "@/lib/format";
import type { VisitFeedback } from "@/lib/types";
import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";

export default function CustomerVisitsPage() {
  const { data, today, pending, startVisit, checkoutVisit } = usePortal();
  const [distributorId, setDistributorId] = useState("");
  const [remarks, setRemarks] = useState("");
  const [feedback, setFeedback] = useState<VisitFeedback>("good");
  const [revisitDate, setRevisitDate] = useState("");
  const [meetingTime, setMeetingTime] = useState("");
  if (!data) return null;

  const attendance = data.attendance.find((row) => row.workDate === todayKey() && row.isDailyRecord) ?? today;
  const visits = data.visits
    .filter((visit) => visit.attendanceId === attendance?.id)
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const activeVisit = visits.find((visit) => !visit.checkOut);
  const completedVisits = visits.filter((visit) => visit.checkOut).length;
  const remainingSlots = Math.max(0, 5 - visits.length);
  const availableDistributors = useMemo(
    () => data.distributors.filter((item) => !visits.some((visit) => visit.distributorId === item.id)),
    [data.distributors, visits],
  );
  const canStart = Boolean(
    attendance?.status === "present" &&
    attendance.checkIn &&
    !attendance.checkOut &&
    !activeVisit &&
    visits.length < 5
  );

  async function submitCheckout(event: FormEvent) {
    event.preventDefault();
    if (Boolean(revisitDate) !== Boolean(meetingTime)) return;
    await checkoutVisit(activeVisit!.id, {
      remarks,
      feedback,
      revisitDate: revisitDate || null,
      meetingTime: meetingTime || null,
    });
    setRemarks("");
    setFeedback("good");
    setRevisitDate("");
    setMeetingTime("");
  }

  return (
    <div>
      <PageTitle title="Customer Visits" subtitle="Visits are attached to today’s single attendance record. Check out of each customer before starting another." />
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric label="Visits completed" value={`${completedVisits}/5`} />
        <Metric label="Visit slots used" value={`${visits.length}/5`} />
        <Metric label="Remaining visits" value={String(remainingSlots)} />
      </div>

      {!attendance || attendance.status !== "present" || !attendance.checkIn ? (
        <Card className="mt-4">
          <p className="font-semibold text-ink">Mark Present attendance first</p>
          <p className="mt-1 text-sm text-slate-500">Customer visits are available only after the morning attendance check-in.</p>
          <Link href="/attendance" className="mt-3 inline-block text-sm font-semibold text-emerald-700">Go to Attendance</Link>
        </Card>
      ) : null}

      {attendance?.checkOut ? (
        <Card className="mt-4"><p className="text-sm text-slate-600">Attendance is checked out. No more visits can be started today.</p></Card>
      ) : null}

      {activeVisit ? (
        <Card className="mt-4 border border-amber-200">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Active visit</p>
          <h3 className="mt-1 text-lg font-semibold text-ink">{activeVisit.distributorName}</h3>
          <p className="mt-1 text-sm text-slate-500">Checked in {formatTime(activeVisit.checkIn)} · {locationText(activeVisit.checkInLat, activeVisit.checkInLng)}</p>
          <form onSubmit={(event) => void submitCheckout(event)} className="mt-4 space-y-3">
            <AreaField label="Visit remarks" value={remarks} onChange={(event) => setRemarks(event.target.value)} maxLength={1000} placeholder="What was discussed or completed?" />
            <div className="grid gap-3 sm:grid-cols-3">
              <SelectField label="Feedback" value={feedback} onChange={(event) => setFeedback(event.target.value as VisitFeedback)}>
                <option value="good">Good</option>
                <option value="average">Average</option>
                <option value="poor">Poor</option>
              </SelectField>
              <TextField label="Revisit date (optional)" type="date" min={todayKey()} value={revisitDate} onChange={(event) => setRevisitDate(event.target.value)} />
              <TextField label="Meeting time (optional)" type="time" value={meetingTime} onChange={(event) => setMeetingTime(event.target.value)} />
            </div>
            {Boolean(revisitDate) !== Boolean(meetingTime) ? <p role="alert" className="text-sm text-rose-700">Choose both a revisit date and meeting time, or leave both empty.</p> : null}
            <PrimaryButton type="submit" disabled={pending !== null || Boolean(revisitDate) !== Boolean(meetingTime)}>
              {pending === "visit-check-out" ? "Checking out…" : "Check Out of Customer"}
            </PrimaryButton>
          </form>
        </Card>
      ) : null}

      {!activeVisit && canStart && visits.length < 5 ? (
        <Card className="mt-4">
          <h3 className="font-semibold text-ink">Start a customer visit</h3>
          {data.distributors.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">Add a distributor before starting a visit. <Link href="/customers" className="font-semibold text-emerald-700">Manage customers</Link></p>
          ) : availableDistributors.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">You have already visited every available distributor today.</p>
          ) : (
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <div className="min-w-[220px] flex-1">
                <SelectField label="Customer / distributor" value={distributorId} onChange={(event) => setDistributorId(event.target.value)}>
                  <option value="">Select a customer</option>
                  {availableDistributors.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.code}</option>)}
                </SelectField>
              </div>
              <PrimaryButton type="button" onClick={() => void startVisit(distributorId)} disabled={pending !== null || !distributorId}>
                {pending === "visit-check-in" ? "Starting…" : "Check In to Customer"}
              </PrimaryButton>
            </div>
          )}
          <p className="mt-3 text-xs text-slate-500">GPS coordinates are saved when your device permits location access.</p>
        </Card>
      ) : null}

      {visits.length >= 5 ? (
        <Card className="mt-4 border border-rose-200 bg-rose-50"><p className="font-semibold text-rose-800">Daily visit limit reached</p></Card>
      ) : null}

      <Card className="mt-4">
        <h3 className="font-semibold text-ink">Today&apos;s visits</h3>
        {visits.length === 0 ? <p className="mt-2 text-sm text-slate-500">No customer visits yet.</p> : null}
        <div className="mt-2 divide-y divide-slate-100">
          {visits.map((visit, index) => (
            <div key={visit.id} className="grid gap-2 py-3 text-sm sm:grid-cols-[40px_1fr_auto]">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-700">{index + 1}</span>
              <div>
                <Link href={`/customers/${visit.distributorId}`} className="font-semibold text-ink hover:text-emerald-700">{visit.distributorName}</Link>
                <p className="mt-1 text-slate-500">
                  {formatTime(visit.checkIn)} – {formatTime(visit.checkOut)} · {visit.checkOut ? formatMinutes(visit.durationMinutes) : "In progress"}
                </p>
                <p className="text-xs text-slate-400">In: {locationText(visit.checkInLat, visit.checkInLng)} · Out: {locationText(visit.checkOutLat, visit.checkOutLng)}</p>
                {visit.remarks ? <p className="mt-1 whitespace-pre-line text-slate-600">{visit.remarks}</p> : null}
                {visit.feedback ? <p className="mt-1 text-xs capitalize text-slate-500">Feedback: {visit.feedback}</p> : null}
                {visit.revisitDate ? <p className="mt-1 text-xs text-slate-500">Revisit {formatDate(visit.revisitDate)} at {visit.meetingTime}</p> : null}
              </div>
              {visit.checkOut ? <span className="self-start rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">Complete</span> : <span className="self-start rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">Active</span>}
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-4">
        <h3 className="font-semibold text-ink">Ad-hoc orders today</h3>
        {data.adHocOrders.filter((order) => order.attendanceId === attendance?.id).length === 0 ? <p className="mt-2 text-sm text-slate-500">No ad-hoc orders recorded.</p> : null}
        <ul className="mt-2 divide-y divide-slate-100">
          {data.adHocOrders.filter((order) => order.attendanceId === attendance?.id).map((order) => (
            <li key={order.id} className="py-2 text-sm">
              <span className="font-medium text-ink">{order.itemName}</span>
              <span className="ml-2 text-slate-500">{order.quantity} {order.unit}</span>
              <span className="ml-2 text-slate-500">· {data.distributors.find((item) => item.id === order.distributorId)?.name ?? "Customer"}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-bold text-ink">{value}</p>
    </Card>
  );
}

function locationText(lat: number | null, lng: number | null) {
  return lat == null || lng == null ? "Location not shared" : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}
