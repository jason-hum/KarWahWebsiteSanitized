"use client";

// Contact + CTA row; WeChat dialog state lives with the card.

import React, { useState } from "react";
import {
  Box,
  Button,
  Card,
  Container,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Typography,
} from "@mui/material";
import { PhoneOutlined } from "@mui/icons-material";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { SectionContainer, SectionHeading } from "../ui";
import { useWechatQrUrl } from "@/lib/hooks/useWechatQrUrl";

const PHONE_HREF = "tel:+15142725528";

const CallToActionRow = () => {
  const t = useTranslations("home");

  return (
    <Container sx={{ py: { xs: 3, md: 5 } }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          gap: 2,
          flexWrap: "wrap",
        }}
      >
        <Button
          variant="contained"
          size="medium"
          component={Link}
          href="/login"
          sx={{ fontWeight: 600, py: 1.5, px: 3, textTransform: "none" }}
        >
          {t("cta_login")}
        </Button>
        <Button
          variant="outlined"
          size="medium"
          component={Link}
          href="/request-account"
          sx={{
            fontWeight: 600,
            py: 1.5,
            px: 3,
            borderColor: "grey.300",
            textTransform: "none",
          }}
        >
          {t("cta_request_account")}
        </Button>
      </Box>
    </Container>
  );
};

type ContactCardProps = {
  cardSx?: React.ComponentProps<typeof Card>["sx"];
  showTitle?: boolean;
};

export const ContactCard = ({ cardSx, showTitle = false }: ContactCardProps) => {
  const t = useTranslations("home");
  const contactT = useTranslations("contact");
  const [wechatOpen, setWechatOpen] = useState(false);
  const wechatQrUrl = useWechatQrUrl();

  return (
    <>
      <Card sx={{ p: { xs: 2, md: 4 }, ...cardSx }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
          {showTitle ? (
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {t("contact_title")}
            </Typography>
          ) : null}
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <PhoneOutlined sx={{ color: "primary.main" }} />
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                {t("contact_phone_label")}
              </Typography>
              <Typography
                variant="body1"
                component="a"
                href={PHONE_HREF}
                sx={{ color: "inherit", textDecoration: "none" }}
              >
                {t("contact_phone_value")}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box
              component="img"
              src="/wechat_logo.webp"
              alt={contactT("wechat.name")}
              sx={{ width: 28, height: 28 }}
            />
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 1.5,
                width: "100%",
              }}
            >
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                {contactT("wechat.name")}
              </Typography>
              <Button
                size="small"
                variant="text"
                onClick={() => setWechatOpen(true)}
                sx={{ textTransform: "none", minHeight: 44 }}
              >
                {contactT("wechat.viewQR")}
              </Button>
            </Box>
          </Box>

          <Divider />

          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>
              {t("contact_hours_label")}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t("contact_hours_value")}
            </Typography>
          </Box>

          <Box>
            <Typography variant="body2" color="text.secondary">
              {t("contact_urgent_line")}
            </Typography>
          </Box>

          <Button
            variant="outlined"
            component={Link}
            href="/contact"
            fullWidth
            sx={{ mt: 1, textTransform: "none" }}
          >
            {t("contact_form_cta")}
          </Button>
        </Box>
      </Card>

      <Dialog
        open={wechatOpen}
        onClose={() => setWechatOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>{contactT("wechat.title")}</DialogTitle>
        <DialogContent>
          <Box
            component="img"
            src={wechatQrUrl}
            alt={contactT("wechat.title")}
            sx={{ width: "100%", height: "auto", borderRadius: 1 }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
};

const ContactSection = () => {
  const t = useTranslations("home");

  return (
    <>
      <CallToActionRow />
      <SectionContainer only="mobile">
        <SectionHeading sx={{ mb: 4 }}>
          {t("contact_title")}
        </SectionHeading>
        <ContactCard cardSx={{ maxWidth: 600, mx: "auto" }} />
      </SectionContainer>
    </>
  );
};

export default ContactSection;
