"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import FormControl from "@mui/material/FormControl";
import FormLabel from "@mui/material/FormLabel";
import RadioGroup from "@mui/material/RadioGroup";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import CircularProgress from "@mui/material/CircularProgress";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";

type ProductRequestDialogProps = {
  open: boolean;
  onClose: () => void;
  initialProductName?: string;
  searchQuery?: string;
};

type UrgencyOption = "exploring" | "soon" | "recurring" | "";

export default function ProductRequestDialog({
  open,
  onClose,
  initialProductName = "",
  searchQuery = "",
}: ProductRequestDialogProps) {
  const t = useTranslations("catalog.request_product");
  const [productName, setProductName] = useState(initialProductName);
  const [quantity, setQuantity] = useState("");
  const [urgency, setUrgency] = useState<UrgencyOption>("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    if (open) {
      setProductName(initialProductName);
      setQuantity("");
      setUrgency("");
      setNotes("");
    }
  }, [open, initialProductName]);

  const trimmedProductName = productName.trim();
  const isProductNameValid = trimmedProductName.length >= 2 && trimmedProductName.length <= 120;
  const canSubmit = isProductNameValid && !submitting;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!isProductNameValid) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/product-request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          productName: trimmedProductName,
          quantity,
          urgency,
          notes,
          searchQuery,
        }),
      });

      if (!res.ok) {
        throw new Error("request_failed");
      }

      setToast({ type: "success", message: t("success") });
      onClose();
    } catch {
      setToast({ type: "error", message: t("error") });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2}>
              <TextField
                required
                label={t("product_name_label")}
                value={productName}
                onChange={(event) => setProductName(event.target.value)}
                autoFocus
                inputProps={{ maxLength: 120 }}
                error={productName.length > 0 && !isProductNameValid}
                fullWidth
              />
              <TextField
                label={t("quantity_label")}
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                placeholder={t("quantity_placeholder")}
                inputProps={{ maxLength: 120 }}
                fullWidth
              />
              <FormControl component="fieldset">
                <FormLabel component="legend">{t("urgency_label")}</FormLabel>
                <RadioGroup
                  value={urgency}
                  onChange={(event) => setUrgency(event.target.value as UrgencyOption)}
                >
                  <FormControlLabel
                    value="exploring"
                    control={<Radio />}
                    label={t("urgency_exploring")}
                  />
                  <FormControlLabel
                    value="soon"
                    control={<Radio />}
                    label={t("urgency_soon")}
                  />
                  <FormControlLabel
                    value="recurring"
                    control={<Radio />}
                    label={t("urgency_recurring")}
                  />
                </RadioGroup>
              </FormControl>
              <Typography variant="body2" color="text.secondary">
                {t("helper_line")}
              </Typography>
              <TextField
                label={t("notes_label")}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder={t("notes_placeholder")}
                inputProps={{ maxLength: 2000 }}
                multiline
                minRows={3}
                fullWidth
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={onClose} disabled={submitting}>
              {t("cancel")}
            </Button>
            <Button type="submit" variant="contained" disabled={!canSubmit}>
              {submitting ? <CircularProgress size={18} color="inherit" /> : t("submit")}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
      <Snackbar
        open={!!toast}
        autoHideDuration={4000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setToast(null)}
          severity={toast?.type ?? "success"}
          sx={{ width: "100%" }}
        >
          {toast?.message}
        </Alert>
      </Snackbar>
    </>
  );
}
