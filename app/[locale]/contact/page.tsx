"use client";

import * as React from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Container,
  Divider,
  Grid,
  Stack,
  TextField,
  Typography,
  Alert,
  Snackbar,
  Dialog,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import { Email, Phone, Room, AccessTime } from "@mui/icons-material";
import { useTranslations } from "next-intl";
import { useWechatQrUrl } from "@/lib/hooks/useWechatQrUrl";
import { csrfFetch } from "@/lib/csrf-fetch";

// if you are on mui v6, the unified Grid supports `size` for item sizing.
// example: <Grid container> ... <Grid size={{ xs: 12, md: 6 }}> ... </Grid>

export default function ContactPage() {
  const t = useTranslations("contact");
  const errorsT = useTranslations("errors");
  const [values, setValues] = React.useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    subject: t("form.defaultSubject"),
    message: "",
    isOrderInquiry: false,
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [successOpen, setSuccessOpen] = React.useState(false);
  const [errorOpen, setErrorOpen] = React.useState<string | null>(null);
  const [wechatOpen, setWechatOpen] = React.useState(false);
  const wechatQrUrl = useWechatQrUrl();

  React.useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const res = await fetch("/api/auth/profile");
        if (!res.ok) return;
        const data = await res.json();
        if (!data?.authenticated || !data?.profile) return;

        if (!active) return;

        setValues((prev) => ({
          ...prev,
          name: prev.name || data.profile.name || "",
          company: prev.company || data.profile.company || "",
          email: prev.email || data.profile.email || "",
          phone: prev.phone || data.profile.phone || "",
        }));
      } catch {
        // Ignore autofill errors.
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
  }

  function validate() {
    const next: Record<string, string> = {};
    if (!values.name.trim()) next.name = errorsT("required");
    if (!values.email.trim()) next.email = errorsT("required");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
      next.email = errorsT("invalid_email");
    if (!values.message.trim()) next.message = errorsT("required");
    if (values.phone && !/^[+\d()\-\s]{7,}$/.test(values.phone))
      next.phone = errorsT("invalid_phone");
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await csrfFetch("/api/contact", {
        method: "POST",
        body: JSON.stringify(values),
      });

      console.log(`contact/page.tsx ${JSON.stringify(res)}`);

      setSuccessOpen(true);
      setValues({
        name: "",
        email: "",
        phone: "",
        company: "",
        subject: t("form.defaultSubject"),
        message: "",
        isOrderInquiry: false,
      });
    } catch (err: unknown) {
      setErrorOpen(err instanceof Error ? err.message : t("snackbar.error"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }}>
      <Stack spacing={4}>
        <Stack spacing={1}>
          <Typography variant="overline" color="text.secondary">
            {t("overline")}
          </Typography>
          <Typography variant="h3" fontWeight={700}>
            {t("header")}
          </Typography>
          <Typography color="text.secondary">{t("subtitle")}</Typography>
        </Stack>

        <Grid container spacing={3}>
          {/* left: contact form */}
          <Grid size={{ xs: 12, md: 7 }}>
            <Card elevation={3} sx={{ borderRadius: 3, mb: { xs: 0, md: 2 } }}>
              <CardHeader
                title={t("form.card.title")}
                subheader={t("form.card.subheader")}
              />
              <Divider />
              <CardContent>
                <Box component="form" noValidate onSubmit={onSubmit} marginTop={0.53}>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label={t("form.labels.fullName")}
                        name="name"
                        value={values.name}
                        onChange={handleChange}
                        error={!!errors.name}
                        helperText={errors.name}
                        fullWidth
                        required
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label={t("form.labels.company")}
                        name="company"
                        value={values.company}
                        onChange={handleChange}
                        fullWidth
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        type="email"
                        label={t("form.labels.email")}
                        name="email"
                        value={values.email}
                        onChange={handleChange}
                        error={!!errors.email}
                        helperText={errors.email}
                        fullWidth
                        required
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label={t("form.labels.phone")}
                        name="phone"
                        value={values.phone}
                        onChange={handleChange}
                        error={!!errors.phone}
                        helperText={errors.phone}
                        fullWidth
                      />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <TextField
                        label={t("form.labels.subject")}
                        name="subject"
                        value={values.subject}
                        onChange={handleChange}
                        fullWidth
                      />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <TextField
                        label={t("form.labels.message")}
                        name="message"
                        value={values.message}
                        onChange={handleChange}
                        error={!!errors.message}
                        helperText={errors.message}
                        fullWidth
                        required
                        multiline
                        minRows={5}
                      />
                    </Grid>
                    {/* <Grid size={{ xs: 12 }}>
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={values.isOrderInquiry}
                            onChange={handleCheck}
                          />
                        }
                        label={t("form.checkbox")}
                      />
                    </Grid> */}
                    {/* placeholder for captcha */}
                    {/* <Grid size={{ xs: 12 }}>
                      <Box
                        sx={{
                          bgcolor: "action.hover",
                          borderRadius: 2,
                          px: 2,
                          py: 1.5,
                          fontSize: 14,
                          color: "text.secondary",
                        }}
                      >
                        {t("form.captcha")}
                      </Box>
                    </Grid> */}
                    <Grid size={{ xs: 12 }}>
                      <Stack direction="row" spacing={1}>
                        <Button
                          type="submit"
                          variant="contained"
                          size="large"
                          disabled={submitting}
                        >
                          {submitting
                            ? t("form.buttons.sending")
                            : t("form.buttons.send")}
                        </Button>
                        <Button
                          type="reset"
                          variant="text"
                          onClick={() => {
                            setValues(() => ({
                              name: "",
                              email: "",
                              phone: "",
                              company: "",
                              subject: t("form.defaultSubject"),
                              message: "",
                              isOrderInquiry: false,
                            }))
                          }}
                        >
                          {t("form.buttons.clear")}
                        </Button>
                      </Stack>
                    </Grid>
                  </Grid>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* right: company info, hours, map */}
          <Grid size={{ xs: 12, md: 5 }}>
            <Stack spacing={2}>
              <Card elevation={1} sx={{ borderRadius: 3 }}>
                <CardContent>
                  <Stack spacing={1.5}>
                    <Typography variant="h6" fontWeight={700}>
                      {t("company.cardTitle")}
                    </Typography>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Email fontSize="small" />
                      <Typography color="text.secondary">
                        {t("company.email")}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Phone fontSize="small" />
                      <Typography color="text.secondary">
                        {t("company.phone")}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Room fontSize="small" />
                      <Typography color="text.secondary">
                        {t("company.address")}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <AccessTime fontSize="small" />
                      <Typography color="text.secondary">
                        {t("company.hours")}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Box
                        component="img"
                        src="/wechat_logo.webp"
                        alt="WeChat"
                        sx={{ width: 22, height: 22 }}
                      />
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 1,
                          width: "100%",
                        }}
                      >
                        <Typography color="text.secondary">{t("wechat.name")}</Typography>
                        <Button
                          size="small"
                          variant="text"
                          onClick={() => setWechatOpen(true)}
                        >
                          {t("wechat.viewQR")}
                        </Button>
                      </Box>
                    </Stack>
                    {/* <Stack direction="row" spacing={1}>
                      <IconButton aria-label="facebook" size="small"><Facebook /></IconButton>
                      <IconButton aria-label="instagram" size="small"><Instagram /></IconButton>
                      <IconButton aria-label="x" size="small"><XIcon /></IconButton>
                    </Stack> */}
                  </Stack>
                </CardContent>
              </Card>

              <Card elevation={1} sx={{ borderRadius: 3, overflow: "hidden" }}>
                <CardHeader
                  title={t("map.title")}
                  subheader={t("map.subheader")}
                />
                <Divider />
                <Box sx={{ aspectRatio: "16 / 10", bgcolor: "grey.100" }}>
                  {/* drop in your google maps embed or mapbox here */}
                  <iframe
                    title="map"
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    loading="lazy"
                    allowFullScreen
                    referrerPolicy="no-referrer-when-downgrade"
                    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2795.019558224997!2d-73.60757142339152!3d45.529811971075056!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x4cc919703dc8a7bb%3A0x3ca1933fb5ad5dc5!2s55%20Rue%20de%20Bellechasse%2C%20Montr%C3%A9al%2C%20QC%20H2S%202Z1!5e0!3m2!1sen!2sca!4v1761397053106!5m2!1sen!2sca"
                  ></iframe>
                </Box>
                {/* <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    {t("map.note")}
                  </Typography>
                </CardContent> */}
              </Card>
            </Stack>
          </Grid>
        </Grid>

        {/* faq teaser */}
        {/* <Card
          elevation={0}
          sx={{
            borderRadius: 3,
            bgcolor: "background.default",
            border: (t) => `1px solid ${t.palette.divider}`,
          }}
        >
          <CardContent>
            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={2}
              alignItems={{ xs: "flex-start", md: "center" }}
              justifyContent="space-between"
            >
              <Box>
                <Typography variant="h6" fontWeight={700}>
                  {t("faq.title")}
                </Typography>
                <Typography color="text.secondary">
                  {t("faq.subtitle")}
                </Typography>
              </Box>
              <Button href="/faq" variant="outlined">
                {t("faq.cta")}
              </Button>
            </Stack>
          </CardContent>
        </Card> */}
      </Stack>

      <Dialog
        open={wechatOpen}
        onClose={() => setWechatOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>{t("wechat.title")}</DialogTitle>
        <DialogContent>
          <Box
            component="img"
            src={wechatQrUrl}
            alt="WeChat QR code"
            sx={{ width: "100%", height: "auto", borderRadius: 1 }}
          />
        </DialogContent>
      </Dialog>

      {/* snackbars */}
      <Snackbar
        open={successOpen}
        autoHideDuration={4000}
        onClose={() => setSuccessOpen(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setSuccessOpen(false)}
          severity="success"
          sx={{ width: "100%" }}
        >
          {t("snackbar.success")}
        </Alert>
      </Snackbar>
      <Snackbar
        open={!!errorOpen}
        autoHideDuration={4000}
        onClose={() => setErrorOpen(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setErrorOpen(null)}
          severity="error"
          sx={{ width: "100%" }}
        >
          {errorOpen}
        </Alert>
      </Snackbar>
    </Container>
  );
}
