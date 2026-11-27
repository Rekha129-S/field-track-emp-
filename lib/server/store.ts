import { DEMO_PASSWORD, LEAVE_TYPES } from "../constants";
import {
  clampText,
  minutesBetween,
  todayKey,
} from "../format";
import { sampleTasks } from "../seed";
import type {
  AdHocOrder,
  AdHocOrderInput,
  AppNotification,
  Attendance,
  AttendanceInput,
  AttendanceStatus,
  Bootstrap,
  CustomerVisit,
  Database,
  Distributor,
  DistributorInput,
  Expense,
  ExpenseCategory,
  ExpenseInput,
  LatLng,
  LeaveRequest,
  LeaveStatus,
  NotificationKind,
  Priority,
  ProfilePatch,
  Report,
  Task,
  TaskStatus,
  TravelMode,
  VisitCheckoutInput,
  VisitFeedback,
  WorkType,
  WorkingArea,
} from "../types";
import { readDemoDb, replaceDemoDb, updateDemoDb } from "./demo-db";
import { reverseGeocode } from "./geo";
import { writeUpload } from "./uploads";
import type { Session } from "./session";
import { anonClient, freshAccess, requireUser } from "./supabase";
import { createSeed } from "../seed";

const PRIORITIES: Priority[] = ["high", "medium", "low"];
const TASK_STATUSES: TaskStatus[] = ["pending", "in_progress", "completed"];
const ATTENDANCE_STATUSES: AttendanceStatus[] = ["present", "leave", "weekly_off"];
const WORK_TYPES: WorkType[] = ["field_work", "office_sitting", "both"];
const WORKING_AREAS: WorkingArea[] = ["city", "ex_city", "tour"];
const TRAVEL_MODES: TravelMode[] = ["private", "public"];
const VISIT_FEEDBACK: VisitFeedback[] = ["good", "average", "poor"];
const EXPENSE_CATEGORIES: ExpenseCategory[] = ["travel", "food", "fuel", "parking", "toll", "other"];

