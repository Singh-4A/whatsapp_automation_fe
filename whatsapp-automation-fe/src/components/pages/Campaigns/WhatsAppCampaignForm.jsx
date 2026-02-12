import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Chip,
  OutlinedInput,
  CircularProgress,
  Divider,
  Avatar,
  Stack,
  Alert,
  InputAdornment,
  Skeleton,
} from "@mui/material";

import CampaignIcon from "@mui/icons-material/Campaign";
import BusinessIcon from "@mui/icons-material/Business";
import DescriptionIcon from "@mui/icons-material/Description";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import SearchIcon from "@mui/icons-material/Search";
import SendIcon from "@mui/icons-material/Send";

import {
  getBusinesses,
  getApprovedTemplates,
  getContacts,
  sendWhatsAppCampaign,
} from "../../api/whatsapp.api";

import WhatsAppCampaignSkeleton from "./WhatsAppCampaignSkeleton";

const safeArr = (v) => (Array.isArray(v) ? v : []);

export default function WhatsAppCampaignForm() {
  // ✅ Business
  const [businesses, setBusinesses] = useState([]);
  const [businessId, setBusinessId] = useState("");
  const [businessSearch, setBusinessSearch] = useState("");
  const [loadingBusinesses, setLoadingBusinesses] = useState(false);

  // ✅ Campaign
  const [campaignName, setCampaignName] = useState("");

  // ✅ Template
  const [templates, setTemplates] = useState([]);
  const [templateId, setTemplateId] = useState("");
  const [templateSearch, setTemplateSearch] = useState("");
  const [loadingTemplates, setLoadingTemplates] = useState(false);

  // ✅ Contacts
  const [contacts, setContacts] = useState([]);
  const [selectedContactIds, setSelectedContactIds] = useState([]);
  const [contactSearch, setContactSearch] = useState("");
  const [loadingContacts, setLoadingContacts] = useState(false);

  // ✅ Send
  const [sending, setSending] = useState(false);

  // ✅ Alerts
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const initialLoading = useMemo(
    () => loadingBusinesses && businesses.length === 0,
    [loadingBusinesses, businesses]
  );

  const selectedBusiness = useMemo(
    () => businesses.find((b) => String(b?.id) === String(businessId)),
    [businesses, businessId]
  );

  const selectedTemplate = useMemo(
    () => templates.find((t) => String(t?.id) === String(templateId)),
    [templates, templateId]
  );

  const isValid = useMemo(() => {
    return (
      !!businessId &&
      campaignName.trim().length >= 3 &&
      !!templateId &&
      selectedContactIds.length > 0 &&
      !sending
    );
  }, [businessId, campaignName, templateId, selectedContactIds, sending]);

  // ✅ 1) Load businesses with q (debounce)
  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        setError("");
        setSuccess("");
        setLoadingBusinesses(true);

        const data = await getBusinesses({ page: 1, limit: 10, q: businessSearch });
        const list = safeArr(data?.data || data?.items || data?.results || data);

        setBusinesses(list);
        if (!businessId && list.length) setBusinessId(String(list[0]?.id));
      } catch (e) {
        setError(e?.message || "Failed to load businesses");
      } finally {
        setLoadingBusinesses(false);
      }
    }, 350);

    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessSearch]);

  // ✅ 2) When business changes: reset + fetch templates + fetch contacts
  useEffect(() => {
    if (!businessId) return;

    // reset dependent
    setTemplates([]);
    setTemplateId("");
    setTemplateSearch("");
    setContacts([]);
    setSelectedContactIds([]);
    setContactSearch("");

    // fetch templates (initial)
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

    // fetch contacts (initial)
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
  }, [businessId]);

  // ✅ 3) Template search (debounce)
  useEffect(() => {
    if (!businessId) return;

    const t = setTimeout(async () => {
      try {
        setLoadingTemplates(true);
        const data = await getApprovedTemplates({
          businessId,
          status: "APPROVED",
          page: 1,
          limit: 200,
          q: templateSearch,
        });
        const list = safeArr(data?.data || data?.items || data?.results || data);
        setTemplates(list);
        setTemplateId(""); // optional: reset template when search changes
      } catch (e) {
        setError(e?.message || "Failed to search templates");
      } finally {
        setLoadingTemplates(false);
      }
    }, 300);

    return () => clearTimeout(t);
  }, [businessId, templateSearch]);

  // ✅ 4) Contacts search (debounce)
  useEffect(() => {
    if (!businessId) return;

    const t = setTimeout(async () => {
      try {
        setLoadingContacts(true);
        const data = await getContacts({ businessId, search: contactSearch });
        const list = safeArr(data?.data || data?.items || data?.results || data);
        setContacts(list);
      } catch (e) {
        setError(e?.message || "Failed to search contacts");
      } finally {
        setLoadingContacts(false);
      }
    }, 300);

    return () => clearTimeout(t);
  }, [businessId, contactSearch]);

  // ✅ SEND
  const onSend = async () => {
    try {
      setError("");
      setSuccess("");
      setSending(true);

      const payload = {
        businessId,
        name: campaignName.trim(),
        templateId,
        contactIds: selectedContactIds,
      };

      await sendWhatsAppCampaign(payload);

      setSuccess("Campaign sent successfully ✅");
      setCampaignName("");
      setTemplateId("");
      setSelectedContactIds([]);
    } catch (e) {
      setError(e?.message || "Failed to send campaign");
    } finally {
      setSending(false);
    }
  };

  if (initialLoading) return <WhatsAppCampaignSkeleton />;

  return (
    <Box
      sx={{
        minHeight: "100vh",
        p: { xs: 2, md: 4 },
        background:
          "radial-gradient(1200px 600px at 10% 10%, rgba(37, 211, 102, 0.18), transparent), radial-gradient(900px 500px at 90% 20%, rgba(33, 150, 243, 0.12), transparent), #0b1220",
      }}
    >
      <Box sx={{ maxWidth: 1100, mx: "auto" }}>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
          <Avatar
            sx={{
              bgcolor: "rgba(37, 211, 102, 0.2)",
              color: "#25D366",
              width: 46,
              height: 46,
            }}
          >
            <CampaignIcon />
          </Avatar>

          <Box sx={{ flex: 1 }}>
            <Typography variant="h5" sx={{ color: "#fff", fontWeight: 800 }}>
              WhatsApp Campaign
            </Typography>
            <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.7)" }}>
              Select Business → Select Template → Select Contacts → Send
            </Typography>
          </Box>
        </Stack>

        {(error || success) && (
          <Box sx={{ mb: 2 }}>
            {error && <Alert severity="error">{error}</Alert>}
            {success && <Alert severity="success">{success}</Alert>}
          </Box>
        )}

        <Card
          sx={{
            borderRadius: 4,
            overflow: "hidden",
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.03))",
            border: "1px solid rgba(255,255,255,0.12)",
            boxShadow: "0 18px 50px rgba(0,0,0,0.45)",
          }}
        >
          <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
            <Typography variant="subtitle1" sx={{ color: "#fff", fontWeight: 800, mb: 2 }}>
              Campaign Details
            </Typography>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                gap: 2,
              }}
            >
              {/* Business Search */}
              <TextField
                value={businessSearch}
                onChange={(e) => setBusinessSearch(e.target.value)}
                label="Search Business"
                placeholder="type business name..."
                fullWidth
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                  endAdornment: loadingBusinesses ? (
                    <InputAdornment position="end">
                      <CircularProgress size={18} />
                    </InputAdornment>
                  ) : null,
                }}
                sx={darkFieldSx}
              />

              {/* Business Select */}
              <FormControl fullWidth sx={darkFieldSx}>
                <InputLabel id="biz-label">Select Business</InputLabel>
                <Select
                  labelId="biz-label"
                  value={businessId}
                  label="Select Business"
                  onChange={(e) => setBusinessId(e.target.value)}
                  input={<OutlinedInput label="Select Business" />}
                  startAdornment={
                    <InputAdornment position="start" sx={{ ml: 0.5 }}>
                      <BusinessIcon />
                    </InputAdornment>
                  }
                >
                  {loadingBusinesses ? (
                    Array.from({ length: 6 }).map((_, i) => (
                      <MenuItem key={i} disabled>
                        <Skeleton variant="text" width={260} height={22} />
                      </MenuItem>
                    ))
                  ) : businesses.length ? (
                    businesses.map((b) => (
                      <MenuItem key={b?.id} value={String(b?.id)}>
                        {b?.name} {b?.verified ? "✅" : ""}
                      </MenuItem>
                    ))
                  ) : (
                    <MenuItem value="" disabled>
                      No businesses found
                    </MenuItem>
                  )}
                </Select>
              </FormControl>

              {/* Campaign Name */}
              <TextField
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                label="Campaign Name"
                placeholder="e.g. Valentine Offer"
                fullWidth
                disabled={!businessId}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <CampaignIcon />
                    </InputAdornment>
                  ),
                }}
                sx={darkFieldSx}
              />

              {/* Template Search */}
              <TextField
                value={templateSearch}
                onChange={(e) => setTemplateSearch(e.target.value)}
                label="Search Template"
                placeholder="name / text..."
                fullWidth
                disabled={!businessId}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                  endAdornment: loadingTemplates ? (
                    <InputAdornment position="end">
                      <CircularProgress size={18} />
                    </InputAdornment>
                  ) : null,
                }}
                sx={darkFieldSx}
              />

              {/* Template Select */}
              <FormControl fullWidth sx={darkFieldSx}>
                <InputLabel id="tpl-label">Select Template (Approved)</InputLabel>
                <Select
                  labelId="tpl-label"
                  value={templateId}
                  label="Select Template (Approved)"
                  onChange={(e) => setTemplateId(e.target.value)}
                  input={<OutlinedInput label="Select Template (Approved)" />}
                  disabled={!businessId || loadingTemplates}
                  startAdornment={
                    <InputAdornment position="start" sx={{ ml: 0.5 }}>
                      <DescriptionIcon />
                    </InputAdornment>
                  }
                >
                  {loadingTemplates ? (
                    Array.from({ length: 6 }).map((_, i) => (
                      <MenuItem key={i} disabled>
                        <Skeleton variant="text" width={260} height={22} />
                      </MenuItem>
                    ))
                  ) : templates.length ? (
                    templates.map((t) => (
                      <MenuItem key={t?.id} value={String(t?.id)}>
                        {t?.name || `Template #${t?.id}`}
                      </MenuItem>
                    ))
                  ) : (
                    <MenuItem value="" disabled>
                      No APPROVED templates found
                    </MenuItem>
                  )}
                </Select>
              </FormControl>

              {/* Contacts Search */}
              <TextField
                value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
                label="Search Contacts"
                placeholder="name / phone..."
                fullWidth
                disabled={!businessId}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                  endAdornment: loadingContacts ? (
                    <InputAdornment position="end">
                      <CircularProgress size={18} />
                    </InputAdornment>
                  ) : null,
                }}
                sx={darkFieldSx}
              />
            </Box>

            <Divider sx={{ my: 2.5, borderColor: "rgba(255,255,255,0.10)" }} />

            <Typography variant="subtitle1" sx={{ color: "#fff", fontWeight: 800, mb: 1.5 }}>
              Select Contacts
            </Typography>

            <FormControl fullWidth sx={darkFieldSx}>
              <InputLabel id="contacts-label">Select Contacts</InputLabel>
              <Select
                labelId="contacts-label"
                multiple
                value={selectedContactIds}
                onChange={(e) => setSelectedContactIds(e.target.value)}
                input={<OutlinedInput label="Select Contacts" />}
                disabled={!businessId}
                startAdornment={
                  <InputAdornment position="start" sx={{ ml: 0.5 }}>
                    <PeopleAltIcon />
                  </InputAdornment>
                }
                renderValue={(selected) => (
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.8 }}>
                    {selected.map((id) => {
                      const c = contacts.find((x) => String(x?.id) === String(id));
                      const label =
                        c?.name ||
                        [c?.firstName, c?.lastName].filter(Boolean).join(" ") ||
                        c?.phone ||
                        `#${id}`;
                      return (
                        <Chip
                          key={id}
                          label={label}
                          onMouseDown={(ev) => ev.stopPropagation()}
                          onDelete={() =>
                            setSelectedContactIds((prev) =>
                              prev.filter((x) => String(x) !== String(id))
                            )
                          }
                          sx={{
                            bgcolor: "rgba(255,255,255,0.10)",
                            color: "#fff",
                            border: "1px solid rgba(255,255,255,0.14)",
                          }}
                        />
                      );
                    })}
                  </Box>
                )}
              >
                {loadingContacts ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <MenuItem key={i} disabled>
                      <Skeleton variant="text" width={260} height={22} />
                    </MenuItem>
                  ))
                ) : contacts.length ? (
                  contacts.map((c) => {
                    const label =
                      c?.name ||
                      [c?.firstName, c?.lastName].filter(Boolean).join(" ") ||
                      c?.phone ||
                      `Contact #${c?.id}`;
                    const sub = c?.phone || c?.mobile || c?.email || "";
                    return (
                      <MenuItem key={c?.id} value={String(c?.id)}>
                        <Box sx={{ display: "flex", flexDirection: "column" }}>
                          <Typography sx={{ fontSize: 14 }}>{label}</Typography>
                          {!!sub && (
                            <Typography sx={{ fontSize: 12, opacity: 0.7, mt: 0.2 }}>
                              {sub}
                            </Typography>
                          )}
                        </Box>
                      </MenuItem>
                    );
                  })
                ) : (
                  <MenuItem value="" disabled>
                    No contacts found
                  </MenuItem>
                )}
              </Select>
            </FormControl>

            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={2}
              justifyContent="space-between"
              alignItems={{ xs: "stretch", md: "center" }}
              sx={{ mt: 3 }}
            >
              {/* Summary */}
              <Box
                sx={{
                  p: 2,
                  borderRadius: 3,
                  border: "1px solid rgba(255,255,255,0.12)",
                  background: "rgba(255,255,255,0.04)",
                  flex: 1,
                }}
              >
                <Typography sx={{ color: "#fff", fontWeight: 700, mb: 0.5 }}>
                  Summary
                </Typography>
                <Typography sx={{ color: "rgba(255,255,255,0.75)", fontSize: 13 }}>
                  Business: <b style={{ color: "#fff" }}>{selectedBusiness?.name || "-"}</b>
                  <br />
                  Template:{" "}
                  <b style={{ color: "#fff" }}>
                    {selectedTemplate?.name || (templateId ? `#${templateId}` : "-")}
                  </b>
                  <br />
                  Contacts Selected:{" "}
                  <b style={{ color: "#fff" }}>{selectedContactIds.length}</b>
                </Typography>
              </Box>

              {/* Send Button */}
              <Button
                variant="contained"
                size="large"
                startIcon={sending ? <CircularProgress size={18} /> : <SendIcon />}
                disabled={!isValid}
                onClick={onSend}
                sx={{
                  height: 52,
                  px: 3,
                  borderRadius: 3,
                  fontWeight: 800,
                  textTransform: "none",
                  background:
                    "linear-gradient(90deg, rgba(37,211,102,1), rgba(0,200,255,1))",
                  boxShadow: "0 14px 40px rgba(37,211,102,0.22)",
                  "&:hover": {
                    filter: "brightness(1.05)",
                    boxShadow: "0 16px 46px rgba(37,211,102,0.28)",
                  },
                  "&.Mui-disabled": {
                    background: "rgba(255,255,255,0.12)",
                    color: "rgba(255,255,255,0.35)",
                  },
                }}
              >
                {sending ? "Sending..." : "Send Campaign"}
              </Button>
            </Stack>

            <Typography sx={{ mt: 2, fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
              Templates list shows only <b>APPROVED</b> templates.
            </Typography>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}

const darkFieldSx = {
  "& .MuiInputLabel-root": { color: "rgba(255,255,255,0.75)" },
  "& .MuiInputLabel-root.Mui-focused": { color: "#fff" },
  "& .MuiOutlinedInput-root": {
    color: "#fff",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 3,
    "& fieldset": { borderColor: "rgba(255,255,255,0.18)" },
    "&:hover fieldset": { borderColor: "rgba(255,255,255,0.30)" },
    "&.Mui-focused fieldset": { borderColor: "rgba(0,200,255,0.70)" },
  },
  "& .MuiSvgIcon-root": { color: "rgba(255,255,255,0.65)" },
};
