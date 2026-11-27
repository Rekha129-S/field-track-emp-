"use client";

import { AreaField, Card, PageTitle, PrimaryButton, TextField } from "@/components/ui";
import { usePortal } from "@/context/PortalContext";
import { uploadFile } from "@/lib/api";
import { downloadCsv } from "@/lib/download";
import { formatDateTime } from "@/lib/format";
import { Download } from "lucide-react";
import { FormEvent, useState } from "react";

const reportHeaders = ["Submitted", "Title", "Completed activities", "Pending activities", "Remarks", "Attachment", "Attachment URL"];

function reportCsvRow(report: {
  createdAt: string;
  title: string;
  completed: string;
  pendingWork: string;
  remarks: string;
  attachmentName: string;
  attachmentUrl: string;
}) {
  return [
    formatDateTime(report.createdAt),
    report.title,
    report.completed,
    report.pendingWork,
    report.remarks,
    report.attachmentName,
    report.attachmentUrl,
  ];
}

export default function ReportsPage() {
  const { data, pending, createReport } = usePortal();
  const [title, setTitle] = useState("");
  const [completed, setCompleted] = useState("");
  const [pendingWork, setPendingWork] = useState("");
  const [remarks, setRemarks] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  if (!data) return null;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    let attachmentName = "";
    let attachmentUrl = "";
    try {
      if (file) {
        const saved = await uploadFile(file);
        attachmentName = saved.name;
        attachmentUrl = saved.url;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload the file.");
      return;
    }
    const saved = await createReport({ title, completed, pendingWork, remarks, attachmentName, attachmentUrl });
    if (!saved) return;
    setTitle("");
    setCompleted("");
    setPendingWork("");
    setRemarks("");
    setFile(null);
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageTitle title="Work Reports" subtitle="Submit today’s completed work, what is still open, and any supporting file." />
        <button
          type="button"
          onClick={() => downloadCsv("fieldtrack-work-reports.csv", [reportHeaders, ...data.reports.map(reportCsvRow)])}
          disabled={data.reports.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download size={16} /> Download all
        </button>
      </div>
      <Card>
        <form onSubmit={(event) => void onSubmit(event)} className="space-y-3">
          <TextField label="Title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Koramangala site visit" required />
          <AreaField label="Completed activities" value={completed} onChange={(event) => setCompleted(event.target.value)} placeholder="What you finished today." required />
          <AreaField label="Pending activities" value={pendingWork} onChange={(event) => setPendingWork(event.target.value)} placeholder="What still needs a follow-up." />
          <AreaField label="Remarks" value={remarks} onChange={(event) => setRemarks(event.target.value)} placeholder="Customer notes or blockers." />
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium text-slate-600">Image or document</span>
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="block w-full text-sm text-slate-600"
            />
          </label>
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <PrimaryButton type="submit" disabled={pending !== null}>
            {pending === "report" ? "Submitting…" : "Submit report"}
          </PrimaryButton>
        </form>
      </Card>
      <div className="mt-4 space-y-3">
        {data.reports.length === 0 ? <Card><p className="text-sm text-slate-500">No reports yet.</p></Card> : null}
        {data.reports.map((report) => (
          <Card key={report.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-ink">{report.title}</h3>
                <span className="text-xs text-slate-500">{formatDateTime(report.createdAt)}</span>
              </div>
              <button
                type="button"
                onClick={() => downloadCsv(`fieldtrack-report-${report.id.replace(/[^a-zA-Z0-9_-]/g, "")}.csv`, [reportHeaders, reportCsvRow(report)])}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download size={14} /> Download
              </button>
            </div>
            <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">{report.summary}</p>
            {report.attachmentUrl ? (
              <a href={report.attachmentUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-brand">
                {report.attachmentName || "Open attachment"}
              </a>
            ) : null}
          </Card>
        ))}
      </div>
    </div>
  );
}
