"use client";

import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/constants";
import { api } from "@/lib/api";
import { Activity, CalendarCheck, Clock3, MapPin, ShieldCheck, TrendingUp, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-ink outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15";

export default function LoginPage() {
  const router = useRouter();
  const [supabase, setSupabase] = useState(false);
  const [registration, setRegistration] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ supabase: boolean; registration: boolean }>("/api/health")
      .then((health) => {
        setSupabase(health.supabase);
        setRegistration(health.registration);
      })
      .catch(() => {
        setSupabase(false);
        setRegistration(false);
      });
  }, []);

  async function enterDemo() {
    setBusy(true);
    setError("");
    try {
      await api("/api/auth/login", { method: "POST", body: JSON.stringify({ demo: true }) });
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open the preview workspace.");
    } finally {
      setBusy(false);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    try {
      if (mode === "reset") {
        const result = await api<{ message: string }>("/api/auth/forgot", {
          method: "POST",
          body: JSON.stringify({ email }),
        });
        setInfo(result.message);
        setMode("signin");
        return;
      }
      if (mode === "signup") {
        const result = await api<{ mode: string; message?: string }>("/api/auth/signup", {
          method: "POST",
          body: JSON.stringify({ fullName, email, password }),
        });
        if (result.mode === "confirm") {
          setInfo(result.message || "Confirm your email, then sign in.");
          setMode("signin");
          return;
        }
      } else {
        await api("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
      }
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.08fr_0.92fr]">
      <section className="relative hidden overflow-hidden bg-[#0b1730] px-12 py-10 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute inset-0 opacity-40" aria-hidden>
          <div className="absolute -left-24 top-24 h-72 w-72 rounded-full bg-[#2f6bff]/20 blur-3xl" />
          <div className="absolute bottom-[-160px] right-[-100px] h-96 w-96 rounded-full bg-[#7c5cff]/20 blur-3xl" />
        </div>

        <div className="relative flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#2f6bff] shadow-[0_12px_30px_rgba(47,107,255,0.35)]">
            <MapPin size={20} />
          </span>
          <div>
            <p className="text-lg font-semibold tracking-tight">FieldTrack</p>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Employee workspace</p>
          </div>
        </div>

        <div className="relative my-auto max-w-xl py-8">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300">
            <ShieldCheck size={14} className="text-emerald-400" />
            Secure field operations
          </div>
          <h1 className="max-w-lg text-[44px] font-semibold leading-[1.08] tracking-[-0.04em]">
            Your workday,<br />clear at a glance.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-slate-400">
            Manage attendance, field activity, tasks, and leave from one professional workspace.
          </p>

          <div className="mt-8 overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.07] p-4 shadow-[0_30px_80px_rgba(0,0,0,0.25)] backdrop-blur">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-medium text-slate-400">Today&apos;s overview</p>
                <p className="mt-1 text-sm font-semibold text-white">Tuesday, 25 November</p>
              </div>
              <div className="flex items-center gap-2 rounded-full bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                On duty
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 py-4">
              <div className="rounded-2xl bg-[#151f38] p-3">
                <Clock3 size={16} className="text-[#75a1ff]" />
                <p className="mt-4 text-[11px] text-slate-400">Working hours</p>
                <p className="mt-1 text-xl font-semibold">06:42</p>
              </div>
              <div className="rounded-2xl bg-[#151f38] p-3">
                <Activity size={16} className="text-emerald-400" />
                <p className="mt-4 text-[11px] text-slate-400">Active tasks</p>
                <p className="mt-1 text-xl font-semibold">08</p>
              </div>
              <div className="rounded-2xl bg-[#151f38] p-3">
                <TrendingUp size={16} className="text-violet-300" />
                <p className="mt-4 text-[11px] text-slate-400">Attendance</p>
                <p className="mt-1 text-xl font-semibold">96%</p>
              </div>
            </div>
            <div className="grid grid-cols-[1fr_160px] gap-3">
              <div className="rounded-2xl border border-white/10 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300">Week progress</span>
                  <span className="text-xs text-slate-500">4 of 5 days</span>
                </div>
                <div className="mt-3 flex h-12 items-end gap-2">
                  {[36, 52, 44, 68, 58].map((height, index) => (
                    <span key={index} className={`flex-1 rounded-t-md ${index === 4 ? "bg-[#2f6bff]" : "bg-white/10"}`} style={{ height }} />
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 p-3">
                <CalendarCheck size={16} className="text-amber-300" />
                <p className="mt-4 text-[11px] text-slate-400">Next review</p>
                <p className="mt-1 text-sm font-semibold">2:30 PM</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative flex items-center justify-between text-xs text-slate-500">
          <span>{supabase ? "Workspace connected to Supabase" : "Preview workspace on this computer"}</span>
          <span className="flex items-center gap-1.5"><Users size={13} /> Field team</span>
        </div>
      </section>
      <section className="flex items-center justify-center bg-[#f7f8fb] px-5 py-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-white">
              <MapPin size={18} />
            </span>
            <p className="text-lg font-semibold text-ink">FieldTrack</p>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">
            {mode === "signin" ? "Sign in" : mode === "reset" ? "Reset password" : "Create your account"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {mode === "signin"
              ? "Use your employee email to open the portal."
              : mode === "reset"
                ? "We will email a reset link when this workspace is connected to Supabase."
                : "Your profile is created in the connected workspace."}
          </p>
          <form onSubmit={onSubmit} className="mt-6 space-y-3">
            {mode === "signup" ? (
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-slate-600">Full name</span>
                <input value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" className={fieldClass} />
              </label>
            ) : null}
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-slate-600">Work email</span>
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" className={fieldClass} />
            </label>
            {mode === "reset" ? null : (
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-slate-600">Password</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                placeholder={mode === "signup" ? "At least 6 characters" : ""}
                className={fieldClass}
              />
            </label>
            )}
            {error ? <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
            {info ? <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{info}</p> : null}
            <button disabled={busy} className="w-full rounded-xl bg-brand py-3 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60">
              {busy ? "Please wait…" : mode === "signin" ? "Sign in" : mode === "reset" ? "Send reset link" : "Create account"}
            </button>
          </form>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
            {mode === "signin" ? (
              <button type="button" className="text-sm font-medium text-brand" onClick={() => { setError(""); setInfo(""); setMode("reset"); }}>
                Forgot password
              </button>
            ) : (
              <button type="button" className="text-sm font-medium text-brand" onClick={() => { setError(""); setInfo(""); setMode("signin"); }}>
                Back to sign in
              </button>
            )}
            {registration && mode !== "signup" ? (
              <button type="button" className="text-sm font-medium text-brand" onClick={() => { setError(""); setInfo(""); setMode("signup"); }}>
                Need an account? Create one
              </button>
            ) : null}
          </div>
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-sm font-semibold text-ink">Preview account</p>
            <p className="mt-1 text-sm text-slate-500">
              {DEMO_EMAIL}
              <span className="text-slate-300"> · </span>
              {DEMO_PASSWORD}
            </p>
            <button type="button" disabled={busy} onClick={enterDemo} className="mt-3 w-full rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-ink hover:bg-slate-50 disabled:opacity-60">
              Open preview workspace
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
