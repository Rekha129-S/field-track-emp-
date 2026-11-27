"use client";

import { useAdmin } from "@/components/admin/AdminContext";
import { FormEvent, useState } from "react";

export default function DepartmentsPage() {
  const { data, error, loading, save } = useAdmin();
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  if (loading) return <p className="text-sm text-slate-500">Loading departments…</p>;
  if (!data) return <p className="text-sm text-rose-600">{error}</p>;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    try {
      await save({ action: "save-department", name });
      setName("");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not add the department.");
    }
  }

  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-xl font-semibold">Departments</h1>
      <p className="text-sm text-slate-500">Roles are Admin and Employee. Admin accounts open this console. Employee accounts open only their own portal.</p>
      <form onSubmit={onSubmit} className="flex gap-2">
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Department name" className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <button className="rounded-xl bg-[#6d4aff] px-4 text-sm font-semibold text-white">Add</button>
      </form>
      {message ? <p className="text-sm text-rose-600">{message}</p> : null}
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {data.departments.map((dept) => {
          const count = data.staff.filter((person) => person.department === dept.name).length;
          return (
            <li key={dept.id} className="flex items-center justify-between px-4 py-3 text-sm">
              <span>{dept.name} · {count} people</span>
              <button onClick={() => save({ action: "delete-department", id: dept.id }).catch((err) => setMessage(err instanceof Error ? err.message : "Could not delete."))} className="text-rose-600">Delete</button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
