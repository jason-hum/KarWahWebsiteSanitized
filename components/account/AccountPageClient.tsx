"use client";

import React, { ElementType, useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Stack,
  Alert,
  InputAdornment,
  IconButton,
  Chip,
} from "@mui/material";
import {
  Email as EmailIcon,
  Lock as LockIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Person as PersonIcon,
  Business as BusinessIcon,
  LocationOn as LocationOnIcon,
  AccountBalance as AccountBalanceIcon,
  Schedule as ScheduleIcon,
} from "@mui/icons-material";
import { changeEmailAction, changePasswordAction } from "@/app/[locale]/(public)/account/actions";
import {
  getPasswordRequirementStatus,
  isPasswordValid,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/lib/auth/password";

type DetailFieldProps = {
  icon: ElementType;
  label: string;
  children: React.ReactNode;
  fullWidth?: boolean;
};

const DetailField = ({ icon: Icon, label, children, fullWidth }: DetailFieldProps) => (
  <Box
    sx={{
      display: "flex",
      alignItems: "flex-start",
      gap: 1.5,
      p: 1.5,
      borderRadius: 2,
      border: "1px solid",
      borderColor: "divider",
      ...(fullWidth ? { gridColumn: "1 / -1" } : {}),
    }}
  >
    <Icon color="action" sx={{ mt: "2px" }} />
    <Box>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      {children}
    </Box>
  </Box>
);

type User = {
  id: string;
  email: string;
  name: string;
  role: string;
  customerId: string | null;
  createdAt: Date;
  customer: {
    id: string;
    name: string | null;
    address: string | null;
    kw_customer_id: number | null;
    priceGroupCode: string | null;
    creditLimitCents: number | null;
    netDays: number | null;
  } | null;
};

type ActionState = {
  fieldErrors?: Record<string, string>;
  formError?: string;
  success?: boolean;
};

export default function AccountPageClient({ user }: { user: User }) {
  const t = useTranslations("account");
  const tErrors = useTranslations("account.errors");
  const tCommon = useTranslations("common");
  const formatCurrency = (cents: number) => `$${(cents / 100).toFixed(2)}`;

  const [emailState, emailAction, emailPending] = React.useActionState<ActionState, FormData>(
    changeEmailAction,
    {}
  );
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [showEmailPassword, setShowEmailPassword] = useState(false);

  const [passwordState, passwordAction, passwordPending] = React.useActionState<
    ActionState,
    FormData
  >(changePasswordAction, {});
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const newPasswordRequirements = React.useMemo(
    () => getPasswordRequirementStatus(newPassword),
    [newPassword]
  );
  const newPasswordInvalid = newPassword.length > 0 && !isPasswordValid(newPassword);
  const confirmPasswordMismatch =
    confirmPassword.length > 0 && newPassword.length > 0 && newPassword !== confirmPassword;
  const newPasswordHelper =
    passwordState?.fieldErrors?.newPassword ||
    (newPasswordInvalid ? tErrors("password_requirements") : "");
  const confirmPasswordHelper =
    passwordState?.fieldErrors?.confirmPassword ||
    (confirmPasswordMismatch ? tErrors("password_mismatch") : "");
  const canSubmitPasswordChange =
    !passwordPending &&
    !!currentPassword &&
    isPasswordValid(newPassword) &&
    newPassword === confirmPassword;
  const passwordRequirementItems = [
    {
      key: "length",
      label: t("password_requirements.length", {
        min: PASSWORD_MIN_LENGTH,
        max: PASSWORD_MAX_LENGTH,
      }),
      ok: newPasswordRequirements.minLength && newPasswordRequirements.maxLength,
    },
    {
      key: "letter",
      label: t("password_requirements.letter"),
      ok: newPasswordRequirements.hasLetter,
    },
    {
      key: "number",
      label: t("password_requirements.number"),
      ok: newPasswordRequirements.hasNumber,
    },
    {
      key: "ascii",
      label: t("password_requirements.ascii"),
      ok: newPasswordRequirements.asciiOnly,
    },
  ];
  const showPasswordRequirements = newPassword.length > 0;

  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    if (emailState?.success) {
      setToast({ type: "success", message: t("email_changed") });
      setNewEmail("");
      setEmailPassword("");
    } else if (emailState?.formError) {
      setToast({ type: "error", message: emailState.formError });
    }
  }, [emailState?.success, emailState?.formError, t]);

  useEffect(() => {
    if (passwordState?.success) {
      setToast({ type: "success", message: t("password_changed") });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } else if (passwordState?.formError) {
      setToast({ type: "error", message: passwordState.formError });
    }
  }, [passwordState?.success, passwordState?.formError, t]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <Box sx={{ maxWidth: 1000, mx: "auto", p: 3 }}>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: 700 }}>
        {t("title")}
      </Typography>

      {toast && (
        <Alert severity={toast.type} sx={{ mb: 3 }} onClose={() => setToast(null)}>
          {toast.message}
        </Alert>
      )}

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
          {t("details_title")}
        </Typography>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              sm: "repeat(2, minmax(0, 1fr))",
              md: "repeat(3, minmax(0, 1fr))",
            },
            gap: 2,
          }}
        >
          <DetailField icon={PersonIcon} label={t("name_label")}>
            <Typography variant="body1">{user.name}</Typography>
          </DetailField>
          <DetailField icon={EmailIcon} label={t("email_label")}>
            <Typography variant="body1">{user.email}</Typography>
          </DetailField>
          <DetailField icon={BusinessIcon} label={t("customer_label")}>
            <Box>
              <Typography variant="body1">{user.customer?.name || t("no_customer")}</Typography>
              {user.customer?.kw_customer_id && (
                <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                  ID: {user.customer.kw_customer_id}
                </Typography>
              )}
            </Box>
          </DetailField>
          {user.customer?.priceGroupCode && (
            <DetailField icon={BusinessIcon} label={t("price_group_label")}>
              <Chip label={user.customer.priceGroupCode} size="small" color="primary" />
            </DetailField>
          )}
          {user.customer?.address && (
            <DetailField icon={LocationOnIcon} label={t("address_label")}>
              <Typography variant="body2">{user.customer.address}</Typography>
            </DetailField>
          )}
          {typeof user.customer?.creditLimitCents === "number" && (
            <DetailField icon={AccountBalanceIcon} label={t("credit_limit_label")}>
              <Typography variant="body1">
                {formatCurrency(user.customer.creditLimitCents)}
              </Typography>
            </DetailField>
          )}
          {typeof user.customer?.netDays === "number" && (
            <DetailField icon={ScheduleIcon} label={t("net_terms_label")}>
              <Typography variant="body1">
                {t("net_terms_value", { days: user.customer.netDays })}
              </Typography>
            </DetailField>
          )}
        </Box>
      </Paper>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
          {t("change_email_title")}
        </Typography>
        <Box component="form" action={emailAction} noValidate>
          <Stack spacing={2}>
            <TextField
              label={t("new_email_label")}
              name="newEmail"
              type="email"
              autoComplete="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              error={!!emailState?.fieldErrors?.newEmail}
              helperText={emailState?.fieldErrors?.newEmail}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailIcon />
                  </InputAdornment>
                ),
              }}
              fullWidth
              required
            />
            <TextField
              label={t("confirm_password_label")}
              name="password"
              type={showEmailPassword ? "text" : "password"}
              autoComplete="current-password"
              value={emailPassword}
              onChange={(e) => setEmailPassword(e.target.value)}
              error={!!emailState?.fieldErrors?.password}
              helperText={emailState?.fieldErrors?.password || t("confirm_password_helper")}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockIcon />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowEmailPassword(!showEmailPassword)} edge="end">
                      {showEmailPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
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
              disabled={emailPending || !newEmail || !emailPassword}
              sx={{ alignSelf: "flex-start" }}
            >
              {emailPending ? tCommon("loading") : t("change_email_button")}
            </Button>
          </Stack>
        </Box>
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
          {t("change_password_title")}
        </Typography>
        <Box component="form" action={passwordAction} noValidate>
          <Stack spacing={2}>
            <TextField
              label={t("current_password_label")}
              name="currentPassword"
              type={showCurrentPassword ? "text" : "password"}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              error={!!passwordState?.fieldErrors?.currentPassword}
              helperText={passwordState?.fieldErrors?.currentPassword}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockIcon />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowCurrentPassword(!showCurrentPassword)} edge="end">
                      {showCurrentPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              fullWidth
              required
            />
            <TextField
              label={t("new_password_label")}
              name="newPassword"
              type={showNewPassword ? "text" : "password"}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              error={!!newPasswordHelper}
              helperText={newPasswordHelper}
              inputProps={{ maxLength: PASSWORD_MAX_LENGTH }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockIcon />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowNewPassword(!showNewPassword)} edge="end">
                      {showNewPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              fullWidth
              required
            />
            <Box>
              <Typography variant="caption" color="text.secondary">
                {t("password_requirements_title")}
              </Typography>
              <Box
                component="ul"
                sx={{ pl: 2, mt: 0.5, mb: 0, display: "grid", gap: 0.5 }}
              >
                {passwordRequirementItems.map((item) => (
                  <Box
                    component="li"
                    key={item.key}
                    sx={{
                      fontSize: 12,
                      lineHeight: 1.4,
                      color: showPasswordRequirements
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
              label={t("confirm_new_password_label")}
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={!!confirmPasswordHelper}
              helperText={confirmPasswordHelper}
              inputProps={{ maxLength: PASSWORD_MAX_LENGTH }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockIcon />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowConfirmPassword(!showConfirmPassword)} edge="end">
                      {showConfirmPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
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
              disabled={!canSubmitPasswordChange}
              sx={{ alignSelf: "flex-start" }}
            >
              {passwordPending ? tCommon("loading") : t("change_password_button")}
            </Button>
          </Stack>
        </Box>
      </Paper>
    </Box>
  );
}
