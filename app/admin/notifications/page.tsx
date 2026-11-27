"use client";

import { useAdmin } from "@/components/admin/AdminContext";
import { formatDateTime } from "@/lib/format";

export default function AdminNotificationsPage() {
  const { data, error, loading } = useAdmin();
  if (loading) return <p className="text-sm text-slate-500">Loading notifications…</p>;
  if (!data) return <p className="text-sm text-rose-600">{error}</p>;
  const names = new Map(data.staff.map((person) => [person.id, person.fullName]));
  const notes = [...data.notifications].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));

  return (
    <div className="max-w-2xl">
      <h1 className="text-xl font-semibold">Notifications</h1>
      <ul className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {notes.map((note) => (
          <li key={note.id} className="px-4 py-3">
            <p className="text-sm font-medium">{note.title}</p>
            <p className="text-sm text-slate-600">{note.body}</p>
            <p className="mt-1 text-xs text-slate-400">{names.get(note.userId) || "Team"} · {formatDateTime(note.createdAt)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
