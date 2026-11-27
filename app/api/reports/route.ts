import { ok, withStore } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    title?: string;
    completed?: string;
    pendingWork?: string;
    remarks?: string;
    attachmentName?: string;
    attachmentUrl?: string;
    summary?: string;
  };
  return withStore(async (store) =>
    ok(
      await store.createReport({
        title: String(body.title ?? ""),
        completed: String(body.completed ?? body.summary ?? ""),
        pendingWork: String(body.pendingWork ?? ""),
        remarks: String(body.remarks ?? ""),
        attachmentName: String(body.attachmentName ?? ""),
        attachmentUrl: String(body.attachmentUrl ?? ""),
      }),
    ),
  );
}
