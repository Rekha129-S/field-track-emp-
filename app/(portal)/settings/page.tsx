"use client";

import { Card, PageTitle, PrimaryButton } from "@/components/ui";
import { usePortal } from "@/context/PortalContext";
import { FormEvent, useState } from "react";

export default function SettingsPage() {
  const { data, pending, saveProfile, changePassword, logout } = usePortal();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  if (!data) return null;
  const profile = data.profile;

  function onPassword(event: FormEvent) {
    event.preventDefault();
    void changePassword(current, next).then((saved) => {
      if (!saved) return;
      setCurrent("");
      setNext("");
    });
  }

  return (
    <div className="space-y-4">
      <PageTitle title="Settings" subtitle="Password, alerts, and location sharing for your employee account." />
      <Card>
        <h3 className="font-semibold text-ink">Password</h3>
        <p className="mt-1 text-sm text-slate-500">
          {data.mode === "demo" ? "Preview password starts as demo1234." : "Your new password is saved in Supabase Auth."}
        </p>
        <form onSubmit={onPassword} className="mt-4 grid gap-3 md:grid-cols-2">
          <label className="text-sm">
            <span className="mb-1.5 block font-medium text-slate-600">Current password</span>
            <input type="password" value={current} onChange={(event) => setCurrent(event.target.value)} required className="w-full rounded-xl border border-slate-200 px-3 py-2.5" />
          </label>
          <label className="text-sm">
            <span className="mb-1.5 block font-medium text-slate-600">New password</span>
            <input type="password" value={next} onChange={(event) => setNext(event.target.value)} required minLength={6} className="w-full rounded-xl border border-slate-200 px-3 py-2.5" />
          </label>
          <PrimaryButton type="submit" disabled={pending !== null}>
            {pending === "password" ? "Updating…" : "Update password"}
          </PrimaryButton>
        </form>
      </Card>
      <Card>
        <h3 className="font-semibold text-ink">Notifications</h3>
        <div className="mt-3 space-y-2">
          <Toggle
            label="Task assignments and updates"
            checked={profile.notifyTasks}
            onChange={(notifyTasks) => void saveProfile({ notifyTasks })}
          />
          <Toggle
            label="Leave updates"
            checked={profile.notifyLeave}
            onChange={(notifyLeave) => void saveProfile({ notifyLeave })}
          />
          <Toggle
            label="Attendance and location updates"
            checked={profile.notifyAttendance}
            onChange={(notifyAttendance) => void saveProfile({ notifyAttendance })}
          />
        </div>
      </Card>
      <Card>
        <h3 className="font-semibold text-ink">Privacy and location</h3>
        <p className="mt-1 text-sm text-slate-500">
          Live tracking runs only after you check in, between 09:30 and 18:30, and only while sharing is on. Check-in still asks the browser for permission.
        </p>
        <div className="mt-3">
          <Toggle
            label="Share my location during a shift"
            checked={profile.locationSharing}
            onChange={(locationSharing) => void saveProfile({ locationSharing })}
          />
        </div>
      </Card>
      <Card>
        <h3 className="font-semibold text-ink">Session</h3>
        <p className="mt-1 text-sm text-slate-500">Signed in as {profile.email}</p>
        <button type="button" onClick={() => void logout()} className="mt-3 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-ink">
          Log out
        </button>
      </Card>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5 text-sm">
      <span className="font-medium text-ink">{label}</span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 accent-[#6d4aff]" />
    </label>
  );
}
