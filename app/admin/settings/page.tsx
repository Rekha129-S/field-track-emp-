"use client";

import { useAdmin } from "@/components/admin/AdminContext";
import { FormEvent, useEffect, useState } from "react";

export default function SettingsPage() {
  const { data, error, loading, save } = useAdmin();
  const [companyName, setCompanyName] = useState("");
  const [lateAfter, setLateAfter] = useState("09:45");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!data) return;
    const admin = data.staff.find((person) => person.role === "admin");
    setCompanyName(data.settings.companyName);
    setLateAfter(data.settings.lateAfter);
    setFullName(admin?.fullName ?? "");
    setPhone(admin?.phone ?? "");
  }, [data]);

  if (loading) return <p className="text-sm text-slate-500">Loading settings…</p>;
  if (!data) return <p className="text-sm text-rose-600">{error}</p>;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    try {
      await save({ action: "save-settings", companyName, lateAfter, fullName, phone });
      setMessage("Settings saved.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save settings.");
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <h1 className="text-xl font-semibold">Settings and profile</h1>
      <label className="block text-sm">Company name<input value={companyName} onChange={(event) => setCompanyName(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" /></label>
      <label className="block text-sm">Late after<input type="time" value={lateAfter} onChange={(event) => setLateAfter(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" /></label>
      <label className="block text-sm">Your name<input value={fullName} onChange={(event) => setFullName(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" /></label>
      <label className="block text-sm">Phone<input value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" /></label>
      <button className="w-full rounded-xl bg-[#6d4aff] py-2.5 text-sm font-semibold text-white">Save</button>
      {message ? <p className="text-sm text-slate-600">{message}</p> : null}
    </form>
  );
}
