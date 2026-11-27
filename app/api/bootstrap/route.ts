import { ok, withStore } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export function GET() {
  return withStore(async (store) => ok(await store.bootstrap()));
}
