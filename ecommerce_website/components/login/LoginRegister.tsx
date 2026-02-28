"use client";

import React, { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Box,
  Container,
  Paper,
  Stack,
  Typography,
  TextField,
  InputAdornment,
  IconButton,
  Divider,
  Tabs,
  Tab,
  Button,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
} from "@mui/material";
import EmailRoundedIcon from "@mui/icons-material/EmailRounded";
import BusinessRoundedIcon from "@mui/icons-material/BusinessRounded";
import LockRoundedIcon from "@mui/icons-material/LockRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import VisibilityOffRoundedIcon from "@mui/icons-material/VisibilityOffRounded";
import PersonIcon from '@mui/icons-material/Person';

// ----- types -----
type ActionState = {
  fieldErrors?: Record<string, string>;
  formError?: string;
  values?: Record<string, string>;
  success?: boolean;
};

type Props = {
  loginAction: (s: ActionState, fd: FormData) => Promise<ActionState>;
  accountRequestAction: (s: ActionState, fd: FormData) => Promise<ActionState>;
};

export default function LoginRegister({ loginAction, accountRequestAction }: Props) {
  const t = useTranslations("login");
  const pathname = usePathname();

  const resolvedInitialMode = useMemo(() => {
    if (!pathname) return "request";
    return pathname.includes("request-account") ? "request" : "login";
  }, [pathname]);

  // server action hooks
  const [loginState, loginFormAction, loginPending] = React.useActionState<ActionState, FormData>(loginAction, {});
  const [requestState, requestFormAction, requestPending] = React.useActionState<ActionState, FormData>(
    accountRequestAction,
    {}
  );

  // tabs: login vs account request
  const [mode, setMode] = useState<"login" | "request">(resolvedInitialMode);
  const isLogin = mode === "login";
  const state = isLogin ? loginState : requestState;
  const action = isLogin ? loginFormAction : requestFormAction;
  const pending = isLogin ? loginPending : requestPending;

  // local echo-back
  const [local, setLocal] = useState({ name: "", email: "", company: "", note: "" });
  const [showPw, setShowPw] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Forgot password state
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
  const [forgotPasswordMessage, setForgotPasswordMessage] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    if (state?.values) setLocal((v) => ({ ...v, ...state.values }));
  }, [state?.values]);

  // show success/failure for account request flow and optionally flip to login tab
  useEffect(() => {
    if (requestState?.success) {
      setToast({ type: "success", message: t("toast_success") });
      setLocal({ name: "", email: "", company: "", note: "" });
      setMode("login");
    } else if (requestState?.formError) {
      setToast({ type: "error", message: requestState.formError ?? t("toast_error") });
    }
  }, [requestState?.success, requestState?.formError, t]);

  useEffect(() => {
    setMode(resolvedInitialMode);
  }, [resolvedInitialMode]);

  const title = useMemo(() => (isLogin ? t("login") : t("account_request")), [isLogin, t]);

  const handleForgotPassword = async () => {
    if (!forgotEmail) {
      setForgotPasswordMessage({ type: "error", message: t("forgot_password_email_required") });
      return;
    }

    setForgotPasswordLoading(true);
    setForgotPasswordMessage(null);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });

      if (response.ok) {
        setForgotPasswordMessage({ type: "success", message: t("forgot_password_success") });
        setTimeout(() => {
          setForgotPasswordOpen(false);
          setForgotEmail("");
          setForgotPasswordMessage(null);
        }, 3000);
      } else {
        setForgotPasswordMessage({ type: "error", message: t("forgot_password_error") });
      }
    } catch {
      setForgotPasswordMessage({ type: "error", message: t("forgot_password_error") });
    } finally {
      setForgotPasswordLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "grid",
        placeItems: "center",
        background: (theme) =>
          `linear-gradient(135deg, ${theme.palette.background.default} 0%, ${theme.palette.grey[100]} 100%)`,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* deco */}
      <Box
        aria-hidden
        sx={{
          position: "absolute",
          width: 520,
          height: 520,
          borderRadius: "50%",
          right: { xs: -160, sm: -120 },
          top: { xs: -140, sm: -100 },
          opacity: 0.12,
          filter: "blur(2px)",
          background: (theme) => theme.palette.primary.light,
        }}
      />

      <Container maxWidth="sm" sx={{ px: { xs: 2, sm: 3 } }}>
        <Paper
          elevation={8}
          sx={{
            p: { xs: 3, sm: 4 },
            borderRadius: 4,
            backdropFilter: "saturate(160%) blur(6px)",
          }}
        >
          <Stack spacing={1} alignItems="center" textAlign="center">
            <Typography variant="h4" fontWeight={700}>
              {title}
            </Typography>
            {isLogin ? (
              <Typography variant="body2" color="text.secondary">
                {t("login_subtitle")}
              </Typography>
            ) : null}
          </Stack>

          {toast && (
            <Typography
              variant="body2"
              color={toast.type === "success" ? "success.main" : "error"}
              sx={{ mt: 2 }}
            >
              {toast.message}
            </Typography>
          )}

          {/* tabs */}
          <Box sx={{ mt: 2 }}>
            <Tabs
              value={mode}
              onChange={(_, v) => {
                setMode(v);
                setToast(null);
              }}
              variant="fullWidth"
              sx={{
                ".MuiTabs-indicator": { height: 3, borderRadius: 999 },
              }}
            >
              <Tab value="request" label={t("account_request") as string} />
              <Tab value="login" label={t("login") as string} />
            </Tabs>
          </Box>

          <Divider sx={{ my: 3 }} />

          <Box component="form" action={action} noValidate autoComplete="on">
            <Stack spacing={2.2}>
              {/* email */}
              <TextField
                label={t("email")}
                name="email"
                type="email"
                autoComplete="email"
                defaultValue={local.email}
                onChange={(e) => setLocal((s) => ({ ...s, email: e.target.value }))}
                error={!!state?.fieldErrors?.email}
                helperText={state?.fieldErrors?.email}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <EmailRoundedIcon />
                    </InputAdornment>
                  ),
                }}
                fullWidth
                required
              />

              {/* request mode fields */}
              {!isLogin && (
                <>
                  {/* name */}
                  <TextField
                    label={t("name")}
                    name="name"
                    autoComplete="name"
                    defaultValue={local.name}
                    onChange={(e) => setLocal((s) => ({ ...s, name: e.target.value }))}
                    error={!!state?.fieldErrors?.name}
                    helperText={state?.fieldErrors?.name}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <PersonIcon />
                        </InputAdornment>
                      ),
                    }}
                    fullWidth
                    required
                  />
                  <TextField
                    label={t("company")}
                    name="company"
                    autoComplete="organization"
                    defaultValue={local.company}
                    onChange={(e) => setLocal((s) => ({ ...s, company: e.target.value }))}
                    error={!!state?.fieldErrors?.company}
                    helperText={state?.fieldErrors?.company}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <BusinessRoundedIcon />
                        </InputAdornment>
                      ),
                    }}
                    fullWidth
                    required
                  />

                  <TextField
                    label={t("note")}
                    name="note"
                    multiline
                    minRows={2}
                    defaultValue={local.note}
                    onChange={(e) => setLocal((s) => ({ ...s, note: e.target.value }))}
                    error={!!state?.fieldErrors?.note}
                    helperText={state?.fieldErrors?.note}
                    fullWidth
                  />
                </>
              )}

              {/* login-only password */}
              {isLogin && (
                <>
                  <TextField
                    label={t("password")}
                    name="password"
                    type={showPw ? "text" : "password"}
                    autoComplete="current-password"
                    error={!!state?.fieldErrors?.password}
                    helperText={state?.fieldErrors?.password}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockRoundedIcon />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            aria-label={t("password_toggle")}
                            onClick={() => setShowPw((p) => !p)}
                            edge="end"
                          >
                            {showPw ? <VisibilityOffRoundedIcon /> : <VisibilityRoundedIcon />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                    fullWidth
                    required
                  />
                  <Box sx={{ display: "flex", justifyContent: "flex-end", mt: -1 }}>
                    <Button
                      variant="text"
                      size="small"
                      onClick={() => setForgotPasswordOpen(true)}
                      sx={{ textTransform: "none" }}
                    >
                      {t("forgot_password")}
                    </Button>
                  </Box>
                </>
              )}

              {/* global error */}
              {state?.formError && (
                <Typography variant="body2" color="error" sx={{ mt: 0.5 }}>
                  {state.formError}
                </Typography>
              )}

              <Button
                type="submit"
                loading={!!pending}
                variant="contained"
                size="large"
                loadingIndicator={<CircularProgress size={16} />}
                sx={{
                  mt: 1,
                  borderRadius: 3,
                  py: 1.2,
                }}
              >
                {title}
              </Button>
              {isLogin ? (
                <Button
                  type="button"
                  variant="text"
                  size="small"
                  onClick={() => {
                    setMode("request");
                    setToast(null);
                  }}
                  sx={{ textTransform: "none", alignSelf: "center" }}
                >
                  {t("account_request")}
                </Button>
              ) : null}
            </Stack>
          </Box>
        </Paper>

        <Typography variant="caption" color="text.secondary" display="block" textAlign="center" sx={{ mt: 2 }}>
          {t("blurb")}
        </Typography>
      </Container>

      {/* Forgot Password Dialog */}
      <Dialog
        open={forgotPasswordOpen}
        onClose={() => {
          setForgotPasswordOpen(false);
          setForgotEmail("");
          setForgotPasswordMessage(null);
        }}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>{t("forgot_password_title")}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {t("forgot_password_description")}
          </Typography>
          {forgotPasswordMessage && (
            <Alert severity={forgotPasswordMessage.type} sx={{ mb: 2 }}>
              {forgotPasswordMessage.message}
            </Alert>
          )}
          <TextField
            label={t("email")}
            type="email"
            value={forgotEmail}
            onChange={(e) => setForgotEmail(e.target.value)}
            fullWidth
            autoFocus
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <EmailRoundedIcon />
                </InputAdornment>
              ),
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setForgotPasswordOpen(false);
              setForgotEmail("");
              setForgotPasswordMessage(null);
            }}
            disabled={forgotPasswordLoading}
          >
            {t("cancel")}
          </Button>
          <Button
            onClick={handleForgotPassword}
            variant="contained"
            disabled={forgotPasswordLoading || !forgotEmail}
          >
            {forgotPasswordLoading ? <CircularProgress size={20} /> : t("send_reset_link")}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
