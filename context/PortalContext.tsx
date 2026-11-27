"use client";

import { api, getPosition, hasNativeLocationBridge, requirePosition } from "@/lib/api";
import { distanceMeters, notificationAllowed, todayKey, withinWorkingHours } from "@/lib/format";
import type {
  AdHocOrder,
  AdHocOrderInput,
  AppNotification,
  Attendance,
  AttendanceInput,
  AttendanceStatus,
  Bootstrap,
  CustomerVisit,
  Distributor,
  DistributorInput,
  Expense,
  ExpenseInput,
  LeaveRequest,
  Priority,
  Profile,
  ProfilePatch,
  Report,
  Task,
  TaskStatus,
  VisitCheckoutInput,
} from "@/lib/types";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

type Toast = { kind: "ok" | "err"; text: string };

type PortalContextValue = {
  data: Bootstrap | null;
  loadError: string | null;
  pending: string | null;
  toast: Toast | null;
  dismissToast: () => void;
  today: Attendance | null;
  unread: number;
  tracking: "off" | "live" | "blocked";
  workingHoursOpen: boolean;
  checkIn: (photo: File, input: AttendanceInput) => Promise<boolean>;
  markAttendance: (status: Exclude<AttendanceStatus, "present">, input: AttendanceInput) => Promise<boolean>;
  checkOut: (photos: File[]) => Promise<boolean>;
  resetToday: () => Promise<boolean>;
  createDistributor: (input: DistributorInput) => Promise<boolean>;
  updateDistributor: (id: string, input: DistributorInput) => Promise<boolean>;
  startVisit: (distributorId: string) => Promise<boolean>;
  checkoutVisit: (id: string, input: VisitCheckoutInput) => Promise<boolean>;
  createExpense: (input: ExpenseInput, receipt?: File | null) => Promise<boolean>;
  createAdHocOrder: (input: AdHocOrderInput) => Promise<boolean>;
  shareLocation: () => Promise<boolean>;
  saveProfile: (patch: ProfilePatch) => Promise<boolean>;
  changePassword: (current: string, next: string) => Promise<boolean>;
  createTask: (input: { title: string; priority: Priority; dueDate: string; notes: string }) => Promise<boolean>;
  updateTask: (id: string, status: TaskStatus) => Promise<boolean>;
  createReport: (input: {
    title: string;
    completed: string;
    pendingWork: string;
    remarks: string;
    attachmentName: string;
    attachmentUrl: string;
  }) => Promise<boolean>;
  createLeave: (input: { type: string; startDate: string; endDate: string; reason: string }) => Promise<boolean>;
  cancelLeave: (id: string) => Promise<boolean>;
  markNotification: (id: string) => Promise<boolean>;
  markAllNotifications: () => Promise<boolean>;
  loadSamples: () => Promise<boolean>;
  resetDemo: () => Promise<boolean>;
  logout: () => Promise<void>;
};

const PortalContext = createContext<PortalContextValue | null>(null);

