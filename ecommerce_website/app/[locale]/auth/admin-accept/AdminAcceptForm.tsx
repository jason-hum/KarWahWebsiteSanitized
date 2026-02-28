"use client";

import React from "react";
import {
  Box,
  Paper,
  Stack,
  TextField,
  Typography,
  Button,
  Alert,
  CircularProgress,
} from "@mui/material";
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
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
};

export default function AdminAcceptForm({ token, action }: Props) {
  const [state, formAction, pending] = React.useActionState<ActionState, FormData>(
    action,
    {}
  );
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [email, setEmail] = React.useState("");
  const requirements = React.useMemo(
    () => getPasswordRequirementStatus(password),
    [password]
  );
  const confirmMismatch =
    confirm.length > 0 && password.length > 0 && password !== confirm;
  const passwordInvalid = password.length > 0 && !isPasswordValid(password);
  const canSubmit = isPasswordValid(password) && password === confirm && Boolean(email.trim());
  const showRequirementStatus = password.length > 0;

  const passwordHelper =
    state?.fieldErrors?.password ||
    (passwordInvalid ? "Password does not meet requirements." : "");
  const confirmHelper =
    state?.fieldErrors?.confirmPassword ||
    (confirmMismatch ? "Passwords do not match." : "");

  if (!token) {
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
        <Paper elevation={6} sx={{ p: 4, maxWidth: 480, borderRadius: 3 }}>
          <Alert severity="error">
            This link has expired. Ask an administrator to create a new request.
          </Alert>
        </Paper>
      </Box>
    );
  }

  const requirementItems = [
    {
      key: "length",
      label: `Between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters`,
      ok: requirements.minLength && requirements.maxLength,
    },
    {
      key: "letter",
      label: "Contains at least one letter",
      ok: requirements.hasLetter,
    },
    {
      key: "number",
      label: "Contains at least one number",
      ok: requirements.hasNumber,
    },
    {
      key: "ascii",
      label: "Uses standard ASCII characters",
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
          Create Your Admin Account
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Enter the invited email address, then set your password.
        </Typography>

        {state?.formError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {state.formError}
          </Alert>
        )}

        <Box component="form" action={formAction}>
          <input type="hidden" name="token" value={token} />
          <Stack spacing={2}>
            <TextField
              label="Email"
              name="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error={Boolean(state?.fieldErrors?.email)}
              helperText={state?.fieldErrors?.email}
              autoComplete="email"
              required
              fullWidth
            />
            <TextField
              label="Password"
              name="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={Boolean(passwordHelper)}
              helperText={passwordHelper}
              autoComplete="new-password"
              inputProps={{ maxLength: PASSWORD_MAX_LENGTH }}
              required
              fullWidth
            />
            <Box>
              <Typography variant="caption" color="text.secondary">
                Password requirements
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
              label="Confirm Password"
              name="confirmPassword"
              type="password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              error={Boolean(confirmHelper)}
              helperText={confirmHelper}
              autoComplete="new-password"
              inputProps={{ maxLength: PASSWORD_MAX_LENGTH }}
              required
              fullWidth
            />

            <Button
              type="submit"
              variant="contained"
              disabled={!canSubmit || pending}
              startIcon={pending ? <CircularProgress size={16} /> : null}
              fullWidth
            >
              Create Admin Account
            </Button>
          </Stack>
        </Box>
      </Paper>
    </Box>
  );
}
