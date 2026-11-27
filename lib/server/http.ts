import { NextResponse } from "next/server";
import { clearSession, getSession } from "./session";
import { createStore, type Store } from "./store";

export function ok(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function withStore(handler: (store: Store) => Promise<NextResponse>) {
  const session = await getSession();
  if (!session) return fail("Please sign in.", 401);
  try {
    const store = await createStore(session);
    return await handler(store);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Something went wrong.";
    const authError = /sign in|session expired|jwt/i.test(message);
    if (session.mode === "supabase" && authError) await clearSession();
    return fail(message, authError ? 401 : 400);
  }
}
