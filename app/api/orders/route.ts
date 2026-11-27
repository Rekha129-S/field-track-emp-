import { fail, ok, withStore } from "@/lib/server/http";
import type { AdHocOrderInput } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const input: AdHocOrderInput = {
    distributorId: String(body.distributorId ?? ""),
    itemName: String(body.itemName ?? ""),
    quantity: typeof body.quantity === "number" ? body.quantity : Number(body.quantity),
    unit: String(body.unit ?? ""),
    notes: String(body.notes ?? ""),
  };
  if (!input.distributorId) return fail("Choose a distributor for the order.");
  return withStore(async (store) => ok({ order: await store.createAdHocOrder(input) }, 201));
}
