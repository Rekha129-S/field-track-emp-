import fs from "fs/promises";
import path from "path";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  ADMIN_USER_ID,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  DEMO_USER_ID,
} from "../constants";
import { todayKey } from "../format";
import { completeProfile } from "../normalize";
import { createSeed } from "../seed";
import type {
  AppNotification,
  Attendance,
  Database,
  LeaveRequest,
  LocationPing,
  Report,
  Task,
} from "../types";

export type Role = "admin" | "employee";

export type Staff = {
  id: string;
  role: Role;
  email: string;
  password: string;
  status: "active" | "inactive";
  fullName: string;
  phone: string;
  department: string;
  designation: string;
  employeeCode: string;
  city: string;
  managerId: string | null;
};

export type Department = { id: string; name: string };
export type OrgSettings = { companyName: string; lateAfter: string };

type WithUser<T> = T & { userId: string };

export type Org = {
  settings: OrgSettings;
  departments: Department[];
  staff: Staff[];
  attendance: WithUser<Attendance>[];
  locations: WithUser<LocationPing>[];
  tasks: WithUser<Task>[];
  reports: WithUser<Report>[];
  leaves: WithUser<LeaveRequest>[];
  notifications: WithUser<AppNotification>[];
};

const FILE = path.join(process.cwd(), "data", "org.json");
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function tag<T>(userId: string, rows: T[]): WithUser<T>[] {
  return rows.map((row) => ({ ...row, userId }));
}

function atTime(hours: number, minutes: number) {
  const next = new Date();
  next.setHours(hours, minutes, 0, 0);
  return next.toISOString();
}

export const STAFF_IDS = {
  admin: ADMIN_USER_ID,
  rekha: DEMO_USER_ID,
  arjun: "00000000-0000-4000-8000-000000000002",
  meera: "00000000-0000-4000-8000-000000000003",
  imran: "00000000-0000-4000-8000-000000000004",
  divya: "00000000-0000-4000-8000-000000000005",
};

