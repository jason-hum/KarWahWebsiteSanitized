// components/csrf-fetch.ts
"use client";

import { CSRF_HEADER, CSRF_COOKIE } from "@/lib/csrf-const";

function readCookie(name: string) {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(name + "="))
    ?.split("=")[1];
}

export async function csrfFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const token = readCookie(CSRF_COOKIE); // same name as in lib/csrf.ts
  const headers = new Headers(init.headers || {});
  if (token) headers.set(CSRF_HEADER, token);

  // strongly prefer json for mutations
  if (!headers.has("content-type")) headers.set("content-type", "application/json");

  return fetch(input, { ...init, headers, credentials: "same-origin" });
}
