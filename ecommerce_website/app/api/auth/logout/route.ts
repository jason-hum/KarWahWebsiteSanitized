import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE } from "@/lib/auth/const";
import { NextResponse } from "next/server";

export async function POST() {
  // on logout, delete session and cookie
  const cookieStore = await cookies(); // not async
  const sessionId = cookieStore.get(SESSION_COOKIE)?.value;
  if (sessionId) {
    await prisma.session.delete({where: {
      id: sessionId
    }}).catch(() => {console.log("session delete error")});
  }

  cookieStore.set(SESSION_COOKIE, "", {
    path: '/',
    maxAge: 0
  });

  // console.log("session delete ok");

  return NextResponse.json({ok: true});
}