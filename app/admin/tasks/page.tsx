"use client";

import { useAdmin } from "@/components/admin/AdminContext";
import { FormEvent, useState } from "react";

export default function TasksPage() {
  const { data, error, loading, save } = useAdmin();
  const [title, setTitle] = useState("");
  const [userId, setUserId] = useState("");
  const [priority, setPriority] = useState<"high" | "medium" | "low">("medium");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [filter, setFilter] = useState("all");
  const [message, setMessage] = useState("");

  if (loading) return <p className="text-sm text-slate-500">Loading tasks…</p>;
  if (!data) return <p className="text-sm text-rose-600">{error}</p>;
  const names = new Map(data.staff.map((person) => [person.id, person.fullName]));
  const employees = data.staff.filter((person) => person.role === "employee");
  const tasks = data.tasks.filter((task) => filter === "all" || task.status === filter);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    try {
      await save({ action: "save-task", title, userId, priority, dueDate, notes });
      setTitle("");
      setNotes("");
      setMessage("Task assigned.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not assign the task.");
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <form onSubmit={onSubmit} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <h1 className="text-lg font-semibold">Assign task</h1>
        <input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Task title" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <select required value={userId} onChange={(event) => setUserId(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="">Employee</option>
          {employees.map((person) => <option key={person.id} value={person.id}>{person.fullName}</option>)}
        </select>
        <select value={priority} onChange={(event) => setPriority(event.target.value as "high" | "medium" | "low")} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Notes" className="h-20 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <button className="w-full rounded-xl bg-[#6d4aff] py-2.5 text-sm font-semibold text-white">Assign</button>
        {message ? <p className="text-sm text-slate-600">{message}</p> : null}
      </form>
      <section className="rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-sm font-semibold">Task board</h2>
          <select value={filter} onChange={(event) => setFilter(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm">
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-2 font-medium">Task</th>
              <th className="px-4 py-2 font-medium">Employee</th>
              <th className="px-4 py-2 font-medium">Priority</th>
              <th className="px-4 py-2 font-medium">Due</th>
              <th className="px-4 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <tr key={task.id} className="border-t border-slate-100">
                <td className="px-4 py-2">{task.title}</td>
                <td className="px-4 py-2">{names.get(task.userId)}</td>
                <td className="px-4 py-2">{task.priority}</td>
                <td className="px-4 py-2">{task.dueDate}</td>
                <td className="px-4 py-2">{task.status.replace("_", " ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
