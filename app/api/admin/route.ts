import { addDays, todayKey } from "@/lib/format";
import { fail, ok } from "@/lib/server/http";
import { publicStaff, updateOrg, type Org, type Staff } from "@/lib/server/org";
import { getSession } from "@/lib/server/session";

export const dynamic = "force-dynamic";

function minutesLate(iso: string, lateAfter: string) {
  const date = new Date(iso);
  const [hours, mins] = lateAfter.split(":").map((part) => Number(part) || 0);
  return date.getHours() * 60 + date.getMinutes() - (hours * 60 + mins);
}

function snapshot(org: Org) {
  const today = todayKey();
  const employees = org.staff.filter((person) => person.role === "employee");
  const active = employees.filter((person) => person.status === "active");
  const todayRows = org.attendance.filter((row) => row.workDate === today && row.checkIn);
  const presentIds = new Set(todayRows.map((row) => row.userId));
  const onShiftIds = new Set(todayRows.filter((row) => !row.checkOut).map((row) => row.userId));
  const lateIds = new Set(
    todayRows.filter((row) => minutesLate(row.checkIn!, org.settings.lateAfter) > 0).map((row) => row.userId),
  );
  const latest = new Map<string, (typeof org.locations)[number]>();
  for (const ping of [...org.locations].sort((a, b) => +new Date(a.sharedAt) - +new Date(b.sharedAt))) {
    latest.set(ping.userId, ping);
  }
  const onlineIds = new Set(
    [...latest.entries()]
      .filter(([, ping]) => Date.now() - new Date(ping.sharedAt).getTime() < 3 * 60_000)
      .map(([id]) => id),
  );
  const monthPrefix = today.slice(0, 7);
  const monthMinutes = org.attendance
    .filter((row) => row.workDate.startsWith(monthPrefix))
    .reduce((sum, row) => sum + (row.workMinutes ?? 0), 0);
  const week = Array.from({ length: 7 }, (_, index) => addDays(index - 6)).map((date) => ({
    date,
    present: new Set(org.attendance.filter((row) => row.workDate === date && row.checkIn).map((row) => row.userId)).size,
  }));

  return {
    settings: org.settings,
    departments: org.departments,
    staff: publicStaff(org),
    attendance: org.attendance.map((row) => ({
      ...row,
      late: Boolean(row.checkIn && minutesLate(row.checkIn, org.settings.lateAfter) > 0),
    })),
    locations: org.locations,
    tasks: org.tasks,
    reports: org.reports,
    leaves: org.leaves,
    notifications: org.notifications,
    stats: {
      total: employees.length,
      present: active.filter((person) => presentIds.has(person.id)).length,
      absent: active.filter((person) => !presentIds.has(person.id)).length,
      activeField: onShiftIds.size,
      online: active.filter((person) => onlineIds.has(person.id)).length,
      offline: active.filter((person) => !onlineIds.has(person.id)).length,
      late: lateIds.size,
      monthHours: Math.round(monthMinutes / 60),
      tasksDone: org.tasks.filter((task) => task.status === "completed").length,
      tasksOpen: org.tasks.filter((task) => task.status !== "completed").length,
    },
    week,
  };
}

async function requireAdmin() {
  const session = await getSession();
  if (!session || session.mode !== "demo" || session.role !== "admin") return null;
  return session;
}

export async function GET() {
  if (!(await requireAdmin())) return fail("Admin sign-in is required.", 401);
  const data = await updateOrg((org) => snapshot(org));
  return ok(data);
}

type Body = {
  action?: string;
  id?: string;
  status?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  department?: string;
  designation?: string;
  city?: string;
  managerId?: string | null;
  employeeStatus?: "active" | "inactive";
  title?: string;
  priority?: "high" | "medium" | "low";
  dueDate?: string;
  notes?: string;
  userId?: string;
  name?: string;
  companyName?: string;
  lateAfter?: string;
  leaveStatus?: "approved" | "rejected";
};

export async function POST(request: Request) {
  const session = await requireAdmin();
  if (!session) return fail("Admin sign-in is required.", 401);
  const body = (await request.json().catch(() => ({}))) as Body;
  try {
    const data = await updateOrg((org) => {
      if (body.action === "save-employee") return saveEmployee(org, body);
      if (body.action === "delete-employee") return deleteEmployee(org, body.id);
      if (body.action === "save-task") return saveTask(org, body);
      if (body.action === "save-department") return saveDepartment(org, body.name);
      if (body.action === "delete-department") return deleteDepartment(org, body.id);
      if (body.action === "save-settings") return saveSettings(org, body, session.userId || "");
      if (body.action === "review-leave") return reviewLeave(org, body);
      throw new Error("Unknown action.");
    });
    return ok(data);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not save.");
  }
}

