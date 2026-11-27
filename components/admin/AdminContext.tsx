"use client";

import { api } from "@/lib/api";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type AdminStaff = {
  id: string;
  role: "admin" | "employee";
  email: string;
  status: "active" | "inactive";
  fullName: string;
  phone: string;
  department: string;
  designation: string;
  employeeCode: string;
  city: string;
  managerId: string | null;
};

export type AdminData = {
  settings: { companyName: string; lateAfter: string };
  departments: { id: string; name: string }[];
  staff: AdminStaff[];
  attendance: {
    id: string;
    userId: string;
    workDate: string;
    checkIn: string | null;
    checkOut: string | null;
    workMinutes: number | null;
    late: boolean;
  }[];
  locations: { id: string; userId: string; lat: number; lng: number; label: string; address: string; sharedAt: string }[];
  tasks: {
    id: string;
    userId: string;
    title: string;
    priority: "high" | "medium" | "low";
    status: "pending" | "in_progress" | "completed";
    dueDate: string;
    notes: string;
  }[];
  reports: { id: string; userId: string; title: string; summary: string; createdAt: string }[];
  leaves: {
    id: string;
    userId: string;
    type: string;
    startDate: string;
    endDate: string;
    reason: string;
    status: string;
  }[];
  notifications: { id: string; userId: string; title: string; body: string; read: boolean; createdAt: string }[];
  stats: {
    total: number;
    present: number;
    absent: number;
    activeField: number;
    online: number;
    offline: number;
    late: number;
    monthHours: number;
    tasksDone: number;
    tasksOpen: number;
  };
  week: { date: string; present: number }[];
};

type AdminContextValue = {
  data: AdminData | null;
  error: string;
  loading: boolean;
  reload: () => Promise<void>;
  save: (body: Record<string, unknown>) => Promise<void>;
};

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AdminData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const next = await api<AdminData>("/api/admin");
    setData(next);
  }, []);

  useEffect(() => {
    reload()
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load the admin console."))
      .finally(() => setLoading(false));
  }, []);

  async function save(body: Record<string, unknown>) {
    const next = await api<AdminData>("/api/admin", { method: "POST", body: JSON.stringify(body) });
    setData(next);
  }

  return <AdminContext.Provider value={{ data, error, loading, reload, save }}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const value = useContext(AdminContext);
  if (!value) throw new Error("Admin console is unavailable.");
  return value;
}
