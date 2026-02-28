import { getAuth } from "@/lib/auth/auth";
import { NextResponse } from "next/server";

export async function GET() {
  const user = await getAuth();

  if (!user) {
    return NextResponse.json({ authenticated: false });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: user.id,
      role: user.role,
      name: user.name,
      customerId: user.customerId,
    },
  });
}
