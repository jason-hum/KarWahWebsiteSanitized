"use client";

import { Box, Typography, Card, CardContent, Button, Stack } from "@mui/material";
import { Receipt as ReceiptIcon } from "@mui/icons-material";
import Link from "next/link";
import { useTranslations } from "next-intl";

export default function OrdersGuestState() {
  const t = useTranslations("orders");

  return (
    <Card variant="outlined">
      <CardContent>
        <Box sx={{ py: 8, textAlign: "center" }}>
          <ReceiptIcon sx={{ fontSize: 64, color: "text.disabled", mb: 2 }} />
          <Typography variant="h5" gutterBottom sx={{ fontWeight: 600 }}>
            {t("guest_empty.title")}
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mb: 3, maxWidth: 420, mx: "auto" }}
          >
            {t("guest_empty.subtitle")}
          </Typography>
          <Stack direction="row" spacing={2} justifyContent="center">
            <Button variant="contained" component={Link} href="/login">
              {t("guest_empty.login")}
            </Button>
            <Button variant="outlined" component={Link} href="/request-account">
              {t("guest_empty.request_account")}
            </Button>
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
}

