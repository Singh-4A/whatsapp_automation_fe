import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

import {
  Dialog,
  DialogContent,
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  CircularProgress,
  Stack,
  Alert,
  IconButton,
  Divider,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Autocomplete from "@mui/material/Autocomplete";

import CampaignIcon from "@mui/icons-material/Campaign";
import BusinessIcon from "@mui/icons-material/Business";
import DescriptionIcon from "@mui/icons-material/Description";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";

import {
  getBusinesses,
  getWhatsAppByBusiness,
  getApprovedTemplates,
  getContacts,
  createWhatsAppCampaignWithFlow,
  updateChatbotNode,
} from "../../api/whatsapp.api";
import { uploadTemplateMediaApi } from "../../api/templates.api";

const safeArr = (v) => (Array.isArray(v) ? v : []);

export default function WhatsAppCampaignModal({ open, onClose }) {
  const navigate = useNavigate();
  const navOnceRef = useRef(false);

  const [businesses, setBusinesses] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [mode, setMode] = useState("TEMPLATE");
  // TEMPLATE | IMAGE

  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [selectedContacts, setSelectedContacts] = useState([]);

  const [campaignName, setCampaignName] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [imageButtons, setImageButtons] = useState(["", "", ""]);

  const [loadingBusinesses, setLoadingBusinesses] = useState(false);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [loadingContacts, setLoadingContacts] = useState(false);

  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const businessId = selectedBusiness ? String(selectedBusiness?.id) : "";
  const whatsappAccountId = selectedAccount ? String(selectedAccount?.id) : "";
  const templateId = selectedTemplate ? String(selectedTemplate?.id) : "";

  const selectedContactIds = useMemo(
    () => selectedContacts.map((c) => String(c?.id)).filter(Boolean),
    [selectedContacts]
  );

  // ✅ Now template is REQUIRED at create time
  const canCreate = useMemo(() => {
    if (
      !businessId ||
      !whatsappAccountId ||
      campaignName.trim().length < 3 ||
      // selectedContactIds.length === 0 ||
      creating
    ) {
      return false;
    }

    // ================================
    // TEMPLATE MODE VALIDATION
    // ================================
    if (mode === "TEMPLATE") {
      return !!templateId;
    }

    // ================================
    // IMAGE MODE VALIDATION
    // ================================
    if (mode === "IMAGE") {

      // 1️⃣ Image must be uploaded
      if (!imageUrl || !imageUrl.startsWith("http")) {
        return false;
      }

      // 2️⃣ At least one valid button required
      const validButtons = imageButtons
        .map((b) => String(b || "").trim())
        .filter(Boolean);

      if (validButtons.length === 0) {
        return false;
      }

      // 3️⃣ Button title max 20 characters
      const invalidButton = validButtons.some(
        (btn) => btn.length > 20
      );

      if (invalidButton) {
        return false;
      }

      return true;
    }

    return false;

  }, [
    businessId,
    whatsappAccountId,
    templateId,
    campaignName,
    selectedContactIds,
    creating,
    mode,
    imageUrl,
    imageButtons
  ]);
  // reset on open
  useEffect(() => {
    if (!open) return;
    setError("");
    navOnceRef.current = false;
  }, [open]);

  // ✅ load businesses on open
  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        setLoadingBusinesses(true);
        const data = await getBusinesses({ page: 1, limit: 50, q: "" });
        setBusinesses(safeArr(data?.data || data?.items || data?.results || data));
      } catch (e) {
        setError(e?.message || "Failed to load businesses");
      } finally {
        setLoadingBusinesses(false);
      }
    })();
  }, [open]);

  // ✅ business change -> load accounts/templates/contacts + reset
  useEffect(() => {
    if (!open) return;

    setSelectedAccount(null);
    setSelectedTemplate(null);
    setSelectedContacts([]);
    setAccounts([]);
    setTemplates([]);
    setContacts([]);
    setError("");
    navOnceRef.current = false;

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
        setTemplates(safeArr(data?.data || data?.items || data?.results || data));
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
        setContacts(safeArr(data?.data || data?.items || data?.results || data));
      } catch (e) {
        setError(e?.message || "Failed to load contacts");
      } finally {
        setLoadingContacts(false);
      }
    })();
  }, [open, businessId]);

  const onCreate = async () => {
    if (!canCreate) return;

    try {
      setError("");
      setCreating(true);

      let payload = {
        businessId,
        name: campaignName.trim(),
        whatsappAccountId,
        contactIds: selectedContactIds,
        type: "FLOW",
      };

      // ================================
      // ✅ MODE BASED PAYLOAD
      // ================================
      if (mode === "TEMPLATE") {
        payload.templateId = templateId;
      }

      if (mode === "IMAGE") {
        payload.imageUrl = imageUrl;
        payload.caption = caption;
        payload.buttons = imageButtons.filter(Boolean);
      }

      const res = await createWhatsAppCampaignWithFlow(payload);
      const d = res?.data?.data || res?.data || {};

      const campaign = d?.campaign || null;
      const flow = d?.flow || null;
      const startNode = d?.startNode || null;

      const campaignId = campaign?.id;
      const flowId = flow?.id;
      const startNodeId = startNode?.id;

      if (!campaignId || !flowId || !startNodeId) {
        throw new Error("Invalid response: campaign/flow/startNode missing");
      }

      // ==================================
      // ✅ ONLY TEMPLATE MODE NEEDS UPDATE
      // ==================================
      if (mode === "TEMPLATE") {
        await updateChatbotNode(startNodeId, {
          type: "TEMPLATE",
          templateId,
          message: "",
        });
      }

      toast.success("Campaign created ✅ Opening builder...");

      if (navOnceRef.current) return;
      navOnceRef.current = true;

      if (typeof onClose === "function") onClose();

      setTimeout(() => {
        navigate(
          `/campaigns/campaign-builder/${flowId}?campaignId=${campaignId}&businessId=${businessId}`
        );
      }, 150);

    } catch (e) {
      const msg =
        e?.response?.data?.message ||
        e?.message ||
        "Failed to create campaign";

      setError(msg);
      toast.error(msg);
      navOnceRef.current = false;
    } finally {
      setCreating(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => (typeof onClose === "function" ? onClose() : null)}
      fullWidth
      maxWidth="md"
      PaperProps={{
        sx: {
          borderRadius: 5,
          overflow: "hidden",
          bgcolor: "#ffffff",
          boxShadow: "0 30px 90px rgba(0,0,0,0.25)",
        },
      }}
    >
      <DialogContent sx={{ p: { xs: 2, md: 2.5 }, background: "#f3f5f7" }}>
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
              Fill details → Select Template → Create Campaign → Builder Open
            </Typography>
          </Box>

          <IconButton onClick={() => (typeof onClose === "function" ? onClose() : null)} sx={{ bgcolor: "#fff" }}>
            <CloseRoundedIcon />
          </IconButton>
        </Stack>

        {error ? (
          <Box sx={{ mb: 1.5 }}>
            <Alert severity="error">{error}</Alert>
          </Box>
        ) : null}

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
            <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
              <Button
                variant={mode === "TEMPLATE" ? "contained" : "outlined"}
                onClick={() => setMode("TEMPLATE")}
                sx={{
                  textTransform: "none",
                  fontWeight: 700,
                  borderRadius: 999,
                }}
              >
                Template Mode
              </Button>

              <Button
                variant={mode === "IMAGE" ? "contained" : "outlined"}
                onClick={() => setMode("IMAGE")}
                sx={{
                  textTransform: "none",
                  fontWeight: 700,
                  borderRadius: 999,
                }}
              >
                option
              </Button>
            </Stack>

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
                onChange={(_, val) => setSelectedAccount(val)}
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
                onChange={(e) => setCampaignName(e.target.value)}
                label="Campaign Name"
                placeholder="e.g. New Offer"
                disabled={!businessId}
                InputProps={{
                  startAdornment: <CampaignIcon sx={{ mr: 1, color: "rgba(16,24,40,0.55)" }} />,
                }}
              />

              {/* Template */}
              {/* <Autocomplete
                options={templates}
                value={selectedTemplate}
                onChange={(_, val) => setSelectedTemplate(val)}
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
              /> */}

              {mode === "TEMPLATE" && (
                <Autocomplete
                  options={templates}
                  value={selectedTemplate}
                  onChange={(_, val) => setSelectedTemplate(val)}
                  loading={loadingTemplates}
                  disabled={!businessId}
                  getOptionLabel={(o) => o?.name || `Template #${o?.id}`}
                  renderInput={(params) => (
                    <TextField {...params} label="Select Template (Approved)" />
                  )}
                />
              )}

              {mode === "IMAGE" && (
                <Box sx={{ gridColumn: "1 / -1" }}>
                  <Box sx={{ mb: 2 }}>
                    <Button
                      variant="outlined"
                      component="label"
                      sx={{ borderRadius: 2 }}
                    >
                      Upload Image
                      <input
                        type="file"
                        hidden
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;

                          try {
                            setCreating(true);

                            const uploadedUrl = await uploadTemplateMediaApi({
                              file,
                              mediaType: "IMAGE",
                            });

                            setImageUrl(uploadedUrl);
                            toast.success("Image uploaded ✅");
                          } catch (err) {
                            toast.error("Image upload failed");
                          } finally {
                            setCreating(false);
                          }
                        }}
                      />
                    </Button>

                    {imageUrl && (
                      <Box sx={{ mt: 2 }}>
                        <img
                          src={imageUrl}
                          alt="preview"
                          style={{
                            width: "100%",
                            maxHeight: 250,
                            objectFit: "cover",
                            borderRadius: 12,
                          }}
                        />
                      </Box>
                    )}
                  </Box>
                  <TextField
                    fullWidth
                    label="Caption"
                    value={caption}
                    multiline
                    minRows={2}
                    onChange={(e) => setCaption(e.target.value)}
                    sx={{ mb: 2 }}
                  />

                  {imageButtons.map((btn, i) => (
                    <TextField
                      key={i}
                      fullWidth
                      label={`Button ${i + 1}`}
                      value={btn}
                      onChange={(e) => {
                        const copy = [...imageButtons];
                        copy[i] = e.target.value;
                        setImageButtons(copy);
                      }}
                      sx={{ mb: 1 }}
                    />
                  ))}
                </Box>
              )}

              {/* Contacts (full width) */}
              <Box sx={{ gridColumn: { xs: "1 / -1", md: "1 / -1" } }}>
                <Autocomplete
                  multiple
                  options={contacts}
                  value={selectedContacts}
                  onChange={(_, val) => setSelectedContacts(val)}
                  loading={loadingContacts}
                  disabled={!businessId}
                  isOptionEqualToValue={(a, b) => String(a?.id) === String(b?.id)}
                  getOptionLabel={(c) => {
                    const name =
                      c?.name ||
                      [c?.firstName, c?.lastName].filter(Boolean).join(" ") ||
                      "Unknown";
                    const phone = c?.phone || c?.mobile || "";
                    return phone ? `${name} (${phone})` : name;
                  }}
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

            {/* ✅ ONLY ONE BUTTON */}
            <Stack direction="row" justifyContent="flex-end">
              <Button
                variant="contained"
                startIcon={creating ? <CircularProgress size={18} /> : <AddCircleOutlineIcon />}
                disabled={!canCreate}
                onClick={onCreate}
                sx={{
                  height: 46,
                  px: 3,
                  borderRadius: 999,
                  fontWeight: 900,
                  textTransform: "none",
                  bgcolor: "#3d4a64",
                  "&:hover": { bgcolor: "#2f3a52" },
                  "&.Mui-disabled": {
                    bgcolor: "rgba(16,24,40,0.10)",
                    color: "rgba(16,24,40,0.35)",
                  },
                }}
              >
                {creating ? "Creating..." : "Create Campaign"}
              </Button>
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
