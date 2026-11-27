import type { AppNotification, Database, NotificationKind, Profile, Report } from "./types";

const KINDS: NotificationKind[] = ["task", "leave", "attendance", "announcement", "general"];

export function completeProfile(raw: Partial<Profile>): Profile {
  return {
    id: raw.id ?? "",
    fullName: raw.fullName ?? "",
    email: raw.email ?? "",
    phone: raw.phone ?? "",
    department: raw.department ?? "Field Operations",
    designation: raw.designation ?? "Field Executive",
    employeeCode: raw.employeeCode ?? "",
    city: raw.city ?? "",
    manager: raw.manager ?? "",
    joiningDate: raw.joiningDate ?? "",
    avatarUrl: raw.avatarUrl ?? "",
    locationSharing: raw.locationSharing !== false,
    notifyTasks: raw.notifyTasks !== false,
    notifyLeave: raw.notifyLeave !== false,
    notifyAttendance: raw.notifyAttendance !== false,
  };
}

export function completeReport(raw: Partial<Report> & Pick<Report, "id" | "title" | "createdAt">): Report {
  const summary = raw.summary ?? "";
  return {
    id: raw.id,
    title: raw.title,
    summary,
    completed: raw.completed ?? summary,
    pendingWork: raw.pendingWork ?? "",
    remarks: raw.remarks ?? "",
    attachmentName: raw.attachmentName ?? "",
    attachmentUrl: raw.attachmentUrl ?? "",
    createdAt: raw.createdAt,
  };
}

export function completeNotification(
  raw: Partial<AppNotification> & Pick<AppNotification, "id" | "title" | "createdAt">,
): AppNotification {
  const kind = KINDS.includes(raw.kind as NotificationKind) ? (raw.kind as NotificationKind) : "general";
  return {
    id: raw.id,
    title: raw.title,
    body: raw.body ?? "",
    read: Boolean(raw.read),
    kind,
    createdAt: raw.createdAt,
  };
}

export function normalizeDatabase(db: Database): Database {
  db.profile = completeProfile(db.profile);
  db.reports = (db.reports ?? []).map((item) => completeReport(item));
  db.notifications = (db.notifications ?? []).map((item) => completeNotification(item));
  db.attendance = db.attendance ?? [];
  db.distributors = db.distributors ?? [];
  db.visits = db.visits ?? [];
  db.expenses = db.expenses ?? [];
  db.adHocOrders = db.adHocOrders ?? [];
  db.locations = db.locations ?? [];
  db.tasks = db.tasks ?? [];
  db.leaves = db.leaves ?? [];
  return db;
}
