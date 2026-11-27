"use client";

import { useAdmin } from "@/components/admin/AdminContext";
import { TeamMap } from "@/components/LocationMap";
import { formatDateTime } from "@/lib/format";
import { useMemo, useState, useEffect } from "react";

export default function LivePage() {
  const { data, error, loading, reload } = useAdmin();
  const [selected, setSelected] = useState<string>("all");
  const [refreshError, setRefreshError] = useState("");
  const names = useMemo(() => new Map(data?.staff.map((person) => [person.id, person.fullName]) ?? []), [data]);

  useEffect(() => {
    let active = true;
    const timer = window.setInterval(() => {
      reload()
        .then(() => {
          if (active) setRefreshError("");
        })
        .catch((err) => {
          if (active) setRefreshError(err instanceof Error ? err.message : "Could not refresh live locations.");
        });
    }, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [reload]);

  if (loading) return <p className="text-sm text-slate-500">Loading the map…</p>;
  if (!data) return <p className="text-sm text-rose-600">{error}</p>;

  const latest = new Map<string, (typeof data.locations)[number]>();
  for (const ping of [...data.locations].sort((a, b) => +new Date(a.sharedAt) - +new Date(b.sharedAt))) {
    latest.set(ping.userId, ping);
  }
  const markers = [...latest.values()]
    .filter((ping) => selected === "all" || ping.userId === selected)
    .map((ping) => ({ lat: ping.lat, lng: ping.lng, label: names.get(ping.userId) || "Staff" }));
  const history = data.locations
    .filter((ping) => selected === "all" || ping.userId === selected)
    .sort((a, b) => +new Date(b.sharedAt) - +new Date(a.sharedAt))
    .slice(0, 30);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Live location</h1>
          <p className="text-sm text-slate-500">Live pins refresh every 15 seconds while employees are checked in and sharing location.</p>
        </div>
        <select value={selected} onChange={(event) => setSelected(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
          <option value="all">All field staff</option>
          {data.staff.filter((person) => person.role === "employee").map((person) => (
            <option key={person.id} value={person.id}>{person.fullName}</option>
          ))}
        </select>
      </div>
      {refreshError ? <p role="alert" className="text-sm text-rose-600">Live location refresh failed: {refreshError}</p> : null}
      <div className="h-[420px] overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <TeamMap markers={markers} />
      </div>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <h2 className="px-4 py-3 text-sm font-semibold">Location history</h2>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-2 font-medium">Employee</th>
              <th className="px-4 py-2 font-medium">Place</th>
              <th className="px-4 py-2 font-medium">When</th>
            </tr>
          </thead>
          <tbody>
            {history.map((ping) => (
              <tr key={ping.id} className="border-t border-slate-100">
                <td className="px-4 py-2">{names.get(ping.userId)}</td>
                <td className="px-4 py-2">{ping.address}</td>
                <td className="px-4 py-2">{formatDateTime(ping.sharedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
