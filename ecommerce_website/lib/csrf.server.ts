// lib/csrf.server.ts
import "server-only";
import { cookies } from "next/headers";
import crypto from "crypto";
import { CSRF_HEADER, CSRF_COOKIE } from "./csrf-const";

export { CSRF_COOKIE, CSRF_HEADER };

export async function ensureCsrfCookie() {
  const c = await cookies();
  if (!c.get(CSRF_COOKIE)) {
    const tok = crypto.randomBytes(32).toString("base64url");
    c.set(CSRF_COOKIE, tok, {
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      // not httpOnly on purpose
    });
  }
}

export async function requireCsrf(req: Request) {
  const m = req.method.toUpperCase();
  if (m === "GET" || m === "HEAD" || m === "OPTIONS") return;

  const c = await cookies();
  const cookieTok = c.get(CSRF_COOKIE)?.value ?? "";
  const headerTok = req.headers.get(CSRF_HEADER) ?? "";
  if (!cookieTok || headerTok !== cookieTok) {
    throw new Response("csrf", { status: 403 });
  }
}