function nid(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function note(title: string, body: string, kind: NotificationKind = "general"): AppNotification {
  return {
    id: nid("note"),
    title,
    body,
    read: false,
    kind,
    createdAt: new Date().toISOString(),
  };
}

type ReportInput = {
  title: string;
  completed: string;
  pendingWork: string;
  remarks: string;
  attachmentName: string;
  attachmentUrl: string;
};

type UploadInput = { name: string; type: string; bytes: Buffer };

function cleanReport(input: ReportInput) {
  const title = clampText(input.title, 120);
  const completed = clampText(input.completed, 2000);
  const pendingWork = clampText(input.pendingWork, 2000);
  const remarks = clampText(input.remarks, 1000);
  if (title.length < 3) throw new Error("Add a report title.");
  if (completed.length < 4) throw new Error("Add the work you completed.");
  const summary = [
    `Completed: ${completed}`,
    pendingWork ? `Pending: ${pendingWork}` : "",
    remarks ? `Remarks: ${remarks}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return {
    title,
    completed,
    pendingWork,
    remarks,
    summary,
    attachmentName: clampText(input.attachmentName, 160),
    attachmentUrl: clampText(input.attachmentUrl, 500),
  };
}

function applyProfile(current: Database["profile"], patch: ProfilePatch) {
  const next = { ...current };
  if (patch.fullName != null) {
    const fullName = clampText(patch.fullName, 80);
    if (fullName.length < 2) throw new Error("Enter your name.");
    next.fullName = fullName;
  }
  if (patch.phone != null) next.phone = clampText(patch.phone, 30);
  if (patch.city != null) next.city = clampText(patch.city, 80);
  if (patch.avatarUrl != null) next.avatarUrl = clampText(patch.avatarUrl, 500);
  if (patch.locationSharing != null) next.locationSharing = Boolean(patch.locationSharing);
  if (patch.notifyTasks != null) next.notifyTasks = Boolean(patch.notifyTasks);
  if (patch.notifyLeave != null) next.notifyLeave = Boolean(patch.notifyLeave);
  if (patch.notifyAttendance != null) next.notifyAttendance = Boolean(patch.notifyAttendance);
  return next;
}

function profileRow(patch: ProfilePatch) {
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.fullName != null) {
    const fullName = clampText(patch.fullName, 80);
    if (fullName.length < 2) throw new Error("Enter your name.");
    row.full_name = fullName;
  }
  if (patch.phone != null) row.phone = clampText(patch.phone, 30);
  if (patch.city != null) row.city = clampText(patch.city, 80);
  if (patch.avatarUrl != null) row.avatar_url = clampText(patch.avatarUrl, 500);
  if (patch.locationSharing != null) row.location_sharing = Boolean(patch.locationSharing);
  if (patch.notifyTasks != null) row.notify_tasks = Boolean(patch.notifyTasks);
  if (patch.notifyLeave != null) row.notify_leave = Boolean(patch.notifyLeave);
  if (patch.notifyAttendance != null) row.notify_attendance = Boolean(patch.notifyAttendance);
  return row;
}

const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"];

function assertUpload(file: UploadInput) {
  if (file.bytes.length > 4 * 1024 * 1024) throw new Error("File must be 4 MB or smaller.");
  if (!UPLOAD_TYPES.includes(file.type)) throw new Error("Upload an image or a PDF.");
}

function requireCheckoutPhotos(photos: string[]) {
  if (!Array.isArray(photos) || photos.length === 0) {
    throw new Error("Upload at least one photo before checking out.");
  }
  const clean = photos.map((photo) => clampText(photo, 500));
  if (clean.some((photo) => !photo)) throw new Error("A checkout photo is invalid.");
  return clean;
}

function validateAttendanceInput(input: AttendanceInput): AttendanceInput {
  if (!WORK_TYPES.includes(input.workType)) throw new Error("Choose a work type.");
  if (!WORKING_AREAS.includes(input.workingArea)) throw new Error("Choose a working area.");
  if (!TRAVEL_MODES.includes(input.travelMode)) throw new Error("Choose a travelling mode.");
  return { ...input, remarks: clampText(input.remarks, 1000) };
}

function validateAttendanceStatus(status: AttendanceStatus): AttendanceStatus {
  if (!ATTENDANCE_STATUSES.includes(status)) throw new Error("Choose Present, Leave, or Weekly Off.");
  return status;
}

function validateDistributor(input: DistributorInput): Omit<Distributor, "id" | "lastVisitedAt" | "createdAt" | "updatedAt"> {
  const name = clampText(input.name, 120);
  const mobile = clampText(input.mobile, 30);
  const code = clampText(input.code, 32).toUpperCase() || `DST-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const email = clampText(input.email, 160).toLowerCase();
  if (name.length < 2) throw new Error("Enter the customer or distributor name.");
  if (!/^[A-Z0-9][A-Z0-9_-]{1,31}$/.test(code)) throw new Error("Use a valid distributor ID (letters, numbers, hyphens, or underscores).");
  if (mobile.replace(/\D/g, "").length < 7) throw new Error("Enter a valid mobile number.");
  if (!clampText(input.address, 240)) throw new Error("Enter the distributor address.");
  if (!clampText(input.city, 80)) throw new Error("Enter the distributor city.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  return {
    code,
    name,
    profileImage: clampText(input.profileImage, 500),
    mobile,
    landline: clampText(input.landline, 30),
    address: clampText(input.address, 240),
    city: clampText(input.city, 80),
    email,
    additionalInfo: clampText(input.additionalInfo, 1000),
  };
}

function validateVisitCheckout(input: VisitCheckoutInput): VisitCheckoutInput {
  if (!VISIT_FEEDBACK.includes(input.feedback)) throw new Error("Choose Good, Average, or Poor feedback.");
  const remarks = clampText(input.remarks, 1000);
  const revisitDate = clampText(input.revisitDate, 10) || null;
  const meetingTime = clampText(input.meetingTime, 5) || null;
  if (revisitDate && !isValidDate(revisitDate)) throw new Error("Choose a valid revisit date.");
  if (meetingTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(meetingTime)) throw new Error("Choose a valid meeting time.");
  if (Boolean(revisitDate) !== Boolean(meetingTime)) throw new Error("Choose both a revisit date and meeting time.");
  return { remarks, feedback: input.feedback, revisitDate, meetingTime };
}

function validateExpense(input: ExpenseInput): Omit<Expense, "id" | "attendanceId" | "createdAt"> {
  if (!isValidDate(input.expenseDate)) throw new Error("Choose a valid expense date.");
  if (!EXPENSE_CATEGORIES.includes(input.category)) throw new Error("Choose an expense category.");
  const description = clampText(input.description, 500);
  if (description.length < 3) throw new Error("Add an expense description.");
  let amount = 0;
  let kilometers = 0;
  let ratePerKm = 0;
  let travelMode: TravelMode | null = null;
  let startLocation = "";
  let destination = "";
  if (input.category === "travel") {
    if (!input.travelMode || !TRAVEL_MODES.includes(input.travelMode)) throw new Error("Choose private or public travel.");
    if (!Number.isFinite(input.kilometers) || input.kilometers <= 0 || input.kilometers > 10000) {
      throw new Error("Enter kilometres greater than 0 and no more than 10,000.");
    }
    if (!Number.isFinite(input.ratePerKm) || input.ratePerKm <= 0 || input.ratePerKm > 1000) {
      throw new Error("Rate per kilometre must be greater than 0 and no more than ₹1,000.");
    }
    startLocation = clampText(input.startLocation, 160);
    destination = clampText(input.destination, 160);
    if (!startLocation || !destination) throw new Error("Enter both the starting location and destination.");
    travelMode = input.travelMode;
    kilometers = Math.round(input.kilometers * 100) / 100;
    ratePerKm = Math.round(input.ratePerKm * 100) / 100;
    amount = Math.round(kilometers * ratePerKm * 100) / 100;
  } else {
    if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > 1_000_000) {
      throw new Error("Enter an additional expense amount greater than ₹0.");
    }
    amount = Math.round(input.amount * 100) / 100;
  }
  return {
    expenseDate: input.expenseDate,
    category: input.category,
    travelMode,
    startLocation,
    destination,
    kilometers,
    ratePerKm,
    amount,
    description,
    receiptUrl: clampText(input.receiptUrl, 500),
    receiptName: clampText(input.receiptName, 160),
  };
}

function validateAdHocOrder(input: AdHocOrderInput) {
  const itemName = clampText(input.itemName, 160);
  const unit = clampText(input.unit, 30);
  const notes = clampText(input.notes, 1000);
  if (!itemName) throw new Error("Enter an item or product name.");
  if (!Number.isFinite(input.quantity) || input.quantity <= 0 || input.quantity > 1_000_000) {
    throw new Error("Enter a quantity greater than 0.");
  }
  if (!unit) throw new Error("Choose a quantity unit.");
  return { itemName, quantity: Math.round(input.quantity * 1000) / 1000, unit, notes };
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function snapshot(mode: Bootstrap["mode"], db: Database): Bootstrap {
  return {
    mode,
    profile: db.profile,
    attendance: [...db.attendance].sort(
      (a, b) => b.workDate.localeCompare(a.workDate) || (b.checkIn ?? "").localeCompare(a.checkIn ?? ""),
    ),
    distributors: [...(db.distributors ?? [])].sort((a, b) => a.name.localeCompare(b.name)),
    visits: [...(db.visits ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    expenses: [...(db.expenses ?? [])].sort((a, b) => b.expenseDate.localeCompare(a.expenseDate) || b.createdAt.localeCompare(a.createdAt)),
    adHocOrders: [...(db.adHocOrders ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    locations: [...db.locations].sort(
      (a, b) => new Date(b.sharedAt).getTime() - new Date(a.sharedAt).getTime(),
    ),
    tasks: [...db.tasks].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    ),
    reports: [...db.reports].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    ),
    leaves: [...db.leaves].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    ),
    notifications: [...db.notifications].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    ),
  };
}

function requireTodayOpen(db: Database) {
  const today = todayKey();
  const rows = db.attendance.filter((item) => item.workDate === today && item.checkIn && !item.checkOut);
  const row = rows.find((item) => item.isDailyRecord) ?? rows[0];
  if (!row) throw new Error("Check in before checking out.");
  return row;
}

function requireTodayPresent(db: Database, workDate = todayKey()) {
  const row = db.attendance.find(
    (item) => item.workDate === workDate && item.isDailyRecord && item.status === "present" && item.checkIn,
  );
  if (!row) throw new Error("Mark Present attendance before continuing.");
  return row;
}

export type Store = {
  mode: Bootstrap["mode"];
  bootstrap(): Promise<Bootstrap>;
  updateProfile(patch: ProfilePatch): Promise<Bootstrap["profile"]>;
  changePassword(current: string, next: string): Promise<void>;
  saveFile(file: UploadInput): Promise<{ url: string; name: string }>;
  saveCheckInSelfie(file: UploadInput): Promise<string>;
  markAttendance(status: Exclude<AttendanceStatus, "present">, input: AttendanceInput): Promise<Attendance>;
  checkIn(loc: LatLng | null, photoUrl: string, input: AttendanceInput): Promise<{ attendance: Attendance; notification: AppNotification }>;
  checkOut(loc: LatLng | null, photos: string[]): Promise<{ attendance: Attendance; notification: AppNotification }>;
  resetToday(): Promise<void>;
  createDistributor(input: DistributorInput): Promise<Distributor>;
  updateDistributor(id: string, input: DistributorInput): Promise<Distributor>;
  startVisit(distributorId: string, loc: LatLng | null): Promise<CustomerVisit>;
  checkoutVisit(id: string, loc: LatLng | null, input: VisitCheckoutInput): Promise<CustomerVisit>;
  createExpense(input: ExpenseInput): Promise<Expense>;
  createAdHocOrder(input: AdHocOrderInput): Promise<AdHocOrder>;
  shareLocation(loc: LatLng, live?: boolean): Promise<{ location: Bootstrap["locations"][number]; notification: AppNotification | null }>;
  createTask(input: { title: string; priority: Priority; dueDate: string; notes: string }): Promise<Task>;
  updateTask(id: string, status: TaskStatus): Promise<{ task: Task; notification: AppNotification }>;
  createReport(input: ReportInput): Promise<{ report: Report; notification: AppNotification }>;
  createLeave(input: { type: string; startDate: string; endDate: string; reason: string }): Promise<{ leave: LeaveRequest; notification: AppNotification }>;
  cancelLeave(id: string): Promise<LeaveRequest>;
  markNotifications(target: "all" | string): Promise<AppNotification[]>;
  loadSamples(): Promise<Bootstrap>;
  resetDemo(): Promise<Bootstrap>;
};

function validateTask(input: { title: string; priority: string; dueDate: string; notes: string }) {
  const title = clampText(input.title, 120);
  if (!title) throw new Error("Task title is required.");
  if (!PRIORITIES.includes(input.priority as Priority)) throw new Error("Choose a priority.");
  const dueDate = clampText(input.dueDate, 10) || todayKey();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) throw new Error("Choose a valid due date.");
  return { title, priority: input.priority as Priority, dueDate, notes: clampText(input.notes, 500) };
}

function validateLeave(input: { type: string; startDate: string; endDate: string; reason: string }) {
  if (!(LEAVE_TYPES as readonly string[]).includes(input.type)) throw new Error("Choose a leave type.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(input.endDate)) {
    throw new Error("Choose a start and end date.");
  }
  if (input.endDate < input.startDate) throw new Error("End date must be on or after the start date.");
  const reason = clampText(input.reason, 1000);
  if (reason.length < 4) throw new Error("Add a short reason for the leave.");
  return { type: input.type, startDate: input.startDate, endDate: input.endDate, reason };
}

function demoStore(): Store {
  return {
    mode: "demo",
    async bootstrap() {
      return snapshot("demo", await readDemoDb());
    },
    async updateProfile(patch) {
      return updateDemoDb((db) => {
        db.profile = applyProfile(db.profile, patch);
        return db.profile;
      });
    },
    async changePassword(current, next) {
      if (next.length < 6) throw new Error("Use a password of at least 6 characters.");
      if (current === next) throw new Error("Choose a different password.");
      await updateDemoDb((db) => {
        const saved = db.password || DEMO_PASSWORD;
        if (current !== saved) throw new Error("Current password is incorrect.");
        db.password = next;
      });
    },
    async saveFile(file) {
      assertUpload(file);
      const ext = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "").slice(0, 5) || "bin";
      const stored = `${crypto.randomUUID()}.${ext}`;
      await writeUpload(stored, file.bytes);
      return { url: `/api/files/${stored}`, name: file.name };
    },
    async saveCheckInSelfie(file) {
      assertUpload(file);
      const ext = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "").slice(0, 5) || "jpg";
      const stored = `${crypto.randomUUID()}.${ext}`;
      await writeUpload(stored, file.bytes);
      return `/api/files/${stored}`;
    },
    async markAttendance(status, input) {
      const cleanStatus = validateAttendanceStatus(status);
      if (cleanStatus === "present") throw new Error("Use check-in to mark Present attendance.");
      const clean = validateAttendanceInput(input);
      return updateDemoDb((db) => {
        const today = todayKey();
        if (db.attendance.some((row) => row.workDate === today && row.isDailyRecord)) {
          throw new Error("Attendance is already marked for today.");
        }
        const attendance: Attendance = {
          id: nid("att"),
          workDate: today,
          isDailyRecord: true,
          status: cleanStatus,
          ...clean,
          checkIn: null,
          checkOut: null,
          checkInLat: null,
          checkInLng: null,
          checkInPhoto: "",
          checkOutLat: null,
          checkOutLng: null,
          workMinutes: 0,
          checkoutPhotos: [],
        };
        db.attendance.unshift(attendance);
        return attendance;
      });
    },
    async checkIn(loc, photoUrl, input) {
      if (!loc) throw new Error("Turn on location permission to check in.");
      if (!photoUrl) throw new Error("Take a selfie before checking in.");
      const clean = validateAttendanceInput(input);
      return updateDemoDb((db) => {
        const today = todayKey();
        const existing = db.attendance.some(
          (row) => row.workDate === today && (row.isDailyRecord || (row.checkIn && !row.checkOut)),
        );
        if (existing) throw new Error("Attendance is already marked for today.");
        const attendance: Attendance = {
          id: nid("att"),
          workDate: today,
          isDailyRecord: true,
          status: "present",
          ...clean,
          checkIn: new Date().toISOString(),
          checkOut: null,
          checkInLat: loc.lat,
          checkInLng: loc.lng,
          checkInPhoto: photoUrl,
          checkOutLat: null,
          checkOutLng: null,
          workMinutes: null,
        };
        db.attendance.unshift(attendance);
        const notification = note("Checked in", "Your check-in was recorded and live tracking is on.", "attendance");
        db.notifications.unshift(notification);
        return { attendance, notification };
      });
    },
    async checkOut(loc, photos) {
      const checkoutPhotos = requireCheckoutPhotos(photos);
      return updateDemoDb((db) => {
        const row = requireTodayOpen(db);
        if ((db.visits ?? []).some((visit) => visit.attendanceId === row.id && !visit.checkOut)) {
          throw new Error("Check out from the active customer visit before ending attendance.");
        }
        const checkOut = new Date().toISOString();
        row.checkOut = checkOut;
        row.checkOutLat = loc?.lat ?? null;
        row.checkOutLng = loc?.lng ?? null;
        row.workMinutes = minutesBetween(row.checkIn!, checkOut);
        row.checkoutPhotos = checkoutPhotos;
        const notification = note("Checked out", `Your shift is closed. Working time: ${row.workMinutes} minutes.`, "attendance");
        db.notifications.unshift(notification);
        return { attendance: row, notification };
      });
    },
    async resetToday() {
      await updateDemoDb((db) => {
        const daily = db.attendance.find((row) => row.workDate === todayKey() && row.isDailyRecord);
        if (!daily) return;
        if (
          (db.visits ?? []).some((visit) => visit.attendanceId === daily.id) ||
          (db.expenses ?? []).some((expense) => expense.attendanceId === daily.id) ||
          (db.adHocOrders ?? []).some((order) => order.attendanceId === daily.id)
        ) {
          throw new Error("Today's attendance can't be reset after visits, orders, or expenses have been recorded.");
        }
        db.attendance = db.attendance.filter((row) => row.id !== daily.id);
      });
    },
    async createDistributor(input) {
      const clean = validateDistributor(input);
      return updateDemoDb((db) => {
        if ((db.distributors ?? []).some((item) => item.code.toLowerCase() === clean.code.toLowerCase())) {
          throw new Error("That distributor ID is already in use.");
        }
        const now = new Date().toISOString();
        const distributor: Distributor = {
          id: nid("distributor"),
          ...clean,
          lastVisitedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        db.distributors ??= [];
        db.distributors.unshift(distributor);
        return distributor;
      });
    },
    async updateDistributor(id, input) {
      const clean = validateDistributor(input);
      return updateDemoDb((db) => {
        const distributor = (db.distributors ?? []).find((item) => item.id === id);
        if (!distributor) throw new Error("Distributor not found.");
        if ((db.distributors ?? []).some((item) => item.id !== id && item.code.toLowerCase() === clean.code.toLowerCase())) {
          throw new Error("That distributor ID is already in use.");
        }
        Object.assign(distributor, clean, { updatedAt: new Date().toISOString() });
        return distributor;
      });
    },
    async startVisit(distributorId, loc) {
      return updateDemoDb((db) => {
        const attendance = requireTodayPresent(db);
        if (attendance.checkOut) throw new Error("Attendance is already checked out.");
        const visits = db.visits ?? [];
        const todayVisits = visits.filter((visit) => visit.attendanceId === attendance.id);
        if (todayVisits.some((visit) => !visit.checkOut)) {
          throw new Error("Check out from your current customer before starting another visit.");
        }
        if (todayVisits.length >= 5) throw new Error("Daily visit limit reached");
        if (todayVisits.some((visit) => visit.distributorId === distributorId)) {
          throw new Error("You have already visited this customer today.");
        }
        const distributor = (db.distributors ?? []).find((item) => item.id === distributorId);
        if (!distributor) throw new Error("Distributor not found.");
        const visit: CustomerVisit = {
          id: nid("visit"),
          attendanceId: attendance.id,
          distributorId: distributor.id,
          distributorName: distributor.name,
          checkIn: new Date().toISOString(),
          checkOut: null,
          checkInLat: loc?.lat ?? null,
          checkInLng: loc?.lng ?? null,
          checkOutLat: null,
          checkOutLng: null,
          durationMinutes: null,
          remarks: "",
          feedback: null,
          revisitDate: null,
          meetingTime: null,
          createdAt: new Date().toISOString(),
        };
        db.visits ??= [];
        db.visits.unshift(visit);
        return visit;
      });
    },
    async checkoutVisit(id, loc, input) {
      const clean = validateVisitCheckout(input);
      return updateDemoDb((db) => {
        const visit = (db.visits ?? []).find((item) => item.id === id);
        if (!visit) throw new Error("Customer visit not found.");
        if (visit.checkOut) throw new Error("This customer visit is already checked out.");
        const attendance = db.attendance.find((item) => item.id === visit.attendanceId);
        if (!attendance || attendance.workDate !== todayKey() || attendance.checkOut) {
          throw new Error("An active attendance record is required to check out this visit.");
        }
        const checkOut = new Date().toISOString();
        visit.checkOut = checkOut;
        visit.checkOutLat = loc?.lat ?? null;
        visit.checkOutLng = loc?.lng ?? null;
        visit.durationMinutes = minutesBetween(visit.checkIn, checkOut);
        visit.remarks = clean.remarks;
        visit.feedback = clean.feedback;
        visit.revisitDate = clean.revisitDate;
        visit.meetingTime = clean.meetingTime;
        const distributor = (db.distributors ?? []).find((item) => item.id === visit.distributorId);
        if (distributor) {
          distributor.lastVisitedAt = checkOut;
          distributor.updatedAt = checkOut;
        }
        return visit;
      });
    },
    async createExpense(input) {
      const clean = validateExpense(input);
      return updateDemoDb((db) => {
        const attendance = requireTodayPresent(db, clean.expenseDate);
        const expense: Expense = {
          id: nid("expense"),
          attendanceId: attendance.id,
          ...clean,
          createdAt: new Date().toISOString(),
        };
        db.expenses ??= [];
        db.expenses.unshift(expense);
        return expense;
      });
    },
    async createAdHocOrder(input) {
      const clean = validateAdHocOrder(input);
      return updateDemoDb((db) => {
        const attendance = requireTodayPresent(db);
        if (attendance.checkOut) throw new Error("Start an order before checking out of attendance.");
        const visit = (db.visits ?? []).find(
          (item) =>
            item.attendanceId === attendance.id &&
            item.distributorId === input.distributorId &&
            item.checkOut === null,
        );
        if (!visit) throw new Error("Start this customer's visit before adding an ad-hoc order.");
        const order: AdHocOrder = {
          id: nid("order"),
          attendanceId: attendance.id,
          visitId: visit.id,
          distributorId: visit.distributorId,
          ...clean,
          createdAt: new Date().toISOString(),
        };
        db.adHocOrders ??= [];
        db.adHocOrders.unshift(order);
        return order;
      });
    },
    async shareLocation(loc, live = false) {
      const address = live ? "Live location" : await reverseGeocode(loc.lat, loc.lng);
      return updateDemoDb((db) => {
        const location = {
          id: nid("loc"),
          lat: loc.lat,
          lng: loc.lng,
          label: live ? "Live" : "You are here",
          address,
          sharedAt: new Date().toISOString(),
        };
        db.locations.unshift(location);
        db.locations = db.locations.slice(0, 200);
        if (live) return { location, notification: null };
        const notification = note("Location shared", address, "attendance");
        db.notifications.unshift(notification);
        return { location, notification };
      });
    },
    async createTask(input) {
      const clean = validateTask(input);
      return updateDemoDb((db) => {
        const task: Task = { id: nid("task"), ...clean, status: "pending", createdAt: new Date().toISOString() };
        db.tasks.unshift(task);
        return task;
      });
    },
    async updateTask(id, status) {
      if (!TASK_STATUSES.includes(status)) throw new Error("That status is not valid.");
      return updateDemoDb((db) => {
        const task = db.tasks.find((item) => item.id === id);
        if (!task) throw new Error("Task not found.");
        task.status = status;
        const notification = note("Task updated", `${task.title} is now ${status.replace("_", " ")}.`, "task");
        db.notifications.unshift(notification);
        return { task, notification };
      });
    },
    async createReport(input) {
      const clean = cleanReport(input);
      return updateDemoDb((db) => {
        const report: Report = { id: nid("report"), ...clean, createdAt: new Date().toISOString() };
        db.reports.unshift(report);
        const notification = note("Report submitted", clean.title);
        db.notifications.unshift(notification);
        return { report, notification };
      });
    },
    async createLeave(input) {
      const clean = validateLeave(input);
      return updateDemoDb((db) => {
        const leave: LeaveRequest = {
          id: nid("leave"),
          ...clean,
          status: "pending",
          createdAt: new Date().toISOString(),
        };
        db.leaves.unshift(leave);
        const notification = note("Leave requested", `${clean.type} leave from ${clean.startDate} to ${clean.endDate} is pending.`, "leave");
        db.notifications.unshift(notification);
        return { leave, notification };
      });
    },
    async cancelLeave(id) {
      return updateDemoDb((db) => {
        const leave = db.leaves.find((item) => item.id === id);
        if (!leave) throw new Error("Leave request not found.");
        if (leave.status !== "pending") throw new Error("Only pending requests can be cancelled.");
        leave.status = "cancelled" satisfies LeaveStatus;
        return leave;
      });
    },
    async markNotifications(target) {
      return updateDemoDb((db) => {
        if (target === "all") db.notifications.forEach((item) => (item.read = true));
        else {
          const item = db.notifications.find((noteItem) => noteItem.id === target);
          if (!item) throw new Error("Notification not found.");
          item.read = true;
        }
        return [...db.notifications].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
      });
    },
    async loadSamples() {
      return updateDemoDb((db) => {
        if (db.tasks.length === 0) db.tasks.push(...sampleTasks());
        return snapshot("demo", db);
      });
    },
    async resetDemo() {
      const next = createSeed();
      await replaceDemoDb(next);
      return snapshot("demo", next);
    },
  };
}

