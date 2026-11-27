import { ok, withStore } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { current?: string; next?: string };
  return withStore(async (store) => {
    await store.changePassword(String(body.current ?? ""), String(body.next ?? ""));
    return ok({ ok: true });
  });
}
