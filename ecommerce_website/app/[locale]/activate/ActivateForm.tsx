"use client";

import React from "react";
import {
  Box,
  Paper,
  Stack,
  TextField,
  Typography,
  Button,
  CircularProgress,
} from "@mui/material";
import { useTranslations } from "next-intl";
import {
  getPasswordRequirementStatus,
  isPasswordValid,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/lib/auth/password";

type ActionState = {
  fieldErrors?: Record<string, string>;
  formError?: string;
};

type Props = {
  token: string;
  tokenId: string;
  action: (s: ActionState, fd: FormData) => Promise<ActionState>;
};

export default function ActivateForm({ token, tokenId, action }: Props) {
  const [state, formAction, pending] = React.useActionState<
    ActionState,
    FormData
  >(action, {});
  const t = useTranslations("activate");
  const tErrors = useTranslations("activate.errors");
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const requirements = React.useMemo(
    () => getPasswordRequirementStatus(password),
    [password]
  );
  const confirmMismatch =
    confirm.length > 0 && password.length > 0 && password !== confirm;
  const passwordInvalid = password.length > 0 && !isPasswordValid(password);
  const canSubmit = isPasswordValid(password) && password === confirm;
  const showRequirementStatus = password.length > 0;
  const passwordHelper =
    state?.fieldErrors?.password ||
    (passwordInvalid ? tErrors("password_requirements") : "");
  const confirmHelper =
    state?.fieldErrors?.confirm ||
    (confirmMismatch ? tErrors("password_mismatch") : "");
  const requirementItems = [
    {
      key: "length",
      label: t("requirements.length", {
        min: PASSWORD_MIN_LENGTH,
        max: PASSWORD_MAX_LENGTH,
      }),
      ok: requirements.minLength && requirements.maxLength,
    },
    {
      key: "letter",
      label: t("requirements.letter"),
      ok: requirements.hasLetter,
    },
    {
      key: "number",
      label: t("requirements.number"),
      ok: requirements.hasNumber,
    },
    {
      key: "ascii",
      label: t("requirements.ascii"),
      ok: requirements.asciiOnly,
    },
  ];

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "grid",
        placeItems: "center",
        background: (theme) =>
          `linear-gradient(135deg, ${theme.palette.background.default} 0%, ${theme.palette.grey[100]} 100%)`,
        px: 2,
      }}
    >
      <Paper elevation={6} sx={{ p: 4, minWidth: { xs: 300, sm: 480 }, borderRadius: 3 }}>
        <Typography variant="h5" fontWeight={700} gutterBottom>
          {t("title")}
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={2}>
          {t("subtitle")}
        </Typography>

        <Box component="form" action={formAction}>
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="tokenId" value={tokenId} />
          <Stack spacing={2}>
            <TextField
              label={t("password")}
              name="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={!!passwordHelper}
              helperText={passwordHelper}
              inputProps={{ maxLength: PASSWORD_MAX_LENGTH }}
              required
              fullWidth
            />
            <Box>
              <Typography variant="caption" color="text.secondary">
                {t("requirements_title")}
              </Typography>
              <Box
                component="ul"
                sx={{ pl: 2, mt: 0.5, mb: 0, display: "grid", gap: 0.5 }}
              >
                {requirementItems.map((item) => (
                  <Box
                    component="li"
                    key={item.key}
                    sx={{
                      fontSize: 12,
                      lineHeight: 1.4,
                      color: showRequirementStatus
                        ? item.ok
                          ? "success.main"
                          : "error.main"
                        : "text.secondary",
                    }}
                  >
                    {item.label}
                  </Box>
                ))}
              </Box>
            </Box>
            <TextField
              label={t("confirm")}
              name="confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              error={!!confirmHelper}
              helperText={confirmHelper}
              inputProps={{ maxLength: PASSWORD_MAX_LENGTH }}
              required
              fullWidth
            />

            {state?.formError && (
              <Typography color="error" variant="body2">
                {state.formError}
              </Typography>
            )}
            <Button
              type="submit"
              variant="contained"
              loading={pending}
              loadingIndicator={<CircularProgress size={16} />}
              disabled={!canSubmit || pending}
              fullWidth
              sx={{ mt: 1 }}
            >
              {t("submit")}
            </Button>
          </Stack>
        </Box>
      </Paper>
    </Box>
  );
}
