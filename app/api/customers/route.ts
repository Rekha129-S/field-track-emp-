import { fail, ok, withStore } from "@/lib/server/http";
import type { DistributorInput } from "@/lib/types";

export const dynamic = "force-dynamic";

function readInput(body: Record<string, unknown>): DistributorInput {
  return {
    code: String(body.code ?? ""),
    name: String(body.name ?? ""),
    profileImage: String(body.profileImage ?? ""),
    mobile: String(body.mobile ?? ""),
    landline: String(body.landline ?? ""),
    address: String(body.address ?? ""),
    city: String(body.city ?? ""),
    email: String(body.email ?? ""),
    additionalInfo: String(body.additionalInfo ?? ""),
  };
}

export function GET() {
  return withStore(async (store) => {
    const data = await store.bootstrap();
    return ok({ distributors: data.distributors });
  });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  return withStore(async (store) => ok({ distributor: await store.createDistributor(readInput(body)) }, 201));
}

export async function PATCH(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const id = String(body.id ?? "");
  if (!id) return fail("Distributor ID is required.");
  return withStore(async (store) => ok({ distributor: await store.updateDistributor(id, readInput(body)) }));
}
