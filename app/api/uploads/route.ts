import { fail, ok, withStore } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return fail("Choose a file to upload.");
  const bytes = Buffer.from(await file.arrayBuffer());
  return withStore(async (store) => ok(await store.saveFile({ name: file.name, type: file.type, bytes })));
}
