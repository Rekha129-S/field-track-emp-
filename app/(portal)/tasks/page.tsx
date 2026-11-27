"use client";

import { Card, PageTitle, PrimaryButton, PriorityPill, SelectField, StatusPill, TextField, AreaField } from "@/components/ui";
import { usePortal } from "@/context/PortalContext";
import { formatDate, todayKey } from "@/lib/format";
import type { Priority, TaskStatus } from "@/lib/types";
import { FormEvent, useState } from "react";

export default function TasksPage() {
  const { data, pending, createTask, updateTask } = usePortal();
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [dueDate, setDueDate] = useState(todayKey());
  const [notes, setNotes] = useState("");
  const [filter, setFilter] = useState<"all" | Priority | TaskStatus>("all");

  if (!data) return null;

  const tasks = data.tasks.filter((task) => {
    if (filter === "all") return true;
    return task.priority === filter || task.status === filter;
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void createTask({ title, priority, dueDate, notes }).then((saved) => {
      if (!saved) return;
      setTitle("");
      setNotes("");
    });
  }

  return (
    <div>
      <PageTitle title="My Tasks" subtitle="View assigned work and move each task from pending to done." />
      <Card>
        <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-4">
          <div className="md:col-span-2">
            <TextField label="Task" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Visit Customer A" required />
          </div>
          <SelectField label="Priority" value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </SelectField>
          <TextField label="Due date" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
          <div className="md:col-span-4">
            <AreaField label="Description" value={notes} onChange={(event) => setNotes(event.target.value)} />
          </div>
          <PrimaryButton type="submit" disabled={pending !== null} className="md:col-span-1">
            Add task
          </PrimaryButton>
        </form>
      </Card>
      <div className="mt-4 flex flex-wrap gap-2">
        {(["all", "high", "medium", "low", "pending", "in_progress", "completed"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${filter === item ? "bg-brand text-white" : "bg-white text-slate-600"}`}
          >
            {item.replaceAll("_", " ")}
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-3">
        {tasks.length === 0 ? <Card><p className="text-sm text-slate-500">No tasks match this filter.</p></Card> : null}
        {tasks.map((task) => (
          <Card key={task.id} className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-ink">{task.title}</h3>
                <PriorityPill priority={task.priority} />
                <StatusPill status={task.status} />
              </div>
              <p className="mt-1 text-sm text-slate-500">Due {formatDate(task.dueDate)}{task.notes ? ` · ${task.notes}` : ""}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {task.status !== "in_progress" && task.status !== "completed" ? (
                <PrimaryButton type="button" onClick={() => void updateTask(task.id, "in_progress")} disabled={pending !== null}>
                  Start
                </PrimaryButton>
              ) : null}
              {task.status !== "completed" ? (
                <PrimaryButton type="button" onClick={() => void updateTask(task.id, "completed")} disabled={pending !== null}>
                  Complete
                </PrimaryButton>
              ) : (
                <button type="button" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold" onClick={() => void updateTask(task.id, "pending")} disabled={pending !== null}>
                  Reopen
                </button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
