import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth/auth";
import CreateAdminForm from "./_components/CreateAdminForm";

export default async function CreateAdminPage() {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    redirect("/");
  }

  return <CreateAdminForm />;
}
