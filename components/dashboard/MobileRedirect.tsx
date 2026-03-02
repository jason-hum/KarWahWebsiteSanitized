"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { useMediaQuery, useTheme } from "@mui/material";

interface MobileRedirectProps {
  children: React.ReactNode;
  redirectTo?: string;
}

/**
 * Redirects mobile users to a different page (default: home)
 * while allowing desktop users to view the content normally
 */
export default function MobileRedirect({ children, redirectTo = "/" }: MobileRedirectProps) {
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  useEffect(() => {
    if (isMobile) {
      router.replace(redirectTo);
    }
  }, [isMobile, router, redirectTo]);

  // Don't render children on mobile
  if (isMobile) {
    return null;
  }

  return <>{children}</>;
}
