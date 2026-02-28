"use client";

import { useState, useTransition } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  FormControlLabel,
  Stack,
  Switch,
  ToggleButton,
  ToggleButtonGroup,
  Tab,
  Tabs,
  TextField,
  Typography,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
} from "@mui/material";
import Image from "next/image";
import {
  saveHomeContent,
  resetOverride,
  type HomeContentState,
  type OverrideInput,
} from "@/lib/admin/content-actions";
import type { ValidationError, TrustChipConfig } from "@/lib/i18n-overrides.server";
import { getLogoPaths, type LogoVariant } from "@/lib/site-assets";

type Props = {
  initialState: HomeContentState;
};

type LocaleTab = "en" | "fr" | "zh";
type I18nLocale = LocaleTab;

export function ContentEditor({ initialState }: Props) {
  const [currentTab, setCurrentTab] = useState<LocaleTab>("en");
  const [isPending, startTransition] = useTransition();
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [successMessage, setSuccessMessage] = useState("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingSave, setPendingSave] = useState<{
    overrides: Record<LocaleTab, Record<string, string>>;
    trustChipConfig: TrustChipConfig;
    logoVariant: LogoVariant;
  } | null>(null);

  // local state for form values
  const [overrides, setOverrides] = useState<Record<LocaleTab, Record<string, string>>>({
    en: { ...initialState.overrides.en },
    fr: { ...initialState.overrides.fr },
    zh: { ...initialState.overrides.zh },
  });
  const [savedOverrides, setSavedOverrides] = useState<Record<LocaleTab, Record<string, string>>>({
    en: { ...initialState.overrides.en },
    fr: { ...initialState.overrides.fr },
    zh: { ...initialState.overrides.zh },
  });

  const [trustChipConfig, setTrustChipConfig] = useState<TrustChipConfig>(
    initialState.trustChipConfig
  );
  const [savedTrustChipConfig, setSavedTrustChipConfig] = useState<TrustChipConfig>(
    initialState.trustChipConfig
  );

  const [logoVariant, setLogoVariant] = useState<LogoVariant>(initialState.logoVariant);
  const [savedLogoVariant, setSavedLogoVariant] = useState<LogoVariant>(initialState.logoVariant);
  const allowedKeys = initialState.allowlist as readonly string[];

  const normalizeOverrideValue = (locale: LocaleTab, key: string, value: string) => {
    const baseValue = initialState.baseMessages[locale][key] ?? "";
    return value === baseValue ? "" : value;
  };

  const handleOverrideChange = (locale: LocaleTab, key: string, value: string) => {
    setOverrides((prev) => {
      const newOverrides = { ...prev };
      newOverrides[locale] = { ...newOverrides[locale], [key]: value };
      return newOverrides;
    });

    setErrors([]);
    setSuccessMessage("");
  };

  const handleTrustChipChange = (key: keyof TrustChipConfig, checked: boolean) => {
    setTrustChipConfig((prev) => ({
      ...prev,
      [key]: checked,
    }));
    setErrors([]);
    setSuccessMessage("");
  };

  const handleLogoVariantChange = (variant: LogoVariant) => {
    setLogoVariant(variant);
    setErrors([]);
    setSuccessMessage("");
  };

  const handleReset = async (locale: LocaleTab, key: string) => {
    startTransition(async () => {
      const result = await resetOverride(locale, key);
      if (result.success) {
        // reload or optimistically update
        setOverrides((prev) => {
          const localeOverrides = { ...prev[locale] };
          delete localeOverrides[key];
          return {
            ...prev,
            [locale]: localeOverrides,
          };
        });
        setSavedOverrides((prev) => {
          const localeOverrides = { ...prev[locale] };
          delete localeOverrides[key];
          return {
            ...prev,
            [locale]: localeOverrides,
          };
        });
        setSuccessMessage(`Reset ${key} for ${locale}`);
      } else {
        setErrors(result.errors);
      }
    });
  };

  const buildOverrideDiff = (draftOverrides: Record<LocaleTab, Record<string, string>>) => {
    const changes: { locale: LocaleTab; keys: string[] }[] = [];
    const payload: OverrideInput[] = [];

    (["en", "fr", "zh"] as LocaleTab[]).forEach((locale) => {
      const keys: string[] = [];
      const localeDraft = draftOverrides[locale];
      const localeSaved = savedOverrides[locale];
      const localeValue = locale as OverrideInput["locale"];

      for (const key of allowedKeys) {
        const nextValue = normalizeOverrideValue(locale, key, localeDraft[key] ?? "");
        const currentSavedValue = localeSaved[key] ?? "";

        if (nextValue !== currentSavedValue) {
          keys.push(key);
          payload.push({
            locale: localeValue,
            key,
            value: nextValue,
          });
        }
      }

      if (keys.length > 0) {
        changes.push({ locale, keys });
      }
    });

    return { changes, totalChanges: payload.length, payload };
  };

  const handleSaveClick = () => {
    const { totalChanges } = buildOverrideDiff(overrides);
    const trustChipEdited =
      trustChipConfig.trust_years !== savedTrustChipConfig.trust_years ||
      trustChipConfig.trust_area !== savedTrustChipConfig.trust_area ||
      trustChipConfig.trust_certified !== savedTrustChipConfig.trust_certified ||
      trustChipConfig.service_languages !== savedTrustChipConfig.service_languages ||
      trustChipConfig.showProofSection !== savedTrustChipConfig.showProofSection;
    const logoVariantEdited = logoVariant !== savedLogoVariant;

    if (totalChanges === 0 && !trustChipEdited && !logoVariantEdited) {
      setErrors([{ field: "_general", message: "No changes to save" }]);
      return;
    }

    // show confirmation modal
    setPendingSave({
      overrides: {
        en: { ...overrides.en },
        fr: { ...overrides.fr },
        zh: { ...overrides.zh },
      },
      trustChipConfig: { ...trustChipConfig },
      logoVariant,
    });
    setShowConfirmModal(true);
  };

  const handleConfirmSave = () => {
    if (!pendingSave) return;

    setShowConfirmModal(false);

    startTransition(async () => {
      const { payload: overrideArray } = buildOverrideDiff(pendingSave.overrides);
      const nextSavedOverrides: Record<LocaleTab, Record<string, string>> = {
        en: { ...savedOverrides.en },
        fr: { ...savedOverrides.fr },
        zh: { ...savedOverrides.zh },
      };

      for (const override of overrideArray) {
        const locale = override.locale as LocaleTab;
        if (!override.value.trim()) {
          delete nextSavedOverrides[locale][override.key];
        } else {
          nextSavedOverrides[locale][override.key] = override.value;
        }
      }

      const result = await saveHomeContent({
        overrides: overrideArray,
        trustChipConfig: pendingSave.trustChipConfig,
        logoVariant: pendingSave.logoVariant,
      });

      if (result.success) {
        setSuccessMessage("✅ Content saved and cache revalidated. Changes are live!");
        setErrors([]);
        setSavedOverrides(nextSavedOverrides);
        setOverrides({
          en: { ...nextSavedOverrides.en },
          fr: { ...nextSavedOverrides.fr },
          zh: { ...nextSavedOverrides.zh },
        });
        setSavedTrustChipConfig({ ...pendingSave.trustChipConfig });
        setSavedLogoVariant(pendingSave.logoVariant);
        setPendingSave(null);
      } else {
        setErrors(result.errors);
        setPendingSave(null);
      }
    });
  };

  const handleCancelSave = () => {
    setShowConfirmModal(false);
    setPendingSave(null);
  };

  const { changes, totalChanges, payload: overrideArray } = buildOverrideDiff(overrides);
  const changedByLocale: Record<LocaleTab, Set<string>> = {
    en: new Set(),
    fr: new Set(),
    zh: new Set(),
  };
  for (const override of overrideArray) {
    changedByLocale[override.locale as LocaleTab].add(override.key);
  }
  const trustChipEdited =
    trustChipConfig.trust_years !== savedTrustChipConfig.trust_years ||
    trustChipConfig.trust_area !== savedTrustChipConfig.trust_area ||
    trustChipConfig.trust_certified !== savedTrustChipConfig.trust_certified ||
    trustChipConfig.service_languages !== savedTrustChipConfig.service_languages ||
    trustChipConfig.showProofSection !== savedTrustChipConfig.showProofSection;
  const logoVariantEdited = logoVariant !== savedLogoVariant;

  const currentOverrides = overrides[currentTab];
  const currentBaseMessages = initialState.baseMessages[currentTab];
  const logoPaths = getLogoPaths(logoVariant);

  return (
    <Box>
      {errors.length > 0 && (
        <Alert severity="error" sx={{ mb: 2 }}>
          <Typography variant="subtitle2" fontWeight={600}>
            Validation Errors:
          </Typography>
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            {errors.map((err, i) => (
              <li key={i}>
                <strong>{err.field}:</strong> {err.message}
              </li>
            ))}
          </ul>
        </Alert>
      )}

      {successMessage && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {successMessage}
        </Alert>
      )}

      {/* Brand Assets */}
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
            Brand Assets
          </Typography>
          <ToggleButtonGroup
            value={logoVariant}
            exclusive
            onChange={(_, value) => {
              if (value) {
                handleLogoVariantChange(value as LogoVariant);
              }
            }}
            size="small"
            aria-label="logo variant toggle"
            sx={{ mb: 2 }}
          >
            <ToggleButton value={1} aria-label="logo variant 1">
              Logo 1
            </ToggleButton>
            <ToggleButton value={2} aria-label="logo variant 2">
              Logo 2
            </ToggleButton>
            <ToggleButton value={3} aria-label="logo variant 3">
              Logo 3
            </ToggleButton>
          </ToggleButtonGroup>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="caption" color="text.secondary">
                Default
              </Typography>
              <Box
                sx={{
                  mt: 1,
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 1,
                  px: 2,
                  py: 1.5,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: 64,
                  bgcolor: "background.paper",
                }}
              >
                <Image
                  src={logoPaths.normal}
                  alt="logo default preview"
                  width={160}
                  height={40}
                  style={{ objectFit: "contain" }}
                />
              </Box>
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="caption" color="text.secondary">
                White
              </Typography>
              <Box
                sx={{
                  mt: 1,
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 1,
                  px: 2,
                  py: 1.5,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: 64,
                  bgcolor: "grey.900",
                }}
              >
                <Image
                  src={logoPaths.white}
                  alt="logo white preview"
                  width={160}
                  height={40}
                  style={{ objectFit: "contain" }}
                />
              </Box>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* Trust Chip Config */}
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
            Trust Chip Visibility
          </Typography>
          <Stack direction="row" spacing={2} flexWrap="wrap">
            <FormControlLabel
              control={
                <Switch
                  checked={trustChipConfig.trust_years}
                  onChange={(e) => handleTrustChipChange("trust_years", e.target.checked)}
                />
              }
              label="Years in business"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={trustChipConfig.trust_area}
                  onChange={(e) => handleTrustChipChange("trust_area", e.target.checked)}
                />
              }
              label="Service area"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={trustChipConfig.trust_certified}
                  onChange={(e) => handleTrustChipChange("trust_certified", e.target.checked)}
                />
              }
              label="Certification"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={trustChipConfig.service_languages}
                  onChange={(e) => handleTrustChipChange("service_languages", e.target.checked)}
                />
              }
              label="Service languages"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={trustChipConfig.showProofSection}
                  onChange={(e) => handleTrustChipChange("showProofSection", e.target.checked)}
                />
              }
              label="Show proof cards"
            />
          </Stack>
        </CardContent>
      </Card>

      {/* Locale Tabs */}
      <Card variant="outlined">
        <Tabs value={currentTab} onChange={(_, val) => setCurrentTab(val)} sx={{ borderBottom: 1, borderColor: "divider" }}>
          <Tab label={`English (${changedByLocale.en.size} edited)`} value="en" />
          <Tab label={`Français (${changedByLocale.fr.size} edited)`} value="fr" />
          <Tab label={`中文 (${changedByLocale.zh.size} edited)`} value="zh" />
        </Tabs>

        <CardContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Editing {currentTab.toUpperCase()} locale. Only keys in the allowlist are editable. Empty
            values will reset to default.
          </Typography>

          <Stack spacing={2}>
            {allowedKeys.map((key) => {
              const currentValue = currentOverrides[key] ?? "";
              const baseValue = currentBaseMessages[key] ?? "";
              const normalizedCurrentValue = normalizeOverrideValue(currentTab, key, currentValue);
              const hasOverride = normalizedCurrentValue !== "";
              const isEdited = changedByLocale[currentTab].has(key);

              return (
                <Box key={key}>
                  <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
                    <Typography variant="body2" fontWeight={600}>
                      {key}
                    </Typography>
                    {hasOverride && <Chip label="overridden" size="small" color="primary" />}
                    {isEdited && <Chip label="edited" size="small" color="warning" />}
                  </Stack>

                  <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    size="small"
                    value={currentValue}
                    onChange={(e) => handleOverrideChange(currentTab, key, e.target.value)}
                    placeholder={baseValue}
                    helperText={
                      key === "contact_hours_value"
                        ? `Default: ${baseValue} · Format: Mon–Fri 9:00 AM–5:00 PM (Warehouse pickup 8:00 AM–4:00 PM)`
                        : `Default: ${baseValue}`
                    }
                  />

                  {hasOverride && (
                    <Button
                      size="small"
                      color="secondary"
                      onClick={() => handleReset(currentTab as I18nLocale, key)}
                      disabled={isPending}
                      sx={{ mt: 0.5 }}
                    >
                      Reset to default
                    </Button>
                  )}

                  <Divider sx={{ mt: 2 }} />
                </Box>
              );
            })}
          </Stack>
        </CardContent>
      </Card>

      {/* Save Button */}
      <Box sx={{ mt: 3, display: "flex", justifyContent: "flex-end" }}>
        <Button
          variant="contained"
          size="large"
          onClick={handleSaveClick}
          disabled={isPending || (totalChanges === 0 && !trustChipEdited && !logoVariantEdited)}
        >
          {isPending 
            ? "Saving..." 
            : `Save Changes (${totalChanges}${trustChipEdited ? " + trust chips" : ""}${logoVariantEdited ? " + logo" : ""})`
          }
        </Button>
      </Box>

      {/* Confirmation Modal */}
      <Dialog open={showConfirmModal} onClose={handleCancelSave} maxWidth="sm" fullWidth>
        <DialogTitle>Confirm Content Save</DialogTitle>
        <DialogContent>
          <Typography sx={{ mb: 2 }}>
            You are about to save <strong>{totalChanges}</strong> text change{totalChanges !== 1 ? "s" : ""}
            {trustChipEdited && <> and <strong>trust chip visibility settings</strong></>}
            {logoVariantEdited && <> and <strong>logo variant</strong></>}.
            Please ensure you have edited the <strong>French</strong> and <strong>Chinese</strong> translations appropriately.
          </Typography>

          {totalChanges > 0 && (
            <>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                Changes by locale:
              </Typography>
              <List dense>
                {changes.map(({ locale, keys }) => (
                  <ListItem key={locale}>
                    <ListItemText
                      primary={`${locale.toUpperCase()}: ${keys.length} keys`}
                      secondary={keys.join(", ")}
                    />
                  </ListItem>
                ))}
              </List>
            </>
          )}

          {trustChipEdited && (
            <>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1, mt: 2 }}>
                Trust chip visibility:
              </Typography>
              <List dense>
                <ListItem>
                  <ListItemText
                    primary="Years in business"
                    secondary={trustChipConfig.trust_years ? "Visible" : "Hidden"}
                  />
                </ListItem>
                <ListItem>
                  <ListItemText
                    primary="Service area"
                    secondary={trustChipConfig.trust_area ? "Visible" : "Hidden"}
                  />
                </ListItem>
                <ListItem>
                  <ListItemText
                    primary="Certification"
                    secondary={trustChipConfig.trust_certified ? "Visible" : "Hidden"}
                  />
                </ListItem>
                <ListItem>
                  <ListItemText
                    primary="Service languages"
                    secondary={trustChipConfig.service_languages ? "Visible" : "Hidden"}
                  />
                </ListItem>
                <ListItem>
                  <ListItemText
                    primary="Show proof cards"
                    secondary={trustChipConfig.showProofSection ? "Visible" : "Hidden"}
                  />
                </ListItem>
              </List>
            </>
          )}

          {logoVariantEdited && (
            <>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1, mt: 2 }}>
                Brand assets:
              </Typography>
              <List dense>
                <ListItem>
                  <ListItemText primary="Logo variant" secondary={`Logo ${logoVariant}`} />
                </ListItem>
              </List>
            </>
          )}

          <Alert severity="warning" sx={{ mt: 2 }}>
            This will update the live site immediately after cache revalidation.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelSave} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={handleConfirmSave} variant="contained" disabled={isPending}>
            {isPending ? "Saving..." : "Confirm & Save"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
