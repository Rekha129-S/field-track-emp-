import { DEMO_USER_ID } from "./constants";
import { addDays, todayKey } from "./format";
import type { Database } from "./types";

function atTime(day: Date, hours: number, minutes: number) {
  const next = new Date(day);
  next.setHours(hours, minutes, 0, 0);
  return next.toISOString();
}

function seedCheckInIso() {
  const now = new Date();
  const nine = new Date();
  nine.setHours(9, 15, 0, 0);
  if (now.getTime() > nine.getTime() + 60_000) return nine.toISOString();
  return new Date(now.getTime() - 30 * 60_000).toISOString();
}

function previousWorkdays(count: number) {
  const days: Date[] = [];
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);
  cursor.setDate(cursor.getDate() - 1);
  while (days.length < count) {
    const weekday = cursor.getDay();
    if (weekday !== 0 && weekday !== 6) days.push(new Date(cursor));
    cursor.setDate(cursor.getDate() - 1);
  }
  return days;
}

export function createSeed(): Database {
  const today = new Date();
  const history = previousWorkdays(6).map((day, index) => {
    const checkIn = atTime(day, 9, 2 + index);
    const checkOut = atTime(day, 18, 5 + index);
    const workMinutes = Math.round(
      (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 60000,
    );
    return {
      id: `att-history-${index + 1}`,
      workDate: todayKey(day),
      checkIn,
      checkOut,
      checkInLat: 12.9716,
      checkInLng: 77.5946,
      checkOutLat: 12.975,
      checkOutLng: 77.599,
      workMinutes,
    };
  });

  return {
    profile: {
      id: DEMO_USER_ID,
      fullName: "Rekha Sharma",
      email: "rekha@fieldtrack.app",
      phone: "+91 98450 11220",
      department: "Field Operations",
      designation: "Field Executive",
      employeeCode: "FT-1042",
      city: "Bengaluru",
      manager: "Anitha Rao",
      joiningDate: "2024-04-01",
      avatarUrl: "",
      locationSharing: true,
      notifyTasks: true,
      notifyLeave: true,
      notifyAttendance: true,
    },
    attendance: history,
    distributors: [],
    visits: [],
    expenses: [],
    adHocOrders: [],
    locations: [
      {
        id: "loc-seed",
        lat: 12.9716,
        lng: 77.5946,
        label: "You are here",
        address: "Bengaluru, Karnataka, India",
        sharedAt: seedCheckInIso(),
      },
    ],
    tasks: [
      {
        id: "task-visit-a",
        title: "Visit Customer A",
        priority: "high",
        status: "pending",
        dueDate: todayKey(today),
        notes: "Meet the store manager and confirm the installation slot.",
        createdAt: new Date(Date.now() - 3600_000).toISOString(),
      },
      {
        id: "task-report",
        title: "Update Report",
        priority: "medium",
        status: "pending",
        dueDate: todayKey(today),
        notes: "Add photos and the customer sign-off to yesterday's visit.",
        createdAt: new Date(Date.now() - 7200_000).toISOString(),
      },
      {
        id: "task-meeting",
        title: "Team Meeting",
        priority: "low",
        status: "pending",
        dueDate: todayKey(today),
        notes: "Evening sync with the field team at 5:30 PM.",
        createdAt: new Date(Date.now() - 10800_000).toISOString(),
      },
      {
        id: "task-photos",
        title: "Collect site photos",
        priority: "medium",
        status: "completed",
        dueDate: addDays(-1),
        notes: "Uploaded to the shared folder.",
        createdAt: new Date(Date.now() - 86400_000).toISOString(),
      },
    ],
    reports: [
      {
        id: "report-seed",
        title: "Koramangala site visit",
        summary:
          "Completed the equipment check, collected the customer signature, and flagged a loose network cable for replacement.",
        completed: "Equipment check and customer signature.",
        pendingWork: "Replace the loose network cable.",
        remarks: "Customer asked for a follow-up visit.",
        attachmentName: "",
        attachmentUrl: "",
        createdAt: new Date(Date.now() - 86400_000).toISOString(),
      },
    ],
    leaves: [
      {
        id: "leave-pending",
        type: "Annual",
        startDate: addDays(7),
        endDate: addDays(9),
        reason: "Family function out of town.",
        status: "pending",
        createdAt: new Date(Date.now() - 172800_000).toISOString(),
      },
      {
        id: "leave-approved",
        type: "Sick",
        startDate: addDays(-20),
        endDate: addDays(-19),
        reason: "Fever and rest advised by the clinic.",
        status: "approved",
        createdAt: new Date(Date.now() - 20 * 86400_000).toISOString(),
      },
    ],
    notifications: [
      {
        id: "note-task",
        title: "New high-priority task",
        body: "Visit Customer A was assigned to you for today.",
        kind: "task",
        read: false,
        createdAt: new Date(Date.now() - 50 * 60_000).toISOString(),
      },
      {
        id: "note-leave",
        title: "Leave request received",
        body: "Your annual leave request is pending manager review.",
        kind: "leave",
        read: false,
        createdAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
      },
      {
        id: "note-checkin",
        title: "Ready for today",
        body: "Check in when your shift starts. Location permission is required.",
        kind: "attendance",
        read: true,
        createdAt: seedCheckInIso(),
      },
    ],
  };
}

export function sampleTasks(now = new Date()) {
  return [
    {
      id: `task-${crypto.randomUUID().slice(0, 8)}`,
      title: "Visit Customer A",
      priority: "high" as const,
      status: "pending" as const,
      dueDate: todayKey(now),
      notes: "Meet the store manager and confirm the installation slot.",
      createdAt: new Date(now.getTime() - 3600_000).toISOString(),
    },
    {
      id: `task-${crypto.randomUUID().slice(0, 8)}`,
      title: "Update Report",
      priority: "medium" as const,
      status: "pending" as const,
      dueDate: todayKey(now),
      notes: "Add the customer sign-off from the last visit.",
      createdAt: new Date(now.getTime() - 7200_000).toISOString(),
    },
    {
      id: `task-${crypto.randomUUID().slice(0, 8)}`,
      title: "Team Meeting",
      priority: "low" as const,
      status: "pending" as const,
      dueDate: todayKey(now),
      notes: "Evening sync with the field team.",
      createdAt: new Date(now.getTime() - 10800_000).toISOString(),
    },
  ];
}
