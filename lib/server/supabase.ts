import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { updateAccessCookies, clearSession } from "./session";

export function supabaseConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);
}

export function anonClient() {
  if (!supabaseConfigured()) {
    throw new Error("Supabase is not configured. Add SUPABASE_URL and SUPABASE_ANON_KEY.");
  }
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export function userClient(accessToken: string) {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

function expiresAt(token: string) {
  try {
    const part = token.split(".")[1];
    if (!part) return 0;
    const payload = JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as { exp?: number };
    return (payload.exp ?? 0) * 1000;
  } catch {
    return 0;
  }
}

export async function freshAccess(access: string, refresh: string) {
  if (expiresAt(access) > Date.now() + 60_000) return { access, client: userClient(access) };
  const { data, error } = await anonClient().auth.refreshSession({ refresh_token: refresh });
  if (error || !data.session) {
    await clearSession();
    throw new Error("Session expired. Please sign in again.");
  }
  await updateAccessCookies(data.session.access_token, data.session.refresh_token);
  return {
    access: data.session.access_token,
    client: userClient(data.session.access_token),
  };
}

export async function requireUser(client: SupabaseClient, access: string) {
  const { data, error } = await client.auth.getUser(access);
  if (error || !data.user) {
    await clearSession();
    throw new Error("Session expired. Please sign in again.");
  }
  return data.user;
}