type Row = Record<string, unknown>;

function mapProfile(row: Row): Bootstrap["profile"] {
  return {
    id: String(row.id),
    fullName: String(row.full_name ?? ""),
    email: String(row.email ?? ""),
    phone: String(row.phone ?? ""),
    department: String(row.department ?? ""),
    designation: String(row.designation ?? ""),
    employeeCode: String(row.employee_code ?? ""),
    city: String(row.city ?? ""),
    manager: String(row.manager ?? ""),
    joiningDate: row.joining_date ? String(row.joining_date).slice(0, 10) : "",
    avatarUrl: String(row.avatar_url ?? ""),
    locationSharing: row.location_sharing !== false,
    notifyTasks: row.notify_tasks !== false,
    notifyLeave: row.notify_leave !== false,
    notifyAttendance: row.notify_attendance !== false,
  };
}

function mapAttendance(row: Row): Attendance {
  const rawStatus = String(row.attendance_status ?? "present");
  const rawWorkType = String(row.work_type ?? "");
  const rawWorkingArea = String(row.working_area ?? "");
  const rawTravelMode = String(row.travel_mode ?? "");
  return {
    id: String(row.id),
    workDate: String(row.work_date),
    isDailyRecord: row.is_daily_record === true,
    status: ATTENDANCE_STATUSES.includes(rawStatus as AttendanceStatus) ? (rawStatus as AttendanceStatus) : "present",
    workType: WORK_TYPES.includes(rawWorkType as WorkType) ? (rawWorkType as WorkType) : null,
    workingArea: WORKING_AREAS.includes(rawWorkingArea as WorkingArea) ? (rawWorkingArea as WorkingArea) : null,
    travelMode: TRAVEL_MODES.includes(rawTravelMode as TravelMode) ? (rawTravelMode as TravelMode) : null,
    remarks: String(row.day_remarks ?? ""),
    checkIn: (row.check_in as string | null) ?? null,
    checkOut: (row.check_out as string | null) ?? null,
    checkInLat: (row.check_in_lat as number | null) ?? null,
    checkInLng: (row.check_in_lng as number | null) ?? null,
    checkInPhoto: String(row.check_in_photo ?? ""),
    checkOutLat: (row.check_out_lat as number | null) ?? null,
    checkOutLng: (row.check_out_lng as number | null) ?? null,
    workMinutes: (row.work_minutes as number | null) ?? null,
    checkoutPhotos: Array.isArray(row.checkout_photos) ? row.checkout_photos.map(String) : [],
  };
}

