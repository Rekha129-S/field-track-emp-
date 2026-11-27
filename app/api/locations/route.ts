import { fail, ok, withStore } from "@/lib/server/http";
import { readLatLng } from "@/lib/server/geo";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  let loc;
  try {
    loc = readLatLng(body);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Invalid location.");
  }
  if (!loc) return fail("Allow location access, then share again.");
  const live = body.live === true;
  return withStore(async (store) => ok(await store.shareLocation(loc, live)));
}
