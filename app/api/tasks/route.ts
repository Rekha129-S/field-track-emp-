import { fail, ok, withStore } from "@/lib/server/http";
import type { Priority, TaskStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  return withStore(async (store) => {
    if (body.action === "sample") return ok(await store.loadSamples());
    if (body.id && body.status) {
      const result = await store.updateTask(String(body.id), String(body.status) as TaskStatus);
      return ok(result);
    }
    if (!body.title) return fail("Task title is required.");
    const task = await store.createTask({
      title: String(body.title),
      priority: String(body.priority || "medium") as Priority,
      dueDate: String(body.dueDate || ""),
      notes: String(body.notes || ""),
    });
    return ok({ task });
  });
}