function mapDistributor(row: Row): Distributor {
  return {
    id: String(row.id),
    code: String(row.distributor_code ?? ""),
    name: String(row.name ?? ""),
    profileImage: String(row.profile_image ?? ""),
    mobile: String(row.mobile ?? ""),
    landline: String(row.landline ?? ""),
    address: String(row.address ?? ""),
    city: String(row.city ?? ""),
    email: String(row.email ?? ""),
    additionalInfo: String(row.additional_info ?? ""),
    lastVisitedAt: (row.last_visited_at as string | null) ?? null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapVisit(row: Row): CustomerVisit {
  const rawFeedback = String(row.feedback ?? "");
  return {
    id: String(row.id),
    attendanceId: String(row.attendance_id),
    distributorId: String(row.distributor_id),
    distributorName: String(row.distributor_name ?? ""),
    checkIn: String(row.check_in),
    checkOut: (row.check_out as string | null) ?? null,
    checkInLat: (row.check_in_lat as number | null) ?? null,
    checkInLng: (row.check_in_lng as number | null) ?? null,
    checkOutLat: (row.check_out_lat as number | null) ?? null,
    checkOutLng: (row.check_out_lng as number | null) ?? null,
    durationMinutes: (row.duration_minutes as number | null) ?? null,
    remarks: String(row.remarks ?? ""),
    feedback: VISIT_FEEDBACK.includes(rawFeedback as VisitFeedback) ? (rawFeedback as VisitFeedback) : null,
    revisitDate: (row.revisit_date as string | null) ?? null,
    meetingTime: (row.meeting_time as string | null) ?? null,
    createdAt: String(row.created_at),
  };
}

function mapExpense(row: Row): Expense {
  const rawCategory = String(row.category ?? "");
  const rawTravelMode = String(row.travel_mode ?? "");
  return {
    id: String(row.id),
    attendanceId: String(row.attendance_id),
    expenseDate: String(row.expense_date),
    category: EXPENSE_CATEGORIES.includes(rawCategory as ExpenseCategory) ? (rawCategory as ExpenseCategory) : "other",
    travelMode: TRAVEL_MODES.includes(rawTravelMode as TravelMode) ? (rawTravelMode as TravelMode) : null,
    startLocation: String(row.start_location ?? ""),
    destination: String(row.destination ?? ""),
    kilometers: Number(row.kilometers ?? 0),
    ratePerKm: Number(row.rate_per_km ?? 0),
    amount: Number(row.amount ?? 0),
    description: String(row.description ?? ""),
    receiptUrl: String(row.receipt_url ?? ""),
    receiptName: String(row.receipt_name ?? ""),
    createdAt: String(row.created_at),
  };
}

function mapAdHocOrder(row: Row): AdHocOrder {
  return {
    id: String(row.id),
    attendanceId: String(row.attendance_id),
    visitId: String(row.visit_id),
    distributorId: String(row.distributor_id),
    itemName: String(row.item_name ?? ""),
    quantity: Number(row.quantity ?? 0),
    unit: String(row.unit ?? ""),
    notes: String(row.notes ?? ""),
    createdAt: String(row.created_at),
  };
}

function mapLocation(row: Row) {
  return {
    id: String(row.id),
    lat: Number(row.lat),
    lng: Number(row.lng),
    label: String(row.label ?? "You are here"),
    address: String(row.address ?? ""),
    sharedAt: String(row.shared_at),
  };
}

function mapTask(row: Row): Task {
  return {
    id: String(row.id),
    title: String(row.title),
    priority: row.priority as Priority,
    status: row.status as TaskStatus,
    dueDate: String(row.due_date),
    notes: String(row.notes ?? ""),
    createdAt: String(row.created_at),
  };
}

function mapReport(row: Row): Report {
  const summary = String(row.summary ?? "");
  return {
    id: String(row.id),
    title: String(row.title),
    summary,
    completed: String(row.completed ?? summary),
    pendingWork: String(row.pending_work ?? ""),
    remarks: String(row.remarks ?? ""),
    attachmentName: String(row.attachment_name ?? ""),
    attachmentUrl: String(row.attachment_url ?? ""),
    createdAt: String(row.created_at),
  };
}

function mapLeave(row: Row): LeaveRequest {
  return {
    id: String(row.id),
    type: String(row.leave_type),
    startDate: String(row.start_date),
    endDate: String(row.end_date),
    reason: String(row.reason ?? ""),
    status: row.status as LeaveStatus,
    createdAt: String(row.created_at),
  };
}

function mapNotification(row: Row): AppNotification {
  return {
    id: String(row.id),
    title: String(row.title),
    body: String(row.body ?? ""),
    read: Boolean(row.is_read),
    kind: (["task", "leave", "attendance", "announcement", "general"].includes(String(row.kind))
      ? String(row.kind)
      : "general") as NotificationKind,
    createdAt: String(row.created_at),
  };
}

function unwrap<T>(result: { data: T; error: { message: string } | null }) {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

async function supabaseStore(access: string, refresh: string): Promise<Store> {
  const fresh = await freshAccess(access, refresh);
  const supabase = fresh.client;
  const user = await requireUser(supabase, fresh.access);
  const userId = user.id;

  async function ensureProfile() {
    const existing = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
    if (existing.error) throw new Error(existing.error.message);
    if (existing.data) return mapProfile(existing.data as Row);
    const inserted = unwrap(
      await supabase
        .from("profiles")
        .insert({
          id: userId,
          full_name: String(user.user_metadata?.full_name || user.email?.split("@")[0] || "Employee"),
          email: user.email ?? "",
          employee_code: `FT-${userId.replace(/-/g, "").slice(0, 6).toUpperCase()}`,
          department: "Field Operations",
          designation: "Field Executive",
        })
        .select("*")
        .single(),
    );
    return mapProfile(inserted as Row);
  }

  async function pushNote(title: string, body: string, kind: NotificationKind = "general") {
    const inserted = unwrap(
      await supabase
        .from("notifications")
        .insert({ user_id: userId, title, body, is_read: false, kind })
        .select("*")
        .single(),
    );
    return mapNotification(inserted as Row);
  }

  async function getDailyAttendance(workDate: string) {
    const result = await supabase
      .from("attendance")
      .select("*")
      .eq("user_id", userId)
      .eq("work_date", workDate)
      .eq("is_daily_record", true)
      .maybeSingle();
    if (result.error) throw new Error(result.error.message);
    return result.data as Row | null;
  }

  async function bootstrap(): Promise<Bootstrap> {
      const profile = await ensureProfile();
      const [attendance, distributors, visits, expenses, adHocOrders, locations, tasks, reports, leaves, notifications] = await Promise.all([
        supabase
          .from("attendance")
          .select("*")
          .eq("user_id", userId)
          .order("work_date", { ascending: false })
          .order("check_in", { ascending: false }),
        supabase.from("distributors").select("*").eq("user_id", userId).order("name"),
        supabase.from("customer_visits").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
        supabase.from("expenses").select("*").eq("user_id", userId).order("expense_date", { ascending: false }),
        supabase.from("ad_hoc_orders").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
        supabase.from("locations").select("*").eq("user_id", userId).order("shared_at", { ascending: false }),
        supabase.from("tasks").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
        supabase.from("reports").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
        supabase.from("leave_requests").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
        supabase.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      ]);
      for (const result of [attendance, distributors, visits, expenses, adHocOrders, locations, tasks, reports, leaves, notifications]) {
        if (result.error) throw new Error(result.error.message);
      }
      return {
        mode: "supabase",
        profile,
        attendance: (attendance.data ?? []).map((row) => mapAttendance(row as Row)),
        distributors: (distributors.data ?? []).map((row) => mapDistributor(row as Row)),
        visits: (visits.data ?? []).map((row) => mapVisit(row as Row)),
        expenses: (expenses.data ?? []).map((row) => mapExpense(row as Row)),
        adHocOrders: (adHocOrders.data ?? []).map((row) => mapAdHocOrder(row as Row)),
        locations: (locations.data ?? []).map((row) => mapLocation(row as Row)),
        tasks: (tasks.data ?? []).map((row) => mapTask(row as Row)),
        reports: (reports.data ?? []).map((row) => mapReport(row as Row)),
        leaves: (leaves.data ?? []).map((row) => mapLeave(row as Row)),
        notifications: (notifications.data ?? []).map((row) => mapNotification(row as Row)),
      };
  }

  return {
    mode: "supabase",
    bootstrap,
    async updateProfile(patch) {
      const updated = unwrap(
        await supabase.from("profiles").update(profileRow(patch)).eq("id", userId)
          .select("*")
          .single(),
      );
      return mapProfile(updated as Row);
    },
    async changePassword(current, next) {
      if (next.length < 6) throw new Error("Use a password of at least 6 characters.");
      if (!user.email) throw new Error("This account has no email.");
      const check = await anonClient().auth.signInWithPassword({ email: user.email, password: current });
      if (check.error) throw new Error("Current password is incorrect.");
      const { error } = await supabase.auth.updateUser({ password: next });
      if (error) throw new Error(error.message);
    },
    async saveFile(file) {
      assertUpload(file);
      const ext = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "").slice(0, 5) || "bin";
      const stored = `${userId}/${crypto.randomUUID()}.${ext}`;
      const uploaded = await supabase.storage.from("fieldtrack").upload(stored, file.bytes, {
        contentType: file.type,
        upsert: false,
      });
      if (uploaded.error) throw new Error(uploaded.error.message);
      const pub = supabase.storage.from("fieldtrack").getPublicUrl(stored);
      return { url: pub.data.publicUrl, name: file.name };
    },
    async saveCheckInSelfie(file) {
      assertUpload(file);
      const ext = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "").slice(0, 5) || "jpg";
      const stored = `${userId}/${crypto.randomUUID()}.${ext}`;
      const uploaded = await supabase.storage.from("fieldtrack-selfies").upload(stored, file.bytes, {
        contentType: file.type,
        upsert: false,
      });
      if (uploaded.error) throw new Error(uploaded.error.message);
      return stored;
    },
    async markAttendance(status, input) {
      const cleanStatus = validateAttendanceStatus(status);
      if (cleanStatus === "present") throw new Error("Use check-in to mark Present attendance.");
      const clean = validateAttendanceInput(input);
      const today = todayKey();
      const existing = await supabase
        .from("attendance")
        .select("id, is_daily_record, check_in, check_out")
        .eq("user_id", userId)
        .eq("work_date", today);
      if (existing.error) throw new Error(existing.error.message);
      if (
        existing.data?.some(
          (row) => row.is_daily_record || (row.check_in && !row.check_out),
        )
      ) {
        throw new Error("Attendance is already marked for today.");
      }
      const inserted = unwrap(
        await supabase
          .from("attendance")
          .insert({
            user_id: userId,
            work_date: today,
            is_daily_record: true,
            attendance_status: cleanStatus,
            work_type: clean.workType,
            working_area: clean.workingArea,
            travel_mode: clean.travelMode,
            day_remarks: clean.remarks,
            work_minutes: 0,
          })
          .select("*")
          .single(),
      );
      return mapAttendance(inserted as Row);
    },
    async checkIn(loc, photoUrl, input) {
      if (!loc) throw new Error("Turn on location permission to check in.");
      if (!photoUrl) throw new Error("Take a selfie before checking in.");
      const clean = validateAttendanceInput(input);
      const today = todayKey();
      const existing = await supabase
        .from("attendance")
        .select("id, is_daily_record, check_in, check_out")
        .eq("user_id", userId)
        .eq("work_date", today);
      if (existing.error) throw new Error(existing.error.message);
      if (
        existing.data?.some(
          (row) => row.is_daily_record || (row.check_in && !row.check_out),
        )
      ) {
        throw new Error("Attendance is already marked for today.");
      }
      const inserted = unwrap(
        await supabase
          .from("attendance")
          .insert({
            user_id: userId,
            work_date: today,
            is_daily_record: true,
            attendance_status: "present",
            work_type: clean.workType,
            working_area: clean.workingArea,
            travel_mode: clean.travelMode,
            day_remarks: clean.remarks,
            check_in: new Date().toISOString(),
            check_in_lat: loc.lat,
            check_in_lng: loc.lng,
            check_in_photo: photoUrl,
          })
          .select("*")
          .single(),
      );
      const notification = await pushNote("Checked in", "Your check-in was recorded and live tracking is on.", "attendance");
      return { attendance: mapAttendance(inserted as Row), notification };
    },
    async checkOut(loc, photos) {
      const checkoutPhotos = requireCheckoutPhotos(photos);
      const today = todayKey();
      const existing = await supabase.from("attendance").select("*").eq("user_id", userId).eq("work_date", today);
      if (existing.error) throw new Error(existing.error.message);
      const current = existing.data?.find((row) => row.is_daily_record) ??
        existing.data?.find((row) => row.check_in && !row.check_out);
      if (!current?.check_in) throw new Error("Check in before checking out.");
      if (current.check_out) throw new Error("You already checked out today.");
      const activeVisit = await supabase
        .from("customer_visits")
        .select("id")
        .eq("attendance_id", current.id)
        .is("check_out", null)
        .limit(1);
      if (activeVisit.error) throw new Error(activeVisit.error.message);
      if ((activeVisit.data ?? []).length > 0) {
        throw new Error("Check out from the active customer visit before ending attendance.");
      }
      const checkOut = new Date().toISOString();
      const updated = unwrap(
        await supabase
          .from("attendance")
          .update({
            check_out: checkOut,
            check_out_lat: loc?.lat ?? null,
            check_out_lng: loc?.lng ?? null,
            work_minutes: minutesBetween(String(current.check_in), checkOut),
            checkout_photos: checkoutPhotos,
          })
          .eq("id", current.id)
          .select("*")
          .single(),
      );
      const attendance = mapAttendance(updated as Row);
      const notification = await pushNote(
        "Checked out",
        `Your shift is closed. Working time: ${attendance.workMinutes ?? 0} minutes.`,
        "attendance",
      );
      return { attendance, notification };
    },
    async resetToday() {
      throw new Error("Resetting a shift is available in the local demo only.");
    },
    async createDistributor(input) {
      const clean = validateDistributor(input);
      const inserted = await supabase
        .from("distributors")
        .insert({ user_id: userId, ...clean })
        .select("*")
        .single();
      if (inserted.error) {
        if (inserted.error.message.toLowerCase().includes("duplicate")) {
          throw new Error("That distributor ID is already in use.");
        }
        throw new Error(inserted.error.message);
      }
      return mapDistributor(inserted.data as Row);
    },
    async updateDistributor(id, input) {
      const clean = validateDistributor(input);
      const updated = await supabase
        .from("distributors")
        .update({ ...clean, updated_at: new Date().toISOString() })
        .eq("id", id)
        .eq("user_id", userId)
        .select("*")
        .single();
      if (updated.error) {
        if (updated.error.message.toLowerCase().includes("duplicate")) {
          throw new Error("That distributor ID is already in use.");
        }
        throw new Error(updated.error.message);
      }
      return mapDistributor(updated.data as Row);
    },
    async startVisit(distributorId, loc) {
      const attendance = await getDailyAttendance(todayKey());
      if (!attendance || attendance.attendance_status !== "present" || !attendance.check_in) {
        throw new Error("Mark Present attendance before starting a customer visit.");
      }
      if (attendance.check_out) throw new Error("Attendance is already checked out.");
      const visits = await supabase
        .from("customer_visits")
        .select("id, distributor_id, check_out")
        .eq("attendance_id", attendance.id);
      if (visits.error) throw new Error(visits.error.message);
      if ((visits.data ?? []).some((visit) => !visit.check_out)) {
        throw new Error("Check out from your current customer before starting another visit.");
      }
      if ((visits.data ?? []).length >= 5) throw new Error("Daily visit limit reached");
      if ((visits.data ?? []).some((visit) => visit.distributor_id === distributorId)) {
        throw new Error("You have already visited this customer today.");
      }
      const distributor = await supabase
        .from("distributors")
        .select("id, name")
        .eq("id", distributorId)
        .eq("user_id", userId)
        .maybeSingle();
      if (distributor.error) throw new Error(distributor.error.message);
      if (!distributor.data) throw new Error("Distributor not found.");
      const inserted = unwrap(
        await supabase
          .from("customer_visits")
          .insert({
            user_id: userId,
            attendance_id: attendance.id,
            distributor_id: distributor.data.id,
            distributor_name: distributor.data.name,
            check_in: new Date().toISOString(),
            check_in_lat: loc?.lat ?? null,
            check_in_lng: loc?.lng ?? null,
          })
          .select("*")
          .single(),
      );
      return mapVisit(inserted as Row);
    },
    async checkoutVisit(id, loc, input) {
      const clean = validateVisitCheckout(input);
      const existing = await supabase
        .from("customer_visits")
        .select("*")
        .eq("id", id)
        .eq("user_id", userId)
        .maybeSingle();
      if (existing.error) throw new Error(existing.error.message);
      if (!existing.data) throw new Error("Customer visit not found.");
      if (existing.data.check_out) throw new Error("This customer visit is already checked out.");
      const attendance = await getDailyAttendance(todayKey());
      if (!attendance || attendance.id !== existing.data.attendance_id || attendance.check_out) {
        throw new Error("An active attendance record is required to check out this visit.");
      }
      const checkOut = new Date().toISOString();
      const updated = await supabase
        .from("customer_visits")
        .update({
          check_out: checkOut,
          check_out_lat: loc?.lat ?? null,
          check_out_lng: loc?.lng ?? null,
          duration_minutes: minutesBetween(String(existing.data.check_in), checkOut),
          remarks: clean.remarks,
          feedback: clean.feedback,
          revisit_date: clean.revisitDate,
          meeting_time: clean.meetingTime,
        })
        .eq("id", id)
        .eq("user_id", userId)
        .is("check_out", null)
        .select("*")
        .maybeSingle();
      if (updated.error) throw new Error(updated.error.message);
      if (!updated.data) throw new Error("This customer visit has already been checked out.");
      return mapVisit(updated.data as Row);
    },
    async createExpense(input) {
      const clean = validateExpense(input);
      const attendance = await getDailyAttendance(clean.expenseDate);
      if (!attendance || attendance.attendance_status !== "present" || !attendance.check_in) {
        throw new Error("An expense needs a Present attendance record for that date.");
      }
      const inserted = unwrap(
        await supabase
          .from("expenses")
          .insert({ user_id: userId, attendance_id: attendance.id, ...clean })
          .select("*")
          .single(),
      );
      return mapExpense(inserted as Row);
    },
    async createAdHocOrder(input) {
      const clean = validateAdHocOrder(input);
      const attendance = await getDailyAttendance(todayKey());
      if (!attendance || attendance.attendance_status !== "present" || !attendance.check_in) {
        throw new Error("Mark Present attendance before adding an ad-hoc order.");
      }
      if (attendance.check_out) throw new Error("Start an order before checking out of attendance.");
      const visit = await supabase
        .from("customer_visits")
        .select("id, distributor_id")
        .eq("attendance_id", attendance.id)
        .eq("distributor_id", input.distributorId)
        .is("check_out", null)
        .maybeSingle();
      if (visit.error) throw new Error(visit.error.message);
      if (!visit.data) throw new Error("Start this customer's visit before adding an ad-hoc order.");
      const inserted = unwrap(
        await supabase
          .from("ad_hoc_orders")
          .insert({
            user_id: userId,
            attendance_id: attendance.id,
            visit_id: visit.data.id,
            distributor_id: visit.data.distributor_id,
            ...clean,
          })
          .select("*")
          .single(),
      );
      return mapAdHocOrder(inserted as Row);
    },
    async shareLocation(loc, live = false) {
      const address = live ? "Live location" : await reverseGeocode(loc.lat, loc.lng);
      const inserted = unwrap(
        await supabase
          .from("locations")
          .insert({
            user_id: userId,
            lat: loc.lat,
            lng: loc.lng,
            label: live ? "Live" : "You are here",
            address,
            shared_at: new Date().toISOString(),
          })
          .select("*")
          .single(),
      );
      if (live) return { location: mapLocation(inserted as Row), notification: null };
      const notification = await pushNote("Location shared", address, "attendance");
      return { location: mapLocation(inserted as Row), notification };
    },
    async createTask(input) {
      const clean = validateTask(input);
      const inserted = unwrap(
        await supabase
          .from("tasks")
          .insert({
            user_id: userId,
            title: clean.title,
            priority: clean.priority,
            status: "pending",
            due_date: clean.dueDate,
            notes: clean.notes,
          })
          .select("*")
          .single(),
      );
      return mapTask(inserted as Row);
    },
    async updateTask(id, status) {
      if (!TASK_STATUSES.includes(status)) throw new Error("That status is not valid.");
      const updated = unwrap(
        await supabase.from("tasks").update({ status }).eq("id", id).eq("user_id", userId).select("*").single(),
      );
      const task = mapTask(updated as Row);
      const notification = await pushNote("Task updated", `${task.title} is now ${status.replace("_", " ")}.`, "task");
      return { task, notification };
    },
    async createReport(input) {
      const clean = cleanReport(input);
      const inserted = unwrap(
        await supabase
          .from("reports")
          .insert({
            user_id: userId,
            title: clean.title,
            summary: clean.summary,
            completed: clean.completed,
            pending_work: clean.pendingWork,
            remarks: clean.remarks,
            attachment_name: clean.attachmentName,
            attachment_url: clean.attachmentUrl,
          })
          .select("*")
          .single(),
      );
      const notification = await pushNote("Report submitted", clean.title);
      return { report: mapReport(inserted as Row), notification };
    },
    async createLeave(input) {
      const clean = validateLeave(input);
      const inserted = unwrap(
        await supabase
          .from("leave_requests")
          .insert({
            user_id: userId,
            leave_type: clean.type,
            start_date: clean.startDate,
            end_date: clean.endDate,
            reason: clean.reason,
            status: "pending",
          })
          .select("*")
          .single(),
      );
      const notification = await pushNote(
        "Leave requested",
        `${clean.type} leave from ${clean.startDate} to ${clean.endDate} is pending.`,
        "leave",
      );
      return { leave: mapLeave(inserted as Row), notification };
    },
    async cancelLeave(id) {
      const existing = await supabase.from("leave_requests").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
      if (existing.error) throw new Error(existing.error.message);
      if (!existing.data) throw new Error("Leave request not found.");
      if (existing.data.status !== "pending") throw new Error("Only pending requests can be cancelled.");
      const updated = unwrap(
        await supabase.from("leave_requests").update({ status: "cancelled" }).eq("id", id).select("*").single(),
      );
      return mapLeave(updated as Row);
    },
    async markNotifications(target) {
      if (target === "all") {
        const updated = await supabase.from("notifications").update({ is_read: true }).eq("user_id", userId).eq("is_read", false);
        if (updated.error) throw new Error(updated.error.message);
      } else {
        const updated = await supabase.from("notifications").update({ is_read: true }).eq("id", target).eq("user_id", userId);
        if (updated.error) throw new Error(updated.error.message);
      }
      const all = unwrap(
        await supabase.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      );
      return (all as Row[]).map(mapNotification);
    },
    async loadSamples() {
      const existing = await supabase.from("tasks").select("id").eq("user_id", userId).limit(1);
      if (existing.error) throw new Error(existing.error.message);
      if ((existing.data ?? []).length === 0) {
        const rows = sampleTasks().map((task) => ({
          user_id: userId,
          title: task.title,
          priority: task.priority,
          status: task.status,
          due_date: task.dueDate,
          notes: task.notes,
          created_at: task.createdAt,
        }));
        const inserted = await supabase.from("tasks").insert(rows);
        if (inserted.error) throw new Error(inserted.error.message);
        await pushNote("Sample tasks added", "Visit Customer A, Update Report, and Team Meeting are on your list.", "task");
      }
      return bootstrap();
    },
    async resetDemo() {
      throw new Error("Demo reset is only available for the local demo account.");
    },
  };
}

export async function createStore(session: Session): Promise<Store> {
  if (session.mode === "demo") return demoStore();
  return supabaseStore(session.access, session.refresh);
}
