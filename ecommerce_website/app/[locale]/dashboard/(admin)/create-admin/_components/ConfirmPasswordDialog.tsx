"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  TextField,
  Button,
  CircularProgress,
} from "@mui/material";

export type ConfirmPasswordDialogProps = {
  open: boolean;
  pending?: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: (password: string) => void;
};

export default function ConfirmPasswordDialog({
  open,
  pending = false,
  error,
  onCancel,
  onConfirm,
}: ConfirmPasswordDialogProps) {
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) {
      setPassword("");
      setTouched(false);
    }
  }, [open]);

  const showRequiredError = touched && !password;
  const helperText = error || (showRequiredError ? "Password is required." : "");

  function handleConfirm() {
    setTouched(true);
    if (!password) return;
    onConfirm(password);
  }

  return (
    <Dialog open={open} onClose={pending ? undefined : onCancel} fullWidth maxWidth="xs">
      <DialogTitle>Confirm Admin Action</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Enter your password to confirm this admin creation request.
        </Typography>
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={Boolean(helperText)}
          helperText={helperText}
          fullWidth
          required
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleConfirm}
          disabled={pending}
          startIcon={pending ? <CircularProgress size={16} /> : null}
        >
          Confirm
        </Button>
      </DialogActions>
    </Dialog>
  );
}