function saveEmployee(org: Org, body: Body) {
  const fullName = String(body.fullName ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!fullName || !email) throw new Error("Name and email are required.");
  const duplicate = org.staff.find((person) => person.email === email && person.id !== body.id);
  if (duplicate) throw new Error("That email is already in use.");
  if (body.id) {
    const person = org.staff.find((item) => item.id === body.id && item.role === "employee");
    if (!person) throw new Error("Employee not found.");
    Object.assign(person, fields(body, email, fullName));
  } else {
    const person: Staff = {
      id: crypto.randomUUID(),
      role: "employee",
      password: "demo1234",
      employeeCode: `FT-${1000 + org.staff.length}`,
      ...fields(body, email, fullName),
      status: body.employeeStatus === "inactive" ? "inactive" : "active",
    };
    org.staff.push(person);
    org.notifications.unshift({
      id: crypto.randomUUID(),
      userId: person.id,
      title: "Welcome to FieldTrack",
      body: "Your employee portal is ready. Sign in and check in when your shift starts.",
      kind: "announcement",
      read: false,
      createdAt: new Date().toISOString(),
    });
  }
  return snapshot(org);
}

function fields(body: Body, email: string, fullName: string) {
  return {
    fullName,
    email,
    phone: String(body.phone ?? "").trim(),
    department: String(body.department ?? "Field Operations").trim() || "Field Operations",
    designation: String(body.designation ?? "Field Executive").trim() || "Field Executive",
    city: String(body.city ?? "").trim(),
    managerId: body.managerId || null,
    status: body.employeeStatus === "inactive" ? "inactive" : "active",
  } as const;
}

function deleteEmployee(org: Org, id?: string) {
  const person = org.staff.find((item) => item.id === id && item.role === "employee");
  if (!person) throw new Error("Employee not found.");
  org.staff = org.staff.filter((item) => item.id !== id);
  org.attendance = org.attendance.filter((row) => row.userId !== id);
  org.locations = org.locations.filter((row) => row.userId !== id);
  org.tasks = org.tasks.filter((row) => row.userId !== id);
  org.reports = org.reports.filter((row) => row.userId !== id);
  org.leaves = org.leaves.filter((row) => row.userId !== id);
  org.notifications = org.notifications.filter((row) => row.userId !== id);
  return snapshot(org);
}

function saveTask(org: Org, body: Body) {
  const title = String(body.title ?? "").trim();
  const userId = String(body.userId ?? "");
  if (!title || !org.staff.some((person) => person.id === userId && person.role === "employee")) {
    throw new Error("Choose an employee and a task title.");
  }
  const priority = body.priority === "high" || body.priority === "low" ? body.priority : "medium";
  org.tasks.unshift({
    id: crypto.randomUUID(),
    userId,
    title,
    priority,
    status: "pending",
    dueDate: body.dueDate || todayKey(),
    notes: String(body.notes ?? "").trim(),
    createdAt: new Date().toISOString(),
  });
  org.notifications.unshift({
    id: crypto.randomUUID(),
    userId,
    title: "New task assigned",
    body: title,
    kind: "task",
    read: false,
    createdAt: new Date().toISOString(),
  });
  return snapshot(org);
}

function saveDepartment(org: Org, name?: string) {
  const clean = String(name ?? "").trim();
  if (!clean) throw new Error("Department name is required.");
  if (org.departments.some((item) => item.name.toLowerCase() === clean.toLowerCase())) {
    throw new Error("That department already exists.");
  }
  org.departments.push({ id: crypto.randomUUID(), name: clean });
  return snapshot(org);
}

function deleteDepartment(org: Org, id?: string) {
  const dept = org.departments.find((item) => item.id === id);
  if (!dept) throw new Error("Department not found.");
  if (org.staff.some((person) => person.department === dept.name)) {
    throw new Error("Move employees out of this department before deleting it.");
  }
  org.departments = org.departments.filter((item) => item.id !== id);
  return snapshot(org);
}

function saveSettings(org: Org, body: Body, adminId: string) {
  org.settings.companyName = String(body.companyName ?? org.settings.companyName).trim() || org.settings.companyName;
  if (/^\d{2}:\d{2}$/.test(String(body.lateAfter ?? ""))) org.settings.lateAfter = String(body.lateAfter);
  const admin = org.staff.find((person) => person.id === adminId);
  if (admin && body.fullName) admin.fullName = String(body.fullName).trim() || admin.fullName;
  if (admin && body.phone != null) admin.phone = String(body.phone).trim();
  return snapshot(org);
}

function reviewLeave(org: Org, body: Body) {
  const leave = org.leaves.find((item) => item.id === body.id);
  if (!leave) throw new Error("Leave request not found.");
  if (body.leaveStatus !== "approved" && body.leaveStatus !== "rejected") throw new Error("Choose approve or reject.");
  leave.status = body.leaveStatus;
  org.notifications.unshift({
    id: crypto.randomUUID(),
    userId: leave.userId,
    title: body.leaveStatus === "approved" ? "Leave approved" : "Leave rejected",
    body: `${leave.type} leave from ${leave.startDate} to ${leave.endDate} was ${body.leaveStatus}.`,
    kind: "leave",
    read: false,
    createdAt: new Date().toISOString(),
  });
  return snapshot(org);
}
