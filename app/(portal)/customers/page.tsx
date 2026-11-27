"use client";

import { DistributorForm } from "@/components/DistributorForm";
import { Portrait } from "@/components/Portrait";
import { Card, PageTitle, PrimaryButton } from "@/components/ui";
import { usePortal } from "@/context/PortalContext";
import { formatDateTime, todayKey } from "@/lib/format";
import { ArrowUpRight, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

export default function CustomersPage() {
  const { data, today, pending, createDistributor, startVisit } = usePortal();
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const distributors = useMemo(() => {
    const filter = query.trim().toLowerCase();
    return (data?.distributors ?? []).filter((item) =>
      [item.name, item.code, item.mobile, item.city].some((value) => value.toLowerCase().includes(filter)),
    );
  }, [data?.distributors, query]);
  if (!data) return null;

  const dailyAttendance = data.attendance.find((row) => row.workDate === todayKey() && row.isDailyRecord) ?? today;
  const visits = data.visits.filter((visit) => visit.attendanceId === dailyAttendance?.id);
  const activeVisit = visits.find((visit) => !visit.checkOut);
  const canStartVisit = Boolean(
    dailyAttendance?.status === "present" &&
    dailyAttendance.checkIn &&
    !dailyAttendance.checkOut &&
    !activeVisit &&
    visits.length < 5
  );

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageTitle title="Customers & Distributors" subtitle="Manage your own customer records and start visits after marking attendance." />
        <PrimaryButton type="button" onClick={() => setAdding((value) => !value)}>
          <Plus size={16} className="mr-2" /> Add Distributor
        </PrimaryButton>
      </div>

      {adding ? (
        <Card className="mb-4">
          <h3 className="mb-4 font-semibold text-ink">Add a distributor</h3>
          <DistributorForm
            pending={pending === "distributor"}
            onSave={async (input) => {
              const saved = await createDistributor(input);
              if (saved) setAdding(false);
              return saved;
            }}
            onCancel={() => setAdding(false)}
          />
        </Card>
      ) : null}

      <label className="relative mb-4 block max-w-lg">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search name, distributor ID, mobile or city"
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500"
        />
      </label>

      {distributors.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {distributors.map((distributor) => {
            const customerVisits = visits.filter((visit) => visit.distributorId === distributor.id);
            const currentlyVisiting = activeVisit?.distributorId === distributor.id;
            const alreadyVisited = customerVisits.length > 0;
            return (
              <Card key={distributor.id} className="flex flex-col">
                <div className="flex items-center gap-3">
                  <Portrait name={distributor.name} src={distributor.profileImage} className="h-12 w-12" />
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-ink">{distributor.name}</h3>
                    <p className="text-xs text-slate-500">{distributor.code} · {distributor.city}</p>
                  </div>
                </div>
                <dl className="my-4 space-y-1.5 text-sm">
                  <Row label="Mobile" value={distributor.mobile} />
                  <Row label="Address" value={distributor.address} />
                  <Row label="Last visited" value={distributor.lastVisitedAt ? formatDateTime(distributor.lastVisitedAt) : "Never"} />
                </dl>
                <div className="mt-auto flex flex-wrap gap-2">
                  <Link href={`/customers/${distributor.id}`} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                    View Details
                  </Link>
                  <Link href={`/customers/${distributor.id}?edit=1`} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => void startVisit(distributor.id)}
                    disabled={pending !== null || !canStartVisit || alreadyVisited}
                    className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {currentlyVisiting ? "Visit in progress" : "Check In"}
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <p className="font-semibold text-ink">{query ? "No matching distributors" : "No distributors added yet"}</p>
          <p className="mt-1 text-sm text-slate-500">
            {query ? "Try another search." : "Add a distributor to start recording customer visits."}
          </p>
        </Card>
      )}

      {activeVisit ? (
        <Card className="mt-4 border border-amber-200 bg-amber-50">
          <p className="font-semibold text-amber-900">A visit is active: {activeVisit.distributorName}</p>
          <Link href="/visits" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-amber-800">
            Check out from the visit <ArrowUpRight size={14} />
          </Link>
        </Card>
      ) : null}
      {visits.length >= 5 ? <p className="mt-4 text-sm font-semibold text-rose-700">Daily visit limit reached</p> : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <dt className="w-20 shrink-0 text-slate-400">{label}</dt>
      <dd className="min-w-0 truncate text-slate-700">{value}</dd>
    </div>
  );
}
