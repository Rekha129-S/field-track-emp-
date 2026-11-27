import { fail, ok, withStore } from "@/lib/server/http";
import type { ExpenseCategory, ExpenseInput, TravelMode } from "@/lib/types";

export const dynamic = "force-dynamic";

const CATEGORIES: ExpenseCategory[] = ["travel", "food", "fuel", "parking", "toll", "other"];
const TRAVEL_MODES: TravelMode[] = ["private", "public"];

function numberValue(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || value.trim() === "") return 0;
  const result = Number(value);
  return Number.isFinite(result) ? result : 0;
}

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("Invalid expense submission.");
  }

  const category = CATEGORIES.find((item) => item === form.get("category"));
  if (!category) return fail("Choose a valid expense category.");
  const rawMode = form.get("travelMode");
  const travelMode = TRAVEL_MODES.find((item) => item === rawMode) ?? null;
  const receiptEntry = form.get("receipt");
  if (receiptEntry !== null && !(receiptEntry instanceof File)) return fail("Choose a valid bill or receipt file.");
  if (receiptEntry instanceof File) {
    if (receiptEntry.size === 0) return fail("The receipt file is empty.");
    if (receiptEntry.size > 4 * 1024 * 1024) return fail("The receipt must be 4 MB or smaller.");
  }

  const input: ExpenseInput = {
    expenseDate: String(form.get("expenseDate") ?? ""),
    category,
    travelMode,
    startLocation: String(form.get("startLocation") ?? ""),
    destination: String(form.get("destination") ?? ""),
    kilometers: numberValue(form.get("kilometers")),
    ratePerKm: numberValue(form.get("ratePerKm")),
    amount: numberValue(form.get("amount")),
    description: String(form.get("description") ?? ""),
    receiptUrl: "",
    receiptName: "",
  };

  return withStore(async (store) => {
    if (receiptEntry instanceof File) {
      const saved = await store.saveFile({
        name: receiptEntry.name,
        type: receiptEntry.type || "application/octet-stream",
        bytes: Buffer.from(await receiptEntry.arrayBuffer()),
      });
      input.receiptUrl = saved.url;
      input.receiptName = saved.name;
    }
    return ok({ expense: await store.createExpense(input) }, 201);
  });
}
