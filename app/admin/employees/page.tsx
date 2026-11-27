"use client";

import { useAdmin, type AdminStaff } from "@/components/admin/AdminContext";
import { FormEvent, useState } from "react";

const empty = {
  id: "",
  fullName: "",
  email: "",
  phone: "",
  department: "Field Operations",
  designation: "Field Executive",
  city: "Bengaluru",
  managerId: "",
  employeeStatus: "active" as "active" | "inactive",
};

export default function EmployeesPage() {
  const { data, error, loading, save } = useAdmin();
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");

  if (loading) return <p className="text-sm text-slate-500">Loading employees…</p>;
  if (!data) return <p className="text-sm text-rose-600">{error}</p>;

  const managers = data.staff.filter((person) => person.role === "admin" || person.designation.toLowerCase().includes("manager"));
  const employees = data.staff.filter((person) => {
    if (person.role !== "employee") return false;
    const haystack = `${person.fullName} ${person.email} ${person.department} ${person.city}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  function edit(person: AdminStaff) {
    setForm({
      id: person.id,
      fullName: person.fullName,
      email: person.email,
      phone: person.phone,
      department: person.department,
      designation: person.designation,
      city: person.city,
      managerId: person.managerId ?? "",
      employeeStatus: person.status,
    });
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    try {
      await save({ action: "save-employee", ...form, managerId: form.managerId || null });
      setForm(empty);
      setMessage("Employee saved. New accounts use the password demo1234.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save the employee.");
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this employee and their field records?")) return;
    await save({ action: "delete-employee", id });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <form onSubmit={onSubmit} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <h1 className="text-lg font-semibold">{form.id ? "Edit employee" : "Add employee"}</h1>
        {(["fullName", "email", "phone", "designation", "city"] as const).map((field) => (
          <input
            key={field}
            required={field === "fullName" || field === "email"}
            value={form[field]}
            placeholder={field}
            onChange={(event) => setForm({ ...form, [field]: event.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        ))}
        <select value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
          {data.departments.map((dept) => (
            <option key={dept.id}>{dept.name}</option>
          ))}
        </select>
        <select value={form.managerId} onChange={(event) => setForm({ ...form, managerId: event.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="">No manager</option>
          {managers.map((person) => (
            <option key={person.id} value={person.id}>{person.fullName}</option>
          ))}
        </select>
        <select value={form.employeeStatus} onChange={(event) => setForm({ ...form, employeeStatus: event.target.value as "active" | "inactive" })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <button className="w-full rounded-xl bg-[#6d4aff] py-2.5 text-sm font-semibold text-white">Save employee</button>
        {form.id ? (
          <button type="button" onClick={() => setForm(empty)} className="w-full text-sm text-slate-500">Cancel edit</button>
        ) : null}
        {message ? <p className="text-sm text-slate-600">{message}</p> : null}
      </form>
      <section className="rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <h2 className="text-sm font-semibold">Directory</h2>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search" className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Role</th>
                <th className="px-4 py-2 font-medium">Department</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {employees.map((person) => (
                <tr key={person.id} className="border-t border-slate-100">
                  <td className="px-4 py-2">
                    <p className="font-medium">{person.fullName}</p>
                    <p className="text-xs text-slate-500">{person.email} · {person.employeeCode}</p>
                  </td>
                  <td className="px-4 py-2">{person.designation}</td>
                  <td className="px-4 py-2">{person.department}</td>
                  <td className="px-4 py-2">{person.status}</td>
                  <td className="px-4 py-2 text-right">
                    <button onClick={() => edit(person)} className="mr-3 text-[#6d4aff]">Edit</button>
                    <button onClick={() => remove(person.id)} className="text-rose-600">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
