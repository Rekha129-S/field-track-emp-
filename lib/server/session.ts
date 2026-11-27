import { cookies } from "next/headers";
import type { DataMode } from "../types";

export type Session =
  | { mode: "demo"; role?: "employee" | "admin"; userId?: string }
  | { mode: "supabase"; access: string; refresh: string };

const base = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 14,
};

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  const mode = jar.get("ft_mode")?.value as DataMode | undefined;
  if (mode === "demo") return { mode: "demo" };
  if (mode === "supabase") {
    const access = jar.get("ft_access")?.value;
    const refresh = jar.get("ft_refresh")?.value;
    if (!access || !refresh) return null;
    return { mode: "supabase", access, refresh };
  }
  return null;
}

export async function setDemoSession() {
  const jar = await cookies();
  jar.set("ft_mode", "demo", base);
  jar.delete("ft_access");
  jar.delete("ft_refresh");
}

export async function setSupabaseSession(access: string, refresh: string) {
  const jar = await cookies();
  jar.set("ft_mode", "supabase", base);
  jar.set("ft_access", access, base);
  jar.set("ft_refresh", refresh, base);
}

export async function updateAccessCookies(access: string, refresh: string) {
  const jar = await cookies();
  jar.set("ft_access", access, base);
  jar.set("ft_refresh", refresh, base);
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete("ft_mode");
  jar.delete("ft_access");
  jar.delete("ft_refresh");
}
