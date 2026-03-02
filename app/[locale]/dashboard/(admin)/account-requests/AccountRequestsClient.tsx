"use client";

import { useState } from "react";
import {
  Box,
  Typography,
  Stack,
  Card,
  CardContent,
  CardActions,
  Button,
  TextField,
  Checkbox,
  Autocomplete,
} from "@mui/material";
import type { NewCustomerInput } from "./actions";
import {
  ApproveAccountRequestParams,
  approveAccountRequest,
  rejectAccountRequest,
} from "./actions";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";

type NewCustomerFormState = {
  name: string;
  kw_customer_id: string;
  address: string;
  percent_bp: string;
  absolute_off_cents: string;
  creditLimitCents: string;
  netDays: string;
};

const createBlankNewCustomerForm = (): NewCustomerFormState => ({
  name: "",
  kw_customer_id: "",
  address: "",
  percent_bp: "",
  absolute_off_cents: "",
  creditLimitCents: "",
  netDays: "",
});

const parseRequiredNumberInput = (value: string): number | null => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
};

const parseOptionalNumberInput = (value: string): number | undefined => {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return parsed;
};

type AccountRequest = {
  id: string;
  email: string;
  name: string;
  company: string;
  message?: string | null;
  createdAt: string;
};

type CustomerOption = { id: string; name?: string | null };

