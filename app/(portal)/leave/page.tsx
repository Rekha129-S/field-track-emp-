"use client";

import { AreaField, Card, PageTitle, PrimaryButton, SelectField, StatusPill, TextField } from "@/components/ui";
import { LEAVE_TYPES } from "@/lib/constants";
import { usePortal } from "@/context/PortalContext";
import { addDays, formatDate } from "@/lib/format";
import { FormEvent, useState } from "react";

export default function LeavePage() {
  const { data, pending, createLeave, cancelLeave } = usePortal();
  const [type, setType] = useState<string>(LEAVE_TYPES[0]);
  const [startDate, setStartDate] = useState(addDays(1));
  const [endDate, setEndDate] = useState(addDays(2));
  const [reason, setReason] = useState("");
  if (!data) return null;

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void createLeave({ type, startDate, endDate, reason }).then((saved) => {
      if (saved) setReason("");
    });
  }

  return (
    <div>
      <PageTitle title="Leave Requests" subtitle="Send a request to your manager. Pending requests can be cancelled." />
      <Card>
        <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-3">
          <SelectField label="Type" value={type} onChange={(event) => setType(event.target.value)}>
            {LEAVE_TYPES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </SelectField>
          <TextField label="Start" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required />
          <TextField label="End" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} required />
          <div className="md:col-span-3">
            <AreaField label="Reason" value={reason} onChange={(event) => setReason(event.target.value)} required />
          </div>
          <PrimaryButton type="submit" disabled={pending !== null}>
            {pending === "leave" ? "Sending…" : "Request leave"}
          </PrimaryButton>
        </form>
      </Card>
      <div className="mt-4 space-y-3">
        {data.leaves.length === 0 ? <Card><p className="text-sm text-slate-500">No leave requests yet.</p></Card> : null}
        {data.leaves.map((leave) => (
          <Card key={leave.id} className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-ink">{leave.type} leave</h3>
                <StatusPill status={leave.status} />
              </div>
              <p className="mt-1 text-sm text-slate-500">
                {formatDate(leave.startDate)} – {formatDate(leave.endDate)}
              </p>
              <p className="mt-1 text-sm text-slate-600">{leave.reason}</p>
            </div>
            {leave.status === "pending" ? (
              <button type="button" className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold" onClick={() => void cancelLeave(leave.id)} disabled={pending !== null}>
                Cancel
              </button>
            ) : null}
          </Card>
        ))}
      </div>
    </div>
  );
}
