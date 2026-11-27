import { supabaseConfigured } from "@/lib/server/supabase";
import { ok } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export function GET() {
  const connected = supabaseConfigured();
  return ok({
    ok: true,
    supabase: connected,
    registration: connected && process.env.EMPLOYEE_REGISTRATION !== "false",
  });
}
