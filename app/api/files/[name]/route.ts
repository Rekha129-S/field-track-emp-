import { fail } from "@/lib/server/http";
import { getSession } from "@/lib/server/session";
import { readUpload, uploadType } from "@/lib/server/uploads";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  const session = await getSession();
  if (!session) return fail("Please sign in.", 401);
  const { name } = await context.params;
  try {
    const bytes = await readUpload(name);
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": uploadType(name),
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return fail("File not found.", 404);
  }
}
