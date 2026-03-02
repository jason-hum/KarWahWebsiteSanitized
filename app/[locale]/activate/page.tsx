import ActivateForm from "./ActivateForm";
import { activateAccountAction } from "./actions";

export default async function ActivatePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; id?: string }>;
}) {
  const sp = await searchParams;
  const token = sp?.token ?? "";
  const tokenId = sp?.id ?? "";

  return <ActivateForm token={token} tokenId={tokenId} action={activateAccountAction} />;
}

