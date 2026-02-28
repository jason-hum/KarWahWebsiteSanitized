"use client";

import { Button } from "@mui/material";
import { useTranslations } from "next-intl";
import { redirect } from "next/navigation";

export function LogoutButton() {
  const t = useTranslations('logout');

  return (
    <Button
      onClick={async () => {
        await fetch('/api/auth/logout', {method: 'POST'});
        redirect('/login');
      }}
    >
      {t('title')}
    </Button>
  );
}