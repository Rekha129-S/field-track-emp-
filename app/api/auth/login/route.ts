import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/constants";
import { fail, ok } from "@/lib/server/http";
import { setDemoSession, setSupabaseSession } from "@/lib/server/session";
import { anonClient, supabaseConfigured } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    email?: string;
    password?: string;
    demo?: boolean;
  };
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  if (body.demo || (email === DEMO_EMAIL && password === DEMO_PASSWORD && !supabaseConfigured())) {
    await setDemoSession();
    return ok({ mode: "demo" });
  }

  if (!supabaseConfigured()) {
    return fail("Supabase is not configured. Use the Rekha demo account, or add SUPABASE_URL and SUPABASE_ANON_KEY.");
  }

  if (!email || !password) return fail("Email and password are required.");

  const { data, error } = await anonClient().auth.signInWithPassword({ email, password });
  if (error || !data.session) {
    return fail(error?.message || "Could not sign in.");
  }
  await setSupabaseSession(data.session.access_token, data.session.refresh_token);
  return ok({ mode: "supabase" });
}
