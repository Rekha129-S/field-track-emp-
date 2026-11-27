import { fail, ok, withStore } from "@/lib/server/http";
import { readLatLng } from "@/lib/server/geo";
import type { VisitCheckoutInput, VisitFeedback } from "@/lib/types";

export const dynamic = "force-dynamic";

const FEEDBACK: VisitFeedback[] = ["good", "average", "poor"];

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const action = String(body.action ?? "");
  let location;
  try {
    location = readLatLng(body);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Invalid location.");
  }

  if (action === "check-in") {
    const distributorId = String(body.distributorId ?? "");
    if (!distributorId) return fail("Choose a distributor before starting a visit.");
    return withStore(async (store) => ok({ visit: await store.startVisit(distributorId, location) }, 201));
  }
  if (action === "check-out") {
    const feedback = FEEDBACK.find((item) => item === body.feedback);
    if (!feedback) return fail("Choose Good, Average, or Poor feedback.");
    const id = String(body.id ?? "");
    if (!id) return fail("Customer visit ID is required.");
    const input: VisitCheckoutInput = {
      remarks: String(body.remarks ?? ""),
      feedback,
      revisitDate: String(body.revisitDate ?? "") || null,
      meetingTime: String(body.meetingTime ?? "") || null,
    };
    return withStore(async (store) => ok({ visit: await store.checkoutVisit(id, location, input) }));
  }
  return fail("Unknown customer visit action.");
}