export default function AccountRequestsClient({
  initialRequests,
  customers,
}: {
  initialRequests: AccountRequest[];
  customers: CustomerOption[];
}) {
  const router = useRouter();
  const t = useTranslations("admin.accountRequests");
  const tErrors = useTranslations("errors");
  const [requests, setRequests] = useState<AccountRequest[]>(initialRequests);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [createNewCustomer, setCreateNewCustomer] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [newCustomer, setNewCustomer] = useState<NewCustomerFormState>(
    createBlankNewCustomerForm()
  );
  const [newCustomerValidationTriggered, setNewCustomerValidationTriggered] =
    useState(false);

  const parsedAbsoluteOff = parseRequiredNumberInput(
    newCustomer.absolute_off_cents
  );
  const parsedCreditLimit = parseRequiredNumberInput(
    newCustomer.creditLimitCents
  );
  const parsedNetDays = parseRequiredNumberInput(newCustomer.netDays);
  const isNewCustomerFormValid =
    Boolean(newCustomer.name.trim()) &&
    parsedAbsoluteOff !== null &&
    parsedCreditLimit !== null &&
    parsedNetDays !== null;
  const showNewCustomerFieldErrors =
    createNewCustomer && newCustomerValidationTriggered;

  function handleApproveClick(r: AccountRequest) {
    setError(null);
    setSuccess(null);
    // toggle edit mode on that card
    if (editingId === r.id) {
      setEditingId(null);
      setCreateNewCustomer(false);
      setSelectedCustomerId("");
      setNewCustomer(createBlankNewCustomerForm());
      setNewCustomerValidationTriggered(false);
    } else {
      setEditingId(r.id);
      setSelectedCustomerId("");
      setCreateNewCustomer(false);
      setNewCustomer({
        ...createBlankNewCustomerForm(),
        name: r.company ?? "",
      });
      setNewCustomerValidationTriggered(false);
    }
  }

  async function handleSubmit(r: AccountRequest) {
    setSuccess(null);
    if (!createNewCustomer && !selectedCustomerId) {
      setError(tErrors("select_existing_customer"));
      return;
    }

    let newCustomerPayload: NewCustomerInput | null = null;

    if (createNewCustomer) {
      setNewCustomerValidationTriggered(true);
      const trimmedName = newCustomer.name.trim();
      if (!trimmedName) {
        setError(tErrors("new_customer_name_required"));
        return;
      }

      if (
        parsedAbsoluteOff === null ||
        parsedCreditLimit === null ||
        parsedNetDays === null
      ) {
        setError(tErrors("required"));
        return;
      }

      newCustomerPayload = {
        name: trimmedName,
        kw_customer_id: parseOptionalNumberInput(newCustomer.kw_customer_id),
        address: newCustomer.address.trim() || undefined,
        percent_bp: parseOptionalNumberInput(newCustomer.percent_bp),
        absolute_off_cents: parsedAbsoluteOff,
        creditLimitCents: parsedCreditLimit,
        netDays: parsedNetDays,
      };
    }

    setLoadingId(r.id);
    setError(null);

    // new or existing customer
    const approveReq: ApproveAccountRequestParams = createNewCustomer
      ? {
          requestId: r.id,
          mode: "NEW_CUSTOMER",
          customer: newCustomerPayload!,
        }
      : {
          requestId: r.id,
          mode: "EXISTING_CUSTOMER",
          customerId: selectedCustomerId,
        };

    try {
      await approveAccountRequest(approveReq);

      // after success, you can remove request from list
      setRequests((prev) => prev.filter((x) => x.id !== r.id));
      setEditingId(null);
      setCreateNewCustomer(false);
      setSelectedCustomerId("");
      setNewCustomer(createBlankNewCustomerForm());
      setNewCustomerValidationTriggered(false);
      setSuccess(t("success"));
      setTimeout(() => {
        router.replace("/dashboard/account-requests");
      }, 800);
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error && err.message
          ? err.message
          : tErrors("approve_failed")
      );
    } finally {
      setLoadingId(null);
    }

  }

  async function handleReject(r: AccountRequest) {
    setError(null);
    setSuccess(null);
    setLoadingId(r.id);
    try {
      await rejectAccountRequest(r.id);
      setRequests((prev) => prev.filter((x) => x.id !== r.id));
      if (editingId === r.id) {
        setEditingId(null);
      }
      setCreateNewCustomer(false);
      setSelectedCustomerId("");
      setNewCustomer(createBlankNewCustomerForm());
      setNewCustomerValidationTriggered(false);
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error && err.message
          ? err.message
          : tErrors("reject_failed")
      );
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <Box p={3}>
      <Typography variant="h5" mb={2}>
        {t("title")}
      </Typography>
      {success && (
        <Typography color="success.main" mb={2}>
          {success}
        </Typography>
      )}
      {error && (
        <Typography color="error" mb={2}>
          {error}
        </Typography>
      )}

      {requests.length === 0 ? (
        <Typography color="text.secondary">{t("empty")}</Typography>
      ) : (
        <Stack spacing={2}>
          {requests.map((r) => {
            const isEditing = editingId === r.id;
            const isBusy = loadingId === r.id;
            return (
              <Card key={r.id} variant="outlined">
                <CardContent>
                  <Typography variant="subtitle1">{r.name}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {r.company} — {r.email}
                  </Typography>
                  {r.message && (
                    <Typography variant="body2" mt={1}>
                      {t("note_label", { note: r.message })}
                    </Typography>
                  )}
                  <Typography variant="caption" color="text.secondary">
                    {t("requested_at", {
                      datetime: new Date(r.createdAt).toLocaleString(),
                    })}
                  </Typography>

                  {isEditing && (
                    <Box mt={2} display="flex" flexDirection="column" gap={2}>
                      {/* pick existing or create new */}
                      <Box display="flex" alignItems="center" gap={1}>
                        <Checkbox
                          checked={createNewCustomer}
                          onChange={(e) => {
                            setCreateNewCustomer(e.target.checked);
                            setSelectedCustomerId("");
                            setError(null);
                            setNewCustomerValidationTriggered(false);
                          }}
                        />
                        <Typography>{t("create_new_customer")}</Typography>
                      </Box>

                      {!createNewCustomer ? (
                        <Autocomplete
                          size="small"
                          fullWidth
                          options={customers}
                          getOptionLabel={(option) =>
                            option.name ?? "Unnamed customer"
                          }
                          value={
                            customers.find(
                              (c) => c.id === selectedCustomerId
                            ) || null
                          }
                          onChange={(_, val) =>
                            setSelectedCustomerId(val ? val.id : "")
                          }
                          renderInput={(params) => (
                            <TextField {...params} label={t("existing_customer")} />
                          )}
                          isOptionEqualToValue={(opt, val) => opt.id === val.id}
                        />
                      ) : (
                        <>
                          <TextField
                            label={t("new_customer_name")}
                            value={newCustomer.name}
                            onChange={(e) =>
                              setNewCustomer((prev) => ({
                                ...prev,
                                name: e.target.value,
                              }))
                            }
                            size="small"
                            fullWidth
                            error={
                              showNewCustomerFieldErrors &&
                              !newCustomer.name.trim()
                            }
                            helperText={
                              showNewCustomerFieldErrors &&
                              !newCustomer.name.trim()
                                ? tErrors("required")
                                : undefined
                            }
                          />
                          <TextField
                            label={t("kw_customer_id")}
                            type="number"
                            value={newCustomer.kw_customer_id}
                            onChange={(e) =>
                              setNewCustomer((prev) => ({
                                ...prev,
                                kw_customer_id: e.target.value,
                              }))
                            }
                            size="small"
                            fullWidth
                            inputProps={{ min: 0 }}
                          />
                          <TextField
                            label={t("address")}
                            value={newCustomer.address}
                            onChange={(e) =>
                              setNewCustomer((prev) => ({
                                ...prev,
                                address: e.target.value ?? "",
                              }))
                            }
                            error={
                              newCustomer.address !== "" &&
                              !/^[\w\s.,'-]{5,}$/.test(newCustomer.address)
                            }
                            helperText={
                              newCustomer.address !== "" &&
                              !/^[\w\s.,'-]{5,}$/.test(newCustomer.address)
                                ? tErrors("address_invalid")
                                : ""
                            }
                          />
                          <TextField
                            label={t("percent_discount")}
                            type="number"
                            size="small"
                            value={newCustomer.percent_bp}
                            onChange={(e) =>
                              setNewCustomer((prev) => ({
                                ...prev,
                                percent_bp: e.target.value,
                              }))
                            }
                            inputProps={{ min: 0 }}
                          />
                          <TextField
                            label={t("absolute_off_cents")}
                            type="number"
                            size="small"
                            value={newCustomer.absolute_off_cents}
                            onChange={(e) =>
                              setNewCustomer((prev) => ({
                                ...prev,
                                absolute_off_cents: e.target.value,
                              }))
                            }
                            error={
                              showNewCustomerFieldErrors &&
                              parsedAbsoluteOff === null
                            }
                            helperText={
                              showNewCustomerFieldErrors &&
                              parsedAbsoluteOff === null
                                ? tErrors("required")
                                : undefined
                            }
                            inputProps={{ min: 0 }}
                          />
                          <TextField
                            label={t("credit_limit")}
                            type="number"
                            size="small"
                            value={newCustomer.creditLimitCents}
                            onChange={(e) =>
                              setNewCustomer((prev) => ({
                                ...prev,
                                creditLimitCents: e.target.value,
                              }))
                            }
                            error={
                              showNewCustomerFieldErrors &&
                              parsedCreditLimit === null
                            }
                            helperText={
                              showNewCustomerFieldErrors &&
                              parsedCreditLimit === null
                                ? tErrors("required")
                                : undefined
                            }
                            inputProps={{ min: 0 }}
                          />
                          <TextField
                            label={t("net_days")}
                            type="number"
                            size="small"
                            value={newCustomer.netDays}
                            onChange={(e) =>
                              setNewCustomer((prev) => ({
                                ...prev,
                                netDays: e.target.value,
                              }))
                            }
                            error={
                              showNewCustomerFieldErrors &&
                              parsedNetDays === null
                            }
                            helperText={
                              showNewCustomerFieldErrors &&
                              parsedNetDays === null
                                ? tErrors("required")
                                : undefined
                            }
                            inputProps={{ min: 0 }}
                          />
                        </>
                      )}

                      {/* role / access */}
                      {/* <TextField
                        select
                        label="role"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        size="small"
                        fullWidth
                      >
                        <MenuItem value="buyer">Buyer</MenuItem>
                        <MenuItem value="admin">Admin</MenuItem>
                      </TextField> */}

                      <Button
                        variant="contained"
                        onClick={() => handleSubmit(r)}
                        disabled={
                          isBusy ||
                          (createNewCustomer
                            ? !isNewCustomerFormValid
                            : !selectedCustomerId)
                        }
                      >
                        {t("submit")}
                      </Button>
                    </Box>
                  )}
                </CardContent>
                <CardActions sx={{ justifyContent: "flex-end" }}>
                  <Button
                    size="small"
                    color="success"
                    onClick={() => handleApproveClick(r)}
                    disabled={isBusy}
                  >
                    {isEditing ? t("cancel") : t("approve")}
                  </Button>
                  <Button
                    size="small"
                    color="error"
                    onClick={() => handleReject(r)}
                    disabled={isBusy}
                  >
                    {t("reject")}
                  </Button>
                </CardActions>
              </Card>
            );
          })}
        </Stack>
      )}
    </Box>
  );
}
