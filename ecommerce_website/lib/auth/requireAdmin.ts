import "server-only";

import { getAuth } from "@/lib/auth/auth";

export async function requireAdmin() {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    return null;
  }
  return auth;
}