export function createOrg(): Org {
  const rekha = createSeed();
  const today = todayKey();
  const now = new Date().toISOString();
  const staff: Staff[] = [
    {
      id: STAFF_IDS.admin,
      role: "admin",
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      status: "active",
      fullName: "Anitha Rao",
      phone: "+91 98450 10001",
      department: "Management",
      designation: "Operations Manager",
      employeeCode: "FT-1001",
      city: "Bengaluru",
      managerId: null,
    },
    {
      id: STAFF_IDS.rekha,
      role: "employee",
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
      status: "active",
      fullName: "Rekha Sharma",
      phone: "+91 98450 11220",
      department: "Field Operations",
      designation: "Field Executive",
      employeeCode: "FT-1042",
      city: "Bengaluru",
      managerId: STAFF_IDS.admin,
    },
    {
      id: STAFF_IDS.arjun,
      role: "employee",
      email: "arjun@fieldtrack.app",
      password: DEMO_PASSWORD,
      status: "active",
      fullName: "Arjun Patel",
      phone: "+91 98450 22011",
      department: "Field Operations",
      designation: "Field Executive",
      employeeCode: "FT-1108",
      city: "Bengaluru",
      managerId: STAFF_IDS.admin,
    },
    {
      id: STAFF_IDS.meera,
      role: "employee",
      email: "meera@fieldtrack.app",
      password: DEMO_PASSWORD,
      status: "active",
      fullName: "Meera Nair",
      phone: "+91 98450 33022",
      department: "Sales",
      designation: "Field Executive",
      employeeCode: "FT-1184",
      city: "Bengaluru",
      managerId: STAFF_IDS.admin,
    },
    {
      id: STAFF_IDS.imran,
      role: "employee",
      email: "imran@fieldtrack.app",
      password: DEMO_PASSWORD,
      status: "active",
      fullName: "Imran Khan",
      phone: "+91 98450 44033",
      department: "Field Operations",
      designation: "Field Executive",
      employeeCode: "FT-1210",
      city: "Bengaluru",
      managerId: STAFF_IDS.admin,
    },
    {
      id: STAFF_IDS.divya,
      role: "employee",
      email: "divya@fieldtrack.app",
      password: DEMO_PASSWORD,
      status: "active",
      fullName: "Divya Rao",
      phone: "+91 98450 55044",
      department: "Sales",
      designation: "Field Executive",
      employeeCode: "FT-1266",
      city: "Bengaluru",
      managerId: STAFF_IDS.admin,
    },
  ];

  const checkOut = atTime(17, 40);
  const checkInEarly = atTime(9, 0);
  const workMinutes = Math.round((new Date(checkOut).getTime() - new Date(checkInEarly).getTime()) / 60000);

  return {
    settings: { companyName: "FieldTrack", lateAfter: "09:45" },
    departments: [
      { id: "dept-field", name: "Field Operations" },
      { id: "dept-sales", name: "Sales" },
      { id: "dept-mgmt", name: "Management" },
    ],
    staff,
    attendance: [
      ...tag(STAFF_IDS.rekha, rekha.attendance),
      {
        id: "att-arjun-today",
        userId: STAFF_IDS.arjun,
        workDate: today,
        checkIn: atTime(9, 12),
        checkOut: null,
        checkInLat: 12.9352,
        checkInLng: 77.6245,
        checkOutLat: null,
        checkOutLng: null,
        workMinutes: null,
      },
      {
        id: "att-meera-today",
        userId: STAFF_IDS.meera,
        workDate: today,
        checkIn: atTime(10, 8),
        checkOut: null,
        checkInLat: 12.9784,
        checkInLng: 77.6408,
        checkOutLat: null,
        checkOutLng: null,
        workMinutes: null,
      },
      {
        id: "att-divya-today",
        userId: STAFF_IDS.divya,
        workDate: today,
        checkIn: checkInEarly,
        checkOut,
        checkInLat: 12.9698,
        checkInLng: 77.7499,
        checkOutLat: 12.9698,
        checkOutLng: 77.75,
        workMinutes,
      },
    ],
    locations: [
      ...tag(STAFF_IDS.rekha, rekha.locations),
      {
        id: "loc-arjun",
        userId: STAFF_IDS.arjun,
        lat: 12.9352,
        lng: 77.6245,
        label: "Live",
        address: "Koramangala, Bengaluru",
        sharedAt: now,
      },
      {
        id: "loc-meera",
        userId: STAFF_IDS.meera,
        lat: 12.9784,
        lng: 77.6408,
        label: "Live",
        address: "Indiranagar, Bengaluru",
        sharedAt: now,
      },
      {
        id: "loc-imran",
        userId: STAFF_IDS.imran,
        lat: 12.9165,
        lng: 77.6101,
        label: "Last seen",
        address: "Jayanagar, Bengaluru",
        sharedAt: new Date(Date.now() - 26 * 3600_000).toISOString(),
      },
      {
        id: "loc-divya",
        userId: STAFF_IDS.divya,
        lat: 12.9698,
        lng: 77.7499,
        label: "Checked out",
        address: "Whitefield, Bengaluru",
        sharedAt: checkOut,
      },
    ],
    tasks: [
      ...tag(STAFF_IDS.rekha, rekha.tasks),
      {
        id: "task-arjun-1",
        userId: STAFF_IDS.arjun,
        title: "Install router at Koramangala",
        priority: "high",
        status: "in_progress",
        dueDate: today,
        notes: "Customer expects the line live before 4 PM.",
        createdAt: new Date(Date.now() - 5 * 3600_000).toISOString(),
      },
      {
        id: "task-meera-1",
        userId: STAFF_IDS.meera,
        title: "Collect signed quotation",
        priority: "medium",
        status: "pending",
        dueDate: today,
        notes: "Indiranagar retail counter.",
        createdAt: new Date(Date.now() - 4 * 3600_000).toISOString(),
      },
      {
        id: "task-divya-1",
        userId: STAFF_IDS.divya,
        title: "Whitefield handover",
        priority: "low",
        status: "completed",
        dueDate: today,
        notes: "Photos uploaded.",
        createdAt: new Date(Date.now() - 8 * 3600_000).toISOString(),
      },
    ],
    reports: tag(STAFF_IDS.rekha, rekha.reports),
    leaves: tag(STAFF_IDS.rekha, rekha.leaves),
    notifications: [
      ...tag(STAFF_IDS.rekha, rekha.notifications),
      {
        id: "note-admin-late",
        userId: STAFF_IDS.admin,
        title: "Late check-in",
        body: "Meera Nair checked in after 09:45.",
        kind: "attendance",
        read: false,
        createdAt: now,
      },
    ],
  };
}

type OrgModel = {
  findOne: (query: { key: string }) => { lean: () => Promise<{ payload?: Org } | null> };
  updateOne: (query: { key: string }, doc: { key: string; payload: Org }, opts: { upsert: boolean }) => Promise<unknown>;
};

