import { fail, ok } from "@/lib/server/http";
import { setSupabaseSession } from "@/lib/server/session";
import { anonClient, supabaseConfigured } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!supabaseConfigured()) {
    return fail("Add SUPABASE_URL and SUPABASE_ANON_KEY before creating an account.");
  }
  if (process.env.EMPLOYEE_REGISTRATION === "false") {
    return fail("Employee registration is turned off. Ask your company for an account.");
  }
  const body = (await request.json().catch(() => ({}))) as {
    fullName?: string;
    email?: string;
    password?: string;
  };
  const fullName = String(body.fullName ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (fullName.length < 2) return fail("Enter your name.");
  if (!email.includes("@")) return fail("Enter a valid email.");
  if (password.length < 6) return fail("Use a password of at least 6 characters.");

  const { data, error } = await anonClient().auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
  if (error) return fail(error.message);
  if (!data.session) {
    return ok({
      mode: "confirm",
      message: "Account created. Confirm the email in Supabase (or turn off email confirmation), then sign in.",
    });
  }
  await setSupabaseSession(data.session.access_token, data.session.refresh_token);
  return ok({ mode: "supabase" });
}
