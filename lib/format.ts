import type { Attendance, LocationPing, NotificationKind, Priority, Profile, TaskStatus } from "./types";

export function withinWorkingHours(date = new Date()) {
  const minutes = date.getHours() * 60 + date.getMinutes();
  return minutes >= 9 * 60 + 30 && minutes <= 18 * 60 + 30;
}

export function notificationAllowed(
  kind: NotificationKind | undefined,
  profile: Pick<Profile, "notifyTasks" | "notifyLeave" | "notifyAttendance">,
) {
  if (kind === "task") return profile.notifyTasks;
  if (kind === "leave") return profile.notifyLeave;
  if (kind === "attendance") return profile.notifyAttendance;
  return true;
}

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(days: number, from = new Date()) {
  const next = new Date(from);
  next.setDate(next.getDate() + days);
  return todayKey(next);
}

export function formatTime(iso: string | null | undefined) {
  if (!iso) return "--";
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "--";
  const date = value.length <= 10 ? new Date(`${value}T00:00:00`) : new Date(value);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(iso: string) {
  return `${formatDate(iso)} · ${formatTime(iso)}`;
}

export function formatMinutes(mins: number | null | undefined) {
  if (mins == null) return "--";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h <= 0) return `${m}m`;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

export function minutesBetween(startIso: string, endIso: string) {
  const diff = new Date(endIso).getTime() - new Date(startIso).getTime();
  return Math.max(1, Math.round(diff / 60000));
}

export function firstName(fullName: string) {
  return fullName.trim().split(/\s+/)[0] || "there";
}

export function elapsedSince(iso: string | null) {
  if (!iso) return "--";
  return formatMinutes(minutesBetween(iso, new Date().toISOString()));
}

export function priorityLabel(priority: Priority) {
  if (priority === "high") return "High";
  if (priority === "medium") return "Medium";
  return "Low";
}

export function statusLabel(status: TaskStatus) {
  if (status === "in_progress") return "In progress";
  if (status === "completed") return "Completed";
  return "Pending";
}

export function currentPoint(
  attendance: Attendance[],
  locations: LocationPing[],
  day = todayKey(),
) {
  const candidates: { t: number; lat: number; lng: number; address: string }[] = [];
  const latest = [...locations].sort(
    (a, b) => new Date(b.sharedAt).getTime() - new Date(a.sharedAt).getTime(),
  )[0];
  if (latest) {
    candidates.push({
      t: new Date(latest.sharedAt).getTime(),
      lat: latest.lat,
      lng: latest.lng,
      address: latest.address,
    });
  }
  const today = attendance.find((row) => row.workDate === day);
  if (today?.checkOutLat != null && today.checkOutLng != null) {
    candidates.push({
      t: new Date(today.checkOut || 0).getTime(),
      lat: today.checkOutLat,
      lng: today.checkOutLng,
      address: "Last check-out",
    });
  } else if (today?.checkInLat != null && today.checkInLng != null) {
    candidates.push({
      t: new Date(today.checkIn || 0).getTime(),
      lat: today.checkInLat,
      lng: today.checkInLng,
      address: "Check-in location",
    });
  }
  candidates.sort((a, b) => b.t - a.t);
  return candidates[0] ?? null;
}

export function distanceMeters(fromLat: number, fromLng: number, toLat: number, toLng: number) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(toLat - fromLat);
  const dLng = toRad(toLng - fromLng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(fromLat)) * Math.cos(toRad(toLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(a));
}

export function clampText(value: unknown, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

export function asCoord(value: unknown) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}