async function mongoModel() {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;
  const load = new Function("name", "return import(name)") as (name: string) => Promise<{
    default: {
      connection: { readyState: number };
      connect: (uri: string) => Promise<unknown>;
      models: Record<string, OrgModel>;
      model: (name: string, schema: unknown) => OrgModel;
      Schema: { new (def: object, opts: object): unknown; Types: { Mixed: unknown } };
    };
  }>;
  const mongoose = (await load("mongoose")).default;
  if (mongoose.connection.readyState === 0) await mongoose.connect(uri);
  return (
    mongoose.models.FieldOrg ||
    mongoose.model(
      "FieldOrg",
      new mongoose.Schema({ key: String, payload: mongoose.Schema.Types.Mixed }, { collection: "field_org" }),
    )
  );
}

async function readStored(): Promise<Org | null> {
  const Model = await mongoModel();
  if (Model) {
    const doc = (await Model.findOne({ key: "main" }).lean()) as { payload?: Org } | null;
    return doc?.payload ?? null;
  }
  try {
    const raw = await fs.readFile(FILE, "utf8");
    return JSON.parse(raw) as Org;
  } catch {
    return null;
  }
}

async function writeStored(org: Org) {
  const Model = await mongoModel();
  if (Model) {
    await Model.updateOne({ key: "main" }, { key: "main", payload: org }, { upsert: true });
    return;
  }
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(org, null, 2));
}

async function ensure(): Promise<Org> {
  const existing = await readStored();
  if (existing?.staff?.length) return existing;
  const seed = createOrg();
  await writeStored(seed);
  return seed;
}

export function readOrg() {
  return enqueue(() => ensure());
}

export function updateOrg<T>(mutator: (org: Org) => T) {
  return enqueue(async () => {
    const org = await ensure();
    const result = mutator(org);
    await writeStored(org);
    return result;
  });
}

function strip<T extends { userId: string }>(row: T): Omit<T, "userId"> {
  const copy = { ...row };
  delete (copy as { userId?: string }).userId;
  return copy;
}

export function sliceFor(org: Org, userId: string): Database {
  const user = org.staff.find((person) => person.id === userId && person.role === "employee");
  if (!user) throw new Error("Employee account not found.");
  const manager = org.staff.find((person) => person.id === user.managerId);
  return {
    profile: completeProfile({
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      department: user.department,
      designation: user.designation,
      employeeCode: user.employeeCode,
      city: user.city,
      manager: manager?.fullName ?? "",
    }),
    attendance: org.attendance.filter((row) => row.userId === userId).map(strip),
    locations: org.locations.filter((row) => row.userId === userId).map(strip),
    tasks: org.tasks.filter((row) => row.userId === userId).map(strip),
    reports: org.reports.filter((row) => row.userId === userId).map(strip),
    leaves: org.leaves.filter((row) => row.userId === userId).map(strip),
    notifications: org.notifications.filter((row) => row.userId === userId).map(strip),
  };
}

export function applySlice(org: Org, userId: string, db: Database) {
  const user = org.staff.find((person) => person.id === userId);
  if (!user) throw new Error("Employee account not found.");
  user.fullName = db.profile.fullName;
  user.phone = db.profile.phone;
  user.department = db.profile.department;
  user.designation = db.profile.designation;
  user.city = db.profile.city;
  const manager = org.staff.find(
    (person) => person.fullName.trim().toLowerCase() === db.profile.manager.trim().toLowerCase(),
  );
  if (manager) user.managerId = manager.id;
  const replace = <T extends { userId: string }>(rows: T[], next: Omit<T, "userId">[]) => [
    ...rows.filter((row) => row.userId !== userId),
    ...next.map((row) => ({ ...row, userId }) as T),
  ];
  org.attendance = replace(org.attendance, db.attendance);
  org.locations = replace(org.locations, db.locations);
  org.tasks = replace(org.tasks, db.tasks);
  org.reports = replace(org.reports, db.reports);
  org.leaves = replace(org.leaves, db.leaves);
  org.notifications = replace(org.notifications, db.notifications);
}

export function readUserSlice(userId: string) {
  return enqueue(async () => sliceFor(await ensure(), userId));
}

export function updateUserSlice<T>(userId: string, mutator: (db: Database) => T) {
  return enqueue(async () => {
    const org = await ensure();
    const db = sliceFor(org, userId);
    const result = mutator(db);
    applySlice(org, userId, db);
    await writeStored(org);
    return result;
  });
}

export async function findStaff(email: string, password: string) {
  const org = await readOrg();
  return org.staff.find(
    (person) => person.email.toLowerCase() === email && person.password === password && person.status === "active",
  );
}

export function publicStaff(org: Org) {
  return org.staff.map(({ password: _password, ...person }) => person);
}
