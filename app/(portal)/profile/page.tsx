"use client";

import { Portrait } from "@/components/Portrait";
import { Card, GhostButton, PageTitle, PrimaryButton, TextField } from "@/components/ui";
import { usePortal } from "@/context/PortalContext";
import { uploadFile } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { FormEvent, useEffect, useState } from "react";

export default function ProfilePage() {
  const { data, pending, saveProfile, resetDemo } = usePortal();
  const [form, setForm] = useState({ fullName: "", phone: "", city: "" });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!data) return;
    setForm({
      fullName: data.profile.fullName,
      phone: data.profile.phone,
      city: data.profile.city,
    });
  }, [data]);

  if (!data) return null;

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void saveProfile(form);
  }

  return (
    <div>
      <PageTitle title="My Profile" subtitle="Your employee details used across the portal." />
      <Card>
        <div className="mb-5 flex items-center gap-4">
          <Portrait name={data.profile.fullName} src={data.profile.avatarUrl} className="h-16 w-16 text-2xl" />
          <div>
            <p className="text-lg font-semibold text-ink">{data.profile.fullName}</p>
            <p className="text-sm text-slate-500">
              {data.profile.employeeCode} · {data.profile.designation}
            </p>
            <label className="mt-2 inline-block text-sm font-semibold text-brand">
              {uploading ? "Uploading…" : "Change photo"}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={uploading || pending !== null}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  setUploading(true);
                  void uploadFile(file)
                    .then((saved) => saveProfile({ avatarUrl: saved.url }))
                    .finally(() => setUploading(false));
                }}
              />
            </label>
          </div>
        </div>
        <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
          <TextField label="Full name" value={form.fullName} onChange={(event) => update("fullName", event.target.value)} required />
          <TextField label="Email" value={data.profile.email} disabled />
          <TextField label="Phone" value={form.phone} onChange={(event) => update("phone", event.target.value)} />
          <TextField label="City" value={form.city} onChange={(event) => update("city", event.target.value)} />
          <TextField label="Department" value={data.profile.department} disabled />
          <TextField label="Designation" value={data.profile.designation} disabled />
          <TextField label="Reporting manager" value={data.profile.manager} disabled />
          <TextField label="Employee ID" value={data.profile.employeeCode} disabled />
          <TextField label="Joining date" value={data.profile.joiningDate ? formatDate(data.profile.joiningDate) : "—"} disabled />
          <div className="md:col-span-2 flex flex-wrap gap-3">
            <PrimaryButton type="submit" disabled={pending !== null}>
              {pending === "profile" ? "Saving…" : "Save profile"}
            </PrimaryButton>
            {data.mode === "demo" ? (
              <GhostButton type="button" onClick={() => void resetDemo()} disabled={pending !== null}>
                Reset demo data
              </GhostButton>
            ) : null}
          </div>
        </form>
      </Card>
    </div>
  );
}