function sortByDate<T extends { createdAt: string }>(items: T[]) {
  return [...items].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [data, setData] = useState<Bootstrap | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [tracking, setTracking] = useState<"off" | "live" | "blocked">("off");
  const [workingHoursOpen, setWorkingHoursOpen] = useState(() => withinWorkingHours());
  const lastFix = useRef<{ at: number; lat: number; lng: number } | null>(null);

  useEffect(() => {
    let active = true;
    api<Bootstrap>("/api/bootstrap")
      .then((next) => {
        if (active) {
          setData(next);
          setLoadError(null);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        const status =
          error instanceof Error && "status" in error && typeof error.status === "number" ? error.status : undefined;
        if (status === 401) {
          router.replace("/login");
          return;
        }
        setLoadError(error instanceof Error ? error.message : "Could not load your workspace.");
      });
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const timer = window.setInterval(() => setWorkingHoursOpen(withinWorkingHours()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  async function run(key: string, work: () => Promise<void>, success?: string) {
    setPending(key);
    try {
      await work();
      if (success) setToast({ kind: "ok", text: success });
      return true;
    } catch (error) {
      const status = (error as { status?: number }).status;
      const message = error instanceof Error ? error.message : "Something went wrong.";
      if (status === 401) {
        router.replace("/login");
        return false;
      }
      setToast({ kind: "err", text: message });
      return false;
    } finally {
      setPending(null);
    }
  }

  const todayRows = data?.attendance.filter((row) => row.workDate === todayKey()) ?? [];
  const today =
    todayRows.find((row) => row.isDailyRecord && row.checkIn && !row.checkOut) ??
    todayRows.find((row) => row.isDailyRecord) ??
    todayRows.find((row) => row.checkIn && !row.checkOut) ??
    todayRows[0] ??
    null;
  const unread =
    data?.notifications.filter((item) => !item.read && notificationAllowed(item.kind, data.profile)).length ?? 0;

  const value = useMemo<PortalContextValue>(
    () => ({
      data,
      loadError,
      pending,
      toast,
      dismissToast: () => setToast(null),
      today,
      unread,
      tracking,
      workingHoursOpen,
      checkIn: (photo, input) =>
        run("check-in", async () => {
          if (!photo) throw new Error("Take a selfie before checking in.");
          if (!input) throw new Error("Complete the attendance details before checking in.");
          const position = await requirePosition();
          const body = new FormData();
          body.set("action", "in");
          body.set("lat", String(position.lat));
          body.set("lng", String(position.lng));
          body.set("workType", input.workType);
          body.set("workingArea", input.workingArea);
          body.set("travelMode", input.travelMode);
          body.set("remarks", input.remarks);
          body.set("photo", photo, photo.name);
          const result = await api<{ attendance: Attendance; notification: AppNotification }>("/api/attendance", {
            method: "POST",
            body,
          });
          setData((current) =>
            current
              ? {
                  ...current,
                  attendance: [result.attendance, ...current.attendance],
                  notifications: [result.notification, ...current.notifications],
                }
              : current,
          );
        }, "Attendance marked. Live tracking is on."),
      markAttendance: (status, input) =>
        run("mark-attendance", async () => {
          const result = await api<{ attendance: Attendance }>("/api/attendance", {
            method: "POST",
            body: JSON.stringify({ action: "mark-status", status, ...input }),
          });
          setData((current) =>
            current ? { ...current, attendance: [result.attendance, ...current.attendance] } : current,
          );
        }, status === "leave" ? "Leave marked for today." : "Weekly Off marked for today."),
      checkOut: (photos) =>
        run("check-out", async () => {
          if (photos.length === 0) throw new Error("Upload at least one photo before checking out.");
          const position = await getPosition();
          const body = new FormData();
          body.set("action", "out");
          if (position) {
            body.set("lat", String(position.lat));
            body.set("lng", String(position.lng));
          }
          photos.forEach((photo) => body.append("photos", photo, photo.name));
          const result = await api<{ attendance: Attendance; notification: AppNotification }>("/api/attendance", {
            method: "POST",
            body,
          });
          setData((current) =>
            current
              ? {
                  ...current,
                  attendance: current.attendance.map((row) => (row.id === result.attendance.id ? result.attendance : row)),
                  notifications: [result.notification, ...current.notifications],
                }
              : current,
          );
        }, "Checked out."),
      resetToday: () =>
        run("reset-today", async () => {
          await api("/api/attendance", { method: "POST", body: JSON.stringify({ action: "reset-today" }) });
          setData((current) =>
            current
              ? {
                  ...current,
                  attendance: current.attendance.filter(
                    (row) => !(row.workDate === todayKey() && row.isDailyRecord),
                  ),
                }
              : current,
          );
        }, "Today's shift was cleared."),
      createDistributor: (input) =>
        run("distributor", async () => {
          const result = await api<{ distributor: Distributor }>("/api/customers", {
            method: "POST",
            body: JSON.stringify(input),
          });
          setData((current) =>
            current
              ? { ...current, distributors: [result.distributor, ...current.distributors] }
              : current,
          );
        }, "Distributor added."),
      updateDistributor: (id, input) =>
        run("distributor", async () => {
          const result = await api<{ distributor: Distributor }>("/api/customers", {
            method: "PATCH",
            body: JSON.stringify({ id, ...input }),
          });
          setData((current) =>
            current
              ? {
                  ...current,
                  distributors: current.distributors.map((item) =>
                    item.id === result.distributor.id ? result.distributor : item,
                  ),
                }
              : current,
          );
        }, "Distributor updated."),
      startVisit: (distributorId) =>
        run("visit-check-in", async () => {
          const position = await getPosition();
          const result = await api<{ visit: CustomerVisit }>("/api/visits", {
            method: "POST",
            body: JSON.stringify({ action: "check-in", distributorId, ...(position ?? {}) }),
          });
          setData((current) =>
            current ? { ...current, visits: [result.visit, ...current.visits] } : current,
          );
        }, "Customer visit started."),
      checkoutVisit: (id, input) =>
        run("visit-check-out", async () => {
          const position = await getPosition();
          const result = await api<{ visit: CustomerVisit }>("/api/visits", {
            method: "POST",
            body: JSON.stringify({ action: "check-out", id, ...input, ...(position ?? {}) }),
          });
          setData((current) =>
            current
              ? {
                  ...current,
                  visits: current.visits.map((visit) => visit.id === result.visit.id ? result.visit : visit),
                  distributors: current.distributors.map((distributor) =>
                    distributor.id === result.visit.distributorId
                      ? { ...distributor, lastVisitedAt: result.visit.checkOut, updatedAt: result.visit.checkOut ?? distributor.updatedAt }
                      : distributor,
                  ),
                }
              : current,
          );
        }, "Customer visit completed."),
      createExpense: (input, receipt) =>
        run("expense", async () => {
          const body = new FormData();
          body.set("expenseDate", input.expenseDate);
          body.set("category", input.category);
          body.set("travelMode", input.travelMode ?? "");
          body.set("startLocation", input.startLocation);
          body.set("destination", input.destination);
          body.set("kilometers", String(input.kilometers));
          body.set("ratePerKm", String(input.ratePerKm));
          body.set("amount", String(input.amount));
          body.set("description", input.description);
          if (receipt) body.set("receipt", receipt, receipt.name);
          const result = await api<{ expense: Expense }>("/api/expenses", { method: "POST", body });
          setData((current) =>
            current ? { ...current, expenses: [result.expense, ...current.expenses] } : current,
          );
        }, "Expense submitted."),
      createAdHocOrder: (input) =>
        run("ad-hoc-order", async () => {
          const result = await api<{ order: AdHocOrder }>("/api/orders", {
            method: "POST",
            body: JSON.stringify(input),
          });
          setData((current) =>
            current ? { ...current, adHocOrders: [result.order, ...current.adHocOrders] } : current,
          );
        }, "Ad-hoc order submitted."),
      shareLocation: () =>
        run("share-location", async () => {
          if (!today?.checkIn || today.checkOut) throw new Error("Check in to share your live location.");
          if (!workingHoursOpen || !withinWorkingHours()) throw new Error("Live location sharing is available from 09:30 to 18:30.");
          if (data?.profile.locationSharing === false) throw new Error("Turn on location sharing first.");
          const position = await requirePosition();
          const result = await api<{ location: Bootstrap["locations"][number]; notification: AppNotification | null }>("/api/locations", {
            method: "POST",
            body: JSON.stringify({ ...position, live: true }),
          });
          setData((current) =>
            current
              ? {
                  ...current,
                  locations: [result.location, ...current.locations],
                  notifications: result.notification ? [result.notification, ...current.notifications] : current.notifications,
                }
              : current,
          );
        }, "Live location shared. Keep the portal open while on shift."),
      saveProfile: (patch: ProfilePatch) =>
        run("profile", async () => {
          const result = await api<{ profile: Profile }>("/api/profile", {
            method: "PATCH",
            body: JSON.stringify(patch),
          });
          setData((current) => (current ? { ...current, profile: result.profile } : current));
        }, "Profile saved."),
      changePassword: (current, next) =>
        run("password", async () => {
          await api("/api/auth/password", { method: "POST", body: JSON.stringify({ current, next }) });
        }, "Password updated."),
      createTask: (input) =>
        run("task", async () => {
          const result = await api<{ task: Task }>("/api/tasks", { method: "POST", body: JSON.stringify(input) });
          setData((current) => (current ? { ...current, tasks: [result.task, ...current.tasks] } : current));
        }, "Task added."),
      updateTask: (id, status) =>
        run(`task-${id}`, async () => {
          const result = await api<{ task: Task; notification: AppNotification }>("/api/tasks", {
            method: "POST",
            body: JSON.stringify({ id, status }),
          });
          setData((current) =>
            current
              ? {
                  ...current,
                  tasks: current.tasks.map((task) => (task.id === result.task.id ? result.task : task)),
                  notifications: [result.notification, ...current.notifications],
                }
              : current,
          );
        }, "Task updated."),
      createReport: (input) =>
        run("report", async () => {
          const result = await api<{ report: Report; notification: AppNotification }>("/api/reports", {
            method: "POST",
            body: JSON.stringify(input),
          });
          setData((current) =>
            current
              ? {
                  ...current,
                  reports: [result.report, ...current.reports],
                  notifications: [result.notification, ...current.notifications],
                }
              : current,
          );
        }, "Report submitted."),
      createLeave: (input) =>
        run("leave", async () => {
          const result = await api<{ leave: LeaveRequest; notification: AppNotification }>("/api/leave", {
            method: "POST",
            body: JSON.stringify(input),
          });
          setData((current) =>
            current
              ? {
                  ...current,
                  leaves: [result.leave, ...current.leaves],
                  notifications: [result.notification, ...current.notifications],
                }
              : current,
          );
        }, "Leave request sent."),
      cancelLeave: (id) =>
        run(`leave-${id}`, async () => {
          const result = await api<{ leave: LeaveRequest }>("/api/leave", {
            method: "POST",
            body: JSON.stringify({ action: "cancel", id }),
          });
          setData((current) =>
            current
              ? { ...current, leaves: current.leaves.map((leave) => (leave.id === result.leave.id ? result.leave : leave)) }
              : current,
          );
        }, "Leave request cancelled."),
      markNotification: (id) =>
        run(`note-${id}`, async () => {
          const result = await api<{ notifications: AppNotification[] }>("/api/notifications", {
            method: "POST",
            body: JSON.stringify({ id }),
          });
          setData((current) => (current ? { ...current, notifications: sortByDate(result.notifications) } : current));
        }),
      markAllNotifications: () =>
        run("notes-all", async () => {
          const result = await api<{ notifications: AppNotification[] }>("/api/notifications", {
            method: "POST",
            body: JSON.stringify({ all: true }),
          });
          setData((current) => (current ? { ...current, notifications: sortByDate(result.notifications) } : current));
        }, "All notifications marked read."),
      loadSamples: () =>
        run("samples", async () => {
          const next = await api<Bootstrap>("/api/tasks", { method: "POST", body: JSON.stringify({ action: "sample" }) });
          setData(next);
        }, "Sample tasks added."),
      resetDemo: () =>
        run("reset-demo", async () => {
          const next = await api<Bootstrap>("/api/demo/reset", { method: "POST" });
          setData(next);
        }, "Demo data restored."),
      logout: async () => {
        await api("/api/auth/logout", { method: "POST" });
        router.replace("/login");
        router.refresh();
      },
    }),
    [data, loadError, pending, router, today, toast, tracking, unread, workingHoursOpen],
  );

  const onShift = Boolean(today?.checkIn && !today.checkOut);
  const sharing = data?.profile.locationSharing !== false;

  useEffect(() => {
    const nativeLocation = hasNativeLocationBridge();
    if (
      !onShift ||
      !sharing ||
      !workingHoursOpen ||
      typeof navigator === "undefined" ||
      (!nativeLocation && !navigator.geolocation)
    ) {
      setTracking("off");
      return;
    }

    const publishPosition = (lat: number, lng: number) => {
      const now = Date.now();
      const previous = lastFix.current;
      const moved = previous ? distanceMeters(previous.lat, previous.lng, lat, lng) : Number.POSITIVE_INFINITY;
      if (previous && now - previous.at < 20000 && moved < 35) return;
      lastFix.current = { at: now, lat, lng };
      setTracking("live");
      void api<{ location: Bootstrap["locations"][number] }>("/api/locations", {
        method: "POST",
        body: JSON.stringify({ lat, lng, live: true }),
      })
        .then((result) => {
          setData((current) => (current ? { ...current, locations: [result.location, ...current.locations].slice(0, 200) } : current));
        })
        .catch(() => undefined);
    };

    if (nativeLocation) {
      let active = true;
      let timer: number | undefined;
      const updateLocation = async () => {
        try {
          const position = await requirePosition();
          if (active) publishPosition(position.lat, position.lng);
        } catch {
          if (active) setTracking("blocked");
        } finally {
          if (active) timer = window.setTimeout(() => void updateLocation(), 30000);
        }
      };
      void updateLocation();
      return () => {
        active = false;
        if (timer !== undefined) window.clearTimeout(timer);
      };
    }

    const watchId = navigator.geolocation!.watchPosition(
      (position) => publishPosition(position.coords.latitude, position.coords.longitude),
      (error) => {
        if (error.code === error.PERMISSION_DENIED) setTracking("blocked");
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [onShift, sharing, workingHoursOpen]);

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error("usePortal must be used inside PortalProvider");
  return ctx;
}
