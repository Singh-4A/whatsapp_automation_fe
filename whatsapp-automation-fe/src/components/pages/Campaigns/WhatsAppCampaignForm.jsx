import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";

import {
  Dialog,
  DialogContent,
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Stack,
  Alert,
  IconButton,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Autocomplete from "@mui/material/Autocomplete";

import CampaignIcon from "@mui/icons-material/Campaign";
import BusinessIcon from "@mui/icons-material/Business";
import DescriptionIcon from "@mui/icons-material/Description";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import SendIcon from "@mui/icons-material/Send";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";

import {
  getBusinesses,
  getWhatsAppByBusiness,
  getApprovedTemplates,
  getContacts,
  createWhatsAppCampaign,
  sendWhatsAppCampaign,
} from "../../api/whatsapp.api";

const safeArr = (v) => (Array.isArray(v) ? v : []);

export default function WhatsAppCampaignModal({ open, onClose }) {
  const [businesses, setBusinesses] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [contacts, setContacts] = useState([]);

  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [selectedContacts, setSelectedContacts] = useState([]);

  const [campaignName, setCampaignName] = useState("");

  const [loadingBusinesses, setLoadingBusinesses] = useState(false);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [loadingContacts, setLoadingContacts] = useState(false);

  const [creating, setCreating] = useState(false);
  const [sending, setSending] = useState(false);

  const [campaignId, setCampaignId] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const businessId = selectedBusiness ? String(selectedBusiness?.id) : "";
  const whatsappAccountId = selectedAccount ? String(selectedAccount?.id) : "";
  const templateId = selectedTemplate ? String(selectedTemplate?.id) : "";

  const selectedContactIds = useMemo(
    () => selectedContacts.map((c) => String(c?.id)).filter(Boolean),
    [selectedContacts]
  );

  // ✅ form valid: name min 3
  const isFormValid = useMemo(() => {
    return (
      !!businessId &&
      !!templateId &&
      !!whatsappAccountId &&
      campaignName.trim().length >= 3 &&
      selectedContactIds.length > 0
    );
  }, [businessId, templateId, whatsappAccountId, campaignName, selectedContactIds]);

  const canCreate = useMemo(() => isFormValid && !creating && !sending, [
    isFormValid,
    creating,
    sending,
  ]);
  const canSend = useMemo(() => isFormValid && !sending && !creating, [
    isFormValid,
    sending,
    creating,
  ]);

  useEffect(() => {
    if (!open) return;
    setError("");
    setSuccess("");
  }, [open]);

  // ✅ businesses
  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        setLoadingBusinesses(true);
        const data = await getBusinesses({ page: 1, limit: 50, q: "" });
        const list = safeArr(data?.data || data?.items || data?.results || data);
        setBusinesses(list);
      } catch (e) {
        setError(e?.message || "Failed to load businesses");
      } finally {
        setLoadingBusinesses(false);
      }
    })();
  }, [open]);

  // ✅ business change -> accounts/templates/contacts
  useEffect(() => {
    if (!open) return;

    setSelectedAccount(null);
    setSelectedTemplate(null);
    setSelectedContacts([]);
    setCampaignId("");

    setAccounts([]);
    setTemplates([]);
    setContacts([]);

    if (!businessId) return;

    (async () => {
      try {
        setLoadingAccounts(true);
        const data = await getWhatsAppByBusiness({ businessId });
        const list = safeArr(data?.data || data?.items || data?.results || data);
        setAccounts(list);
        if (list?.length) setSelectedAccount(list[0]);
      } catch (e) {
        setError(e?.message || "Failed to load WhatsApp accounts");
      } finally {
        setLoadingAccounts(false);
      }
    })();

    (async () => {
      try {
        setLoadingTemplates(true);
        const data = await getApprovedTemplates({
          businessId,
          status: "APPROVED",
          page: 1,
          limit: 200,
          q: "",
        });
        const list = safeArr(data?.data || data?.items || data?.results || data);
        setTemplates(list);
      } catch (e) {
        setError(e?.message || "Failed to load templates");
      } finally {
        setLoadingTemplates(false);
      }
    })();

    (async () => {
      try {
        setLoadingContacts(true);
        const data = await getContacts({ businessId, search: "" });
        const list = safeArr(data?.data || data?.items || data?.results || data);
        setContacts(list);
      } catch (e) {
        setError(e?.message || "Failed to load contacts");
      } finally {
        setLoadingContacts(false);
      }
    })();
  }, [open, businessId]);

  // ✅ EXACT payload you want (second payload)
  const buildPayload = () => ({
    businessId,
    name: campaignName.trim(),
    templateId,
    whatsappAccountId,
    contactIds: selectedContactIds,
  });

  // ✅ Create: send same payload
  const onCreate = async () => {
    try {
      setError("");
      setSuccess("");
      setCreating(true);

      const payload = buildPayload();
      console.log("CREATE payload:", payload);

      const res = await createWhatsAppCampaign(payload);

      const newId =
        res?.data?.id ??
        res?.data?._id ??
        res?.data?.campaignId ??
        res?.id ??
        res?._id ??
        res?.campaignId ??
        "";

      if (newId) setCampaignId(String(newId));
      toast.success("Campaign created ✅");
       onClose(false)
      // setSuccess("Campaign created ✅");
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || "Failed to create campaign");
    } finally {
      setCreating(false);
    }
  };

  // ✅ Send: send same payload to /messages/send
  const onSend = async () => {
    try {
      setError("");
      setSuccess("");
      setSending(true);

      const payload = buildPayload();
      console.log("SEND payload:", payload);

      await sendWhatsAppCampaign(payload);

      toast.success("Campaign sent successfully ✅");

      setCampaignId("");
      setCampaignName("");
      setSelectedTemplate(null);
      setSelectedContacts([]);
      onClose(false)
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || "Failed to send campaign");
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      PaperProps={{
        sx: {
          borderRadius: 5,
          overflow: "hidden",
          // ✅ background fixed (clean like list page)
          bgcolor: "#ffffff",
          boxShadow: "0 30px 90px rgba(0,0,0,0.25)",
        },
      }}
    >
      {/* ✅ Modal outside background (clean grey) */}
      <DialogContent
        sx={{
          p: { xs: 2, md: 2.5 },
          background: "#f3f5f7", // ✅ list-page like
        }}
      >
        {/* Header */}
        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2.5,
              display: "grid",
              placeItems: "center",
              bgcolor: "rgba(37, 211, 102, 0.14)",
              border: "1px solid rgba(37, 211, 102, 0.25)",
            }}
          >
            <CampaignIcon sx={{ color: "#1aa85a" }} />
          </Box>

          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontSize: 18, fontWeight: 900, color: "#101828" }}>
              WhatsApp Campaign
            </Typography>
            <Typography sx={{ fontSize: 12, color: "rgba(16,24,40,0.55)" }}>
              Select Business → Select Account → Select Template → Select Contacts → Create/Send
            </Typography>
          </Box>

          <IconButton onClick={onClose} sx={{ bgcolor: "#fff" }}>
            <CloseRoundedIcon />
          </IconButton>
        </Stack>

        {(error || success) && (
          <Box sx={{ mb: 1.5 }}>
            {error && <Alert severity="error">{error}</Alert>}
            {success && <Alert severity="success">{success}</Alert>}
          </Box>
        )}

        <Card
          sx={{
            borderRadius: 5,
            border: "1px solid rgba(16,24,40,0.08)",
            boxShadow: "0 14px 45px rgba(16,24,40,0.08)",
            bgcolor: "#fff",
          }}
        >
          <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
            <Typography sx={{ fontWeight: 900, color: "#101828", mb: 2 }}>
              Campaign Details
            </Typography>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                gap: 2,
              }}
            >
              {/* Business */}
              <Autocomplete
                options={businesses}
                value={selectedBusiness}
                onChange={(_, val) => setSelectedBusiness(val)}
                loading={loadingBusinesses}
                getOptionLabel={(o) => o?.name || `#${o?.id}`}
                isOptionEqualToValue={(a, b) => String(a?.id) === String(b?.id)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Select Business"
                    placeholder="Type to search business..."
                    InputProps={{
                      ...params.InputProps,
                      startAdornment: (
                        <>
                          <BusinessIcon sx={{ mr: 1, color: "rgba(16,24,40,0.55)" }} />
                          {params.InputProps.startAdornment}
                        </>
                      ),
                      endAdornment: (
                        <>
                          {loadingBusinesses ? <CircularProgress size={18} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    }}
                  />
                )}
              />

              {/* Account */}
              <Autocomplete
                options={accounts}
                value={selectedAccount}
                onChange={(_, val) => {
                  setSelectedAccount(val);
                  setCampaignId("");
                }}
                loading={loadingAccounts}
                disabled={!businessId}
                getOptionLabel={(o) => o?.phoneNumber || o?.phone || o?.name || `#${o?.id}`}
                isOptionEqualToValue={(a, b) => String(a?.id) === String(b?.id)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="WhatsApp Account"
                    placeholder="Select account..."
                    InputProps={{
                      ...params.InputProps,
                      startAdornment: (
                        <>
                          <WhatsAppIcon sx={{ mr: 1, color: "rgba(16,24,40,0.55)" }} />
                          {params.InputProps.startAdornment}
                        </>
                      ),
                      endAdornment: (
                        <>
                          {loadingAccounts ? <CircularProgress size={18} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    }}
                  />
                )}
              />

              {/* Name */}
              <TextField
                value={campaignName}
                onChange={(e) => {
                  setCampaignName(e.target.value);
                  setCampaignId("");
                }}
                label="Campaign Name"
                placeholder="e.g. New Offer"
                disabled={!businessId}
                InputProps={{
                  startAdornment: (
                    <CampaignIcon sx={{ mr: 1, color: "rgba(16,24,40,0.55)" }} />
                  ),
                }}
              />

              {/* Template */}
              <Autocomplete
                options={templates}
                value={selectedTemplate}
                onChange={(_, val) => {
                  setSelectedTemplate(val);
                  setCampaignId("");
                }}
                loading={loadingTemplates}
                disabled={!businessId}
                getOptionLabel={(o) => o?.name || `Template #${o?.id}`}
                isOptionEqualToValue={(a, b) => String(a?.id) === String(b?.id)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Select Template (Approved)"
                    placeholder="Type to search template..."
                    InputProps={{
                      ...params.InputProps,
                      startAdornment: (
                        <>
                          <DescriptionIcon sx={{ mr: 1, color: "rgba(16,24,40,0.55)" }} />
                          {params.InputProps.startAdornment}
                        </>
                      ),
                      endAdornment: (
                        <>
                          {loadingTemplates ? <CircularProgress size={18} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    }}
                  />
                )}
              />

              {/* Contacts full width */}
              <Box sx={{ gridColumn: { xs: "1 / -1", md: "1 / -1" } }}>
                <Autocomplete
                  multiple
                  options={contacts}
                  value={selectedContacts}
                  onChange={(_, val) => {
                    setSelectedContacts(val);
                    setCampaignId("");
                  }}
                  loading={loadingContacts}
                  disabled={!businessId}
                  isOptionEqualToValue={(a, b) => String(a?.id) === String(b?.id)}
                  // ✅ search label: name + phone
                  getOptionLabel={(c) => {
                    const name =
                      c?.name ||
                      [c?.firstName, c?.lastName].filter(Boolean).join(" ") ||
                      "Unknown";
                    const phone = c?.phone || c?.mobile || "";
                    return phone ? `${name} (${phone})` : name;
                  }}
                  // ✅ dropdown UI: 2 lines
                  renderOption={(props, c) => {
                    const name =
                      c?.name ||
                      [c?.firstName, c?.lastName].filter(Boolean).join(" ") ||
                      "Unknown";
                    const phone = c?.phone || c?.mobile || "-";
                    return (
                      <li {...props} key={c?.id}>
                        <Box sx={{ display: "flex", flexDirection: "column" }}>
                          <Typography sx={{ fontSize: 14, fontWeight: 600 }}>{name}</Typography>
                          <Typography sx={{ fontSize: 12, opacity: 0.7 }}>{phone}</Typography>
                        </Box>
                      </li>
                    );
                  }}
                  // ✅ selected chips: name + phone
                  renderTags={(value, getTagProps) =>
                    value.map((c, index) => {
                      const name =
                        c?.name ||
                        [c?.firstName, c?.lastName].filter(Boolean).join(" ") ||
                        "Unknown";
                      const phone = c?.phone || c?.mobile || "";
                      const label = phone ? `${name} • ${phone}` : name;

                      return (
                        <Chip
                          {...getTagProps({ index })}
                          key={c?.id}
                          label={label}
                          sx={{ bgcolor: "rgba(16,24,40,0.06)" }}
                        />
                      );
                    })
                  }
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Select Contacts"
                      placeholder="Type to search contacts..."
                      InputProps={{
                        ...params.InputProps,
                        startAdornment: (
                          <>
                            <PeopleAltIcon sx={{ mr: 1, color: "rgba(16,24,40,0.55)" }} />
                            {params.InputProps.startAdornment}
                          </>
                        ),
                        endAdornment: (
                          <>
                            {loadingContacts ? <CircularProgress size={18} /> : null}
                            {params.InputProps.endAdornment}
                          </>
                        ),
                      }}
                    />
                  )}
                />

              </Box>
            </Box>

            <Divider sx={{ my: 2.5 }} />

            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={2}
              alignItems={{ xs: "stretch", md: "center" }}
              justifyContent="space-between"
            >
              <Box
                sx={{
                  flex: 1,
                  p: 2,
                  borderRadius: 4,
                  border: "1px solid rgba(16,24,40,0.08)",
                  bgcolor: "rgba(16,24,40,0.02)",
                }}
              >
                <Typography sx={{ fontWeight: 900, color: "#101828", mb: 0.5 }}>
                  Summary
                </Typography>
                <Typography sx={{ fontSize: 13, color: "rgba(16,24,40,0.75)" }}>
                  Business: <b>{selectedBusiness?.name || "-"}</b>
                  <br />
                  Account: <b>{selectedAccount?.phoneNumber || selectedAccount?.name || "-"}</b>
                  <br />
                  Template: <b>{selectedTemplate?.name || "-"}</b>
                  <br />
                  Contacts Selected: <b>{selectedContacts.length}</b>
                  <br />
                  Draft Campaign ID: <b>{campaignId || "-"}</b>
                </Typography>
              </Box>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
                <Button
                  variant="contained"
                  startIcon={creating ? <CircularProgress size={18} /> : <AddCircleOutlineIcon />}
                  disabled={!canCreate}
                  onClick={onCreate}
                  sx={{
                    height: 46,
                    px: 2.8,
                    borderRadius: 999,
                    fontWeight: 900,
                    textTransform: "none",
                    bgcolor: "#3d4a64",
                    "&:hover": { bgcolor: "#d7dce6" },
                  }}
                >
                  {creating ? "Creating..." : "Create Campaign"}
                </Button>

                <Button
                  variant="contained"
                  startIcon={sending ? <CircularProgress size={18} /> : <SendIcon />}
                  disabled={!canSend}
                  onClick={onSend}
                  sx={{
                    height: 46,
                    px: 2.8,
                    borderRadius: 999,
                    fontWeight: 900,
                    textTransform: "none",
                    bgcolor: "#22c55e",
                    "&:hover": { bgcolor: "#16a34a" },
                    "&.Mui-disabled": {
                      bgcolor: "rgba(16,24,40,0.10)",
                      color: "rgba(16,24,40,0.35)",
                    },
                  }}
                >
                  {sending ? "Sending..." : "Send Campaign"}
                </Button>
              </Stack>
            </Stack>

            <Typography sx={{ mt: 2, fontSize: 12, color: "rgba(16,24,40,0.55)" }}>
              Templates list shows only <b>APPROVED</b> templates.
            </Typography>
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  );
}
