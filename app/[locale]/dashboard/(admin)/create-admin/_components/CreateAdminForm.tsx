"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  Box,
  Typography,
  TextField,
  Stack,
  Button,
  Alert,
  Paper,
} from "@mui/material";
import ConfirmPasswordDialog from "./ConfirmPasswordDialog";
import { createAdminInviteRequest } from "../actions";

const emptyErrors: Record<string, string> = {};

type FieldErrors = Record<string, string>;

type FormState = {
  email: string;
  confirmEmail: string;
  name: string;
};

export default function CreateAdminForm() {
  const [formState, setFormState] = useState<FormState>({
    email: "",
    confirmEmail: "",
    name: "",
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>(emptyErrors);
  const [formError, setFormError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const normalizedEmail = formState.email.trim().toLowerCase();
  const normalizedConfirm = formState.confirmEmail.trim().toLowerCase();

  function validateFields() {
    const errors: FieldErrors = {};
    if (!normalizedEmail) {
      errors.email = "Email is required.";
    }
    if (!normalizedConfirm) {
      errors.confirmEmail = "Confirm Email is required.";
    }
    if (normalizedEmail && normalizedConfirm && normalizedEmail !== normalizedConfirm) {
      errors.confirmEmail = "Confirm Email must match.";
    }
    if (!formState.name.trim()) {
      errors.name = "Name is required.";
    }
    return errors;
  }

  function handleChange(field: keyof FormState) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      setFormState((prev) => ({ ...prev, [field]: event.target.value }));
    };
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSuccess(false);

    const errors = validateFields();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors(emptyErrors);
    setPasswordError(null);
    setConfirmOpen(true);
  }

  async function handleConfirm(password: string) {
    setPending(true);
    setFormError(null);
    setPasswordError(null);

    try {
      const result = await createAdminInviteRequest({
        ...formState,
        password,
      });

      if (result.fieldErrors) {
        const { password: passwordField, ...rest } = result.fieldErrors;
        setFieldErrors(Object.keys(rest).length > 0 ? rest : emptyErrors);
        setPasswordError(passwordField ?? null);
      } else {
        setFieldErrors(emptyErrors);
      }

      if (result.formError) {
        setFormError(result.formError);
      }

      if (result.success) {
        setSuccess(true);
        setFormState({ email: "", confirmEmail: "", name: "" });
        setConfirmOpen(false);
      } else if (!result.fieldErrors?.password) {
        setConfirmOpen(false);
      }
    } catch (error) {
      console.error("Failed to send admin invite request", error);
      setFormError("Failed to create admin request.");
      setConfirmOpen(false);
    }

    setPending(false);
  }

  return (
    <Box sx={{ p: { xs: 2, sm: 3 } }}>
      <Paper elevation={2} sx={{ p: { xs: 2.5, sm: 3 }, borderRadius: 3 }}>
        <Stack spacing={1} sx={{ mb: 3 }}>
          <Typography variant="h5" fontWeight={700}>
            Invite An Admin
          </Typography>
          <Typography variant="body2" color="text.secondary">
            This sends a time-limited link to the internal inbox for approval.
          </Typography>
        </Stack>

        {formError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {formError}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 2 }}>
            Admin Request Sent
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack spacing={2}>
            <TextField
              label="Email"
              name="email"
              value={formState.email}
              onChange={handleChange("email")}
              error={Boolean(fieldErrors.email)}
              helperText={fieldErrors.email}
              autoComplete="email"
              fullWidth
              required
            />
            <TextField
              label="Confirm Email"
              name="confirmEmail"
              value={formState.confirmEmail}
              onChange={handleChange("confirmEmail")}
              error={Boolean(fieldErrors.confirmEmail)}
              helperText={fieldErrors.confirmEmail}
              autoComplete="email"
              fullWidth
              required
            />
            <TextField
              label="Name"
              name="name"
              value={formState.name}
              onChange={handleChange("name")}
              error={Boolean(fieldErrors.name)}
              helperText={fieldErrors.name}
              fullWidth
              required
            />

            <Button type="submit" variant="contained" disabled={pending}>
              Send Request
            </Button>
          </Stack>
        </Box>
      </Paper>

      <ConfirmPasswordDialog
        open={confirmOpen}
        pending={pending}
        error={passwordError}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirm}
      />
    </Box>
  );
}
