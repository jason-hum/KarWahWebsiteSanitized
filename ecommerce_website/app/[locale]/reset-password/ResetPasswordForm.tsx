"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import {
  Box,
  Container,
  Paper,
  Stack,
  Typography,
  TextField,
  InputAdornment,
  IconButton,
  Button,
  Alert,
} from "@mui/material";
import {
  Lock as LockIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  CheckCircleOutline as CheckCircleIcon,
} from "@mui/icons-material";
import { resetPasswordAction } from "./actions";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  getPasswordRequirementStatus,
} from "@/lib/auth/password";

type Props = {
  token: string;
  email: string;
};

type ActionState = {
  fieldErrors?: Record<string, string>;
  formError?: string;
};

export default function ResetPasswordForm({ token, email }: Props) {
  const t = useTranslations("reset_password");
  const [state, action, pending] = React.useActionState<ActionState, FormData>(
    resetPasswordAction,
    {}
  );
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [password, setPassword] = useState("");

  const requirementStatus = getPasswordRequirementStatus(password);
  const requirementItems = [
    {
      key: "length",
      label: t("requirements.length", {
        min: PASSWORD_MIN_LENGTH,
        max: PASSWORD_MAX_LENGTH,
      }),
      satisfied: requirementStatus.minLength && requirementStatus.maxLength,
    },
    {
      key: "letter",
      label: t("requirements.letter"),
      satisfied: requirementStatus.hasLetter,
    },
    {
      key: "number",
      label: t("requirements.number"),
      satisfied: requirementStatus.hasNumber,
    },
    {
      key: "ascii",
      label: t("requirements.ascii"),
      satisfied: requirementStatus.asciiOnly,
    },
  ];

  if (!token || !email) {
    return (
      <Box
        sx={{
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          background: (theme) =>
            `linear-gradient(135deg, ${theme.palette.background.default} 0%, ${theme.palette.grey[100]} 100%)`,
        }}
      >
        <Container maxWidth="sm">
          <Paper elevation={8} sx={{ p: 4, borderRadius: 4 }}>
            <Alert severity="error">{t("invalid_link")}</Alert>
          </Paper>
        </Container>
      </Box>
    );
  }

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
          <Stack spacing={1} alignItems="center" textAlign="center" sx={{ mb: 3 }}>
            <Typography variant="h4" fontWeight={700}>
              {t("title")}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t("subtitle")}
            </Typography>
          </Stack>

          {state?.formError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {state.formError}
            </Alert>
          )}

          <Box component="form" action={action} noValidate>
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="email" value={email} />

            <Stack spacing={2.2}>
              <TextField
                label={t("password")}
                name="password"
                type={showPassword ? "text" : "password"}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                error={!!state?.fieldErrors?.password}
                helperText={state?.fieldErrors?.password}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockIcon />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={t("toggle_password")}
                        onClick={() => setShowPassword(!showPassword)}
                        edge="end"
                      >
                        {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                fullWidth
                required
              />

              <Stack spacing={0.5} sx={{ pt: 0.5 }}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontWeight: 600 }}
                >
                  {t("requirements_title")}
                </Typography>
                <Stack
                  component="ul"
                  spacing={0.25}
                  sx={{
                    m: 0,
                    p: 0,
                    listStyle: "none",
                  }}
                >
                  {requirementItems.map((item) => (
                    <Box
                      key={item.key}
                      component="li"
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 0.5,
                      }}
                    >
                      <CheckCircleIcon
                        fontSize="small"
                        sx={{
                          color: item.satisfied ? "success.main" : "text.disabled",
                          transition: "color 150ms ease",
                        }}
                      />
                      <Typography
                        variant="body2"
                        color={item.satisfied ? "text.primary" : "text.secondary"}
                      >
                        {item.label}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </Stack>

              <TextField
                label={t("confirm")}
                name="confirm"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                error={!!state?.fieldErrors?.confirm}
                helperText={state?.fieldErrors?.confirm}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockIcon />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={t("toggle_password")}
                        onClick={() => setShowConfirm(!showConfirm)}
                        edge="end"
                      >
                        {showConfirm ? <VisibilityOffIcon /> : <VisibilityIcon />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                fullWidth
                required
              />

              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={pending}
                sx={{
                  mt: 1,
                  borderRadius: 3,
                  py: 1.2,
                }}
              >
                {pending ? t("submitting") : t("submit")}
              </Button>
            </Stack>
          </Box>
        </Paper>

        <Typography
          variant="caption"
          color="text.secondary"
          display="block"
          textAlign="center"
          sx={{ mt: 2 }}
        >
          {t("remember_password")}{" "}
          <Link href="/login" style={{ textDecoration: "none", color: "inherit", fontWeight: 600 }}>
            {t("back_to_login")}
          </Link>
        </Typography>
      </Container>
    </Box>
  );
}
