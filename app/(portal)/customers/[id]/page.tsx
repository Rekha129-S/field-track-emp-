"use client";

import { DistributorForm } from "@/components/DistributorForm";
import { Portrait } from "@/components/Portrait";
import { AreaField, Card, PageTitle, PrimaryButton, SelectField, TextField } from "@/components/ui";
import { usePortal } from "@/context/PortalContext";
import { formatDate, formatDateTime, formatMinutes, formatTime, todayKey } from "@/lib/format";
import { ArrowLeft, Pencil, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

const EMPTY_ORDER = { itemName: "", quantity: "1", unit: "pieces", notes: "" };

export default function DistributorDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const { data, today, pending, updateDistributor, startVisit, createAdHocOrder } = usePortal();
  const [editing, setEditing] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [order, setOrder] = useState(EMPTY_ORDER);
  const [orderError, setOrderError] = useState("");

  useEffect(() => setEditing(searchParams.get("edit") === "1"), [searchParams]);
  if (!data) return null;
  const distributor = data.distributors.find((item) => item.id === id);
  if (!distributor) {
    return (
      <Card>
        <p className="font-semibold text-ink">Distributor not found</p>
        <Link href="/customers" className="mt-3 inline-block text-sm font-semibold text-emerald-700">Back to customers</Link>
      </Card>
    );
  }

  const attendance = data.attendance.find((row) => row.workDate === todayKey() && row.isDailyRecord) ?? today;
  const todayVisits = data.visits.filter((visit) => visit.attendanceId === attendance?.id);
  const activeVisit = todayVisits.find((visit) => !visit.checkOut);
  const visit = data.visits.find((item) => item.distributorId === distributor.id && !item.checkOut);
  const completedVisit = data.visits.find((item) => item.distributorId === distributor.id && item.checkOut);
  const visitAllowed = Boolean(
    attendance?.status === "present" &&
    attendance.checkIn &&
    !attendance.checkOut &&
    !activeVisit &&
    todayVisits.length < 5 &&
    !todayVisits.some((item) => item.distributorId === distributor.id)
  );
  const canOrder = Boolean(
    visit &&
    visit.attendanceId === attendance?.id &&
    attendance.status === "present" &&
    !attendance.checkOut
  );

  async function submitOrder(event: FormEvent) {
    event.preventDefault();
    setOrderError("");
    const saved = await createAdHocOrder({
      distributorId: id,
      itemName: order.itemName,
      quantity: Number(order.quantity),
      unit: order.unit,
      notes: order.notes,
    });
    if (saved) {
      setOrder(EMPTY_ORDER);
      setOrderOpen(false);
    } else {
      setOrderError("Could not submit the order. Make sure this distributor has an active visit.");
    }
  }

  return (
    <div>
      <Link href="/customers" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-ink">
        <ArrowLeft size={15} /> Customers
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageTitle title={distributor.name} subtitle={`Distributor ID ${distributor.code}`} />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setEditing((value) => !value)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700">
            <Pencil size={15} /> {editing ? "View Details" : "Edit"}
          </button>
          <PrimaryButton type="button" onClick={() => void startVisit(distributor.id)} disabled={pending !== null || !visitAllowed}>
            {visit ? "Visit in progress" : "Check In"}
          </PrimaryButton>
          <button
            type="button"
            onClick={() => setOrderOpen((value) => !value)}
            disabled={!canOrder}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-3 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            title={!canOrder ? "Start this distributor's visit before placing an order." : undefined}
          >
            <ShoppingBag size={15} /> Ad-hoc Order
          </button>
        </div>
      </div>

      {editing ? (
        <Card>
          <h3 className="mb-4 font-semibold text-ink">Edit distributor details</h3>
          <DistributorForm
            key={distributor.id}
            initial={distributor}
            pending={pending === "distributor"}
            onSave={(input) => updateDistributor(distributor.id, input)}
            onCancel={() => setEditing(false)}
          />
        </Card>
      ) : (
        <Card>
          <div className="flex flex-wrap items-start gap-4">
            <Portrait name={distributor.name} src={distributor.profileImage} className="h-20 w-20" />
            <div className="min-w-[220px] flex-1">
              <dl className="grid gap-3 sm:grid-cols-2">
                <Info label="Mobile" value={distributor.mobile} />
                <Info label="Landline" value={distributor.landline || "--"} />
                <Info label="Address" value={distributor.address} />
                <Info label="City" value={distributor.city} />
                <Info label="Email" value={distributor.email || "--"} />
                <Info label="Last visited" value={distributor.lastVisitedAt ? formatDateTime(distributor.lastVisitedAt) : "Never"} />
              </dl>
              {distributor.additionalInfo ? <p className="mt-4 whitespace-pre-line text-sm text-slate-600">{distributor.additionalInfo}</p> : null}
            </div>
          </div>
        </Card>
      )}

      {orderOpen && canOrder ? (
        <Card className="mt-4">
          <h3 className="mb-3 font-semibold text-ink">Ad-hoc order · {distributor.name}</h3>
          <form onSubmit={(event) => void submitOrder(event)} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <TextField label="Product / item" value={order.itemName} onChange={(event) => setOrder((current) => ({ ...current, itemName: event.target.value }))} required maxLength={160} />
              <TextField label="Quantity" type="number" min="0.001" step="0.001" value={order.quantity} onChange={(event) => setOrder((current) => ({ ...current, quantity: event.target.value }))} required />
              <SelectField label="Unit" value={order.unit} onChange={(event) => setOrder((current) => ({ ...current, unit: event.target.value }))}>
                <option value="pieces">Pieces</option>
                <option value="cartons">Cartons</option>
                <option value="kg">Kilograms</option>
                <option value="litres">Litres</option>
                <option value="units">Units</option>
              </SelectField>
            </div>
            <AreaField label="Order notes" value={order.notes} onChange={(event) => setOrder((current) => ({ ...current, notes: event.target.value }))} maxLength={1000} />
            {orderError ? <p role="alert" className="text-sm text-rose-700">{orderError}</p> : null}
            <PrimaryButton type="submit" disabled={pending !== null}>{pending === "ad-hoc-order" ? "Submitting…" : "Submit Order"}</PrimaryButton>
          </form>
        </Card>
      ) : null}

      {!canOrder ? <p className="mt-3 text-xs text-slate-500">Start this distributor&apos;s customer visit before submitting an ad-hoc order.</p> : null}

      <Card className="mt-4">
        <h3 className="font-semibold text-ink">Visit history</h3>
        <div className="mt-2 divide-y divide-slate-100">
          {data.visits.filter((item) => item.distributorId === distributor.id).length === 0 ? (
            <p className="py-3 text-sm text-slate-500">No visits recorded yet.</p>
          ) : data.visits.filter((item) => item.distributorId === distributor.id).map((item) => (
            <div key={item.id} className="grid gap-1 py-3 text-sm sm:grid-cols-2">
              <p className="font-medium text-ink">{formatDate(item.checkIn)} · {formatTime(item.checkIn)} – {formatTime(item.checkOut)}</p>
              <p className="text-slate-500">{item.checkOut ? formatMinutes(item.durationMinutes) : "Visit in progress"}{item.feedback ? ` · ${item.feedback}` : ""}</p>
              {item.remarks ? <p className="whitespace-pre-line text-slate-600 sm:col-span-2">{item.remarks}</p> : null}
              {item.revisitDate ? <p className="text-slate-500 sm:col-span-2">Revisit {formatDate(item.revisitDate)} at {item.meetingTime}</p> : null}
            </div>
          ))}
        </div>
      </Card>

      {completedVisit ? (
        <Card className="mt-4">
          <h3 className="font-semibold text-ink">Latest visit</h3>
          <p className="mt-2 text-sm text-slate-600">{formatDateTime(completedVisit.checkOut ?? completedVisit.checkIn)}</p>
        </Card>
      ) : null}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-ink">{value}</dd>
    </div>
  );
}
