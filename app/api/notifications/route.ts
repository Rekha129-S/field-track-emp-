import { ok, withStore } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { id?: string; all?: boolean };
  return withStore(async (store) => {
    const notifications = await store.markNotifications(body.all ? "all" : String(body.id ?? ""));
    return ok({ notifications });
  });
}
