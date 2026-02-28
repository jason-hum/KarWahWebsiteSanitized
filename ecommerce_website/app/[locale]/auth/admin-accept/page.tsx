import AdminAcceptForm from "./AdminAcceptForm";
import { acceptAdminInviteAction } from "./actions";

export default async function AdminAcceptPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const sp = await searchParams;
  const token = sp?.token ?? "";

  return <AdminAcceptForm token={token} action={acceptAdminInviteAction} />;
}
