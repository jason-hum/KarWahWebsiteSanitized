import { getAuth } from "@/lib/auth/auth";
import AccountHubClient from "@/components/account/AccountHubClient";

export default async function AccountPage() {
  const auth = await getAuth();

  return (
    <AccountHubClient
      isLoggedIn={!!auth}
      userName={auth?.name}
      userRole={auth?.role}
    />
  );
}
