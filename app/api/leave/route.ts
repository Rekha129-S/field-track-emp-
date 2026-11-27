import { fail, ok, withStore } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  return withStore(async (store) => {
    if (body.action === "cancel") {
      if (!body.id) return fail("Missing leave request.");
      const leave = await store.cancelLeave(String(body.id));
      return ok({ leave });
    }
    const leave = await store.createLeave({
      type: String(body.type ?? ""),
      startDate: String(body.startDate ?? ""),
      endDate: String(body.endDate ?? ""),
      reason: String(body.reason ?? ""),
    });
    return ok(leave);
  });
}
