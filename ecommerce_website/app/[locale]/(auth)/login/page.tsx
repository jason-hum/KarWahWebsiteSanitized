import { redirect } from "next/navigation";
import LoginRegister from "@/components/login/LoginRegister";
import { getAuth } from "@/lib/auth/auth";
import { loginAction, accountRequestAction } from "./actions";

export const runtime = "nodejs";

export default async function Page() {
  // pass server actions down to your client component
  const user = await getAuth();
  if (user != null) {
    redirect(user.role === "ADMIN" ? "/dashboard" : "/account");
  }

  return (
    <LoginRegister loginAction={loginAction} accountRequestAction={accountRequestAction} />
  );
}
