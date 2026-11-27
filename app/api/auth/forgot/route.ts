import { fail, ok } from "@/lib/server/http";
import { anonClient, supabaseConfigured } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!supabaseConfigured()) {
    return fail("Password reset email needs a connected Supabase project. The preview password is demo1234.");
  }
  const body = (await request.json().catch(() => ({}))) as { email?: string };
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!email.includes("@")) return fail("Enter the email on your employee account.");
  const origin = new URL(request.url).origin;
  const { error } = await anonClient().auth.resetPasswordForEmail(email, { redirectTo: `${origin}/login` });
  if (error) return fail(error.message);
  return ok({ message: "If that email is registered, a reset link is on its way." });
}
