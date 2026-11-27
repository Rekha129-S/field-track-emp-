import { ok, withStore } from "@/lib/server/http";
import type { ProfilePatch } from "@/lib/types";

export const dynamic = "force-dynamic";

export function PATCH(request: Request) {
  return withStore(async (store) => {
    const body = (await request.json()) as ProfilePatch;
    const profile = await store.updateProfile(body);
    return ok({ profile });
  });
}
