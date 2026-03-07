// InboxGate_MUI.jsx
// ✅ MUI Alert + Beautiful Empty Illustration (Production ready)
// ✅ Autocomplete (Business) + Select (WhatsApp)
// ✅ Fully responsive + full page center card
// ✅ Shows clear message when NO businesses
// ✅ Uses your endpoints: getBusinesses + getWhatsAppByBusiness

import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  Stack,
  Divider,
  Alert,
  AlertTitle,
  Button,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Chip,
} from "@mui/material";
import Autocomplete from "@mui/material/Autocomplete";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import BusinessOutlinedIcon from "@mui/icons-material/BusinessOutlined";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import RefreshIcon from "@mui/icons-material/Refresh";
import { getBusinesses ,getWhatsAppByBusiness } from "../AgentManagementPage.jsx/inboxApi";


// ✅ Cute inline SVG illustration (no extra asset needed)
function EmptyIllustration() {
  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: 420,
        mx: "auto",
        opacity: 0.95,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 640 360" width="100%" height="auto">
        <defs>
          <linearGradient id="g1" x1="0" x2="1">
            <stop offset="0" stopColor="#22c55e" stopOpacity="0.18" />
            <stop offset="1" stopColor="#60a5fa" stopOpacity="0.16" />
          </linearGradient>
          <linearGradient id="g2" x1="0" x2="1">
            <stop offset="0" stopColor="#22c55e" stopOpacity="0.35" />
            <stop offset="1" stopColor="#22c55e" stopOpacity="0.15" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width="640" height="360" rx="26" fill="url(#g1)" />
        <circle cx="120" cy="80" r="46" fill="#22c55e" opacity="0.12" />
        <circle cx="520" cy="70" r="34" fill="#60a5fa" opacity="0.12" />
        <circle cx="520" cy="260" r="54" fill="#22c55e" opacity="0.09" />

        {/* Card */}
        <rect
          x="110"
          y="95"
          width="420"
          height="210"
          rx="22"
          fill="#ffffff"
          opacity="0.95"
        />
        <rect x="140" y="125" width="210" height="18" rx="9" fill="#e5e7eb" />
        <rect x="140" y="155" width="330" height="14" rx="7" fill="#edf2f7" />
        <rect x="140" y="180" width="280" height="14" rx="7" fill="#edf2f7" />

        {/* Buttons */}
        <rect x="140" y="220" width="140" height="34" rx="12" fill="url(#g2)" />
        <rect x="300" y="220" width="170" height="34" rx="12" fill="#e5e7eb" />

        {/* Small icons */}
        <circle cx="470" cy="135" r="18" fill="#22c55e" opacity="0.15" />
        <path
          d="M470 124c-6 0-11 5-11 11 0 4 2 7 5 9l-1 8 7-4c6 0 11-5 11-11 0-6-5-13-11-13z"
          fill="#22c55e"
          opacity="0.4"
        />
      </svg>
    </Box>
  );
}

export default function InboxGateMUI({
  // ✅ parent will receive selected values
  onReady, // (business, waAccount) => void

  // optional: auto navigation button
  onCreateBusiness, // () => void
}) {
  const [q, setQ] = useState("");
  const [businesses, setBusinesses] = useState([]);
  const [loadingBusinesses, setLoadingBusinesses] = useState(false);

  const [selectedBusiness, setSelectedBusiness] = useState(null);

  const [waAccounts, setWaAccounts] = useState([]);
  const [waLoading, setWaLoading] = useState(false);
  const [selectedWaAccountId, setSelectedWaAccountId] = useState("");

  // ✅ fetch businesses
  const loadBusinesses = async () => {
    setLoadingBusinesses(true);
    try {
      const res = await getBusinesses({ page: 1, limit: 50, q });
      const list = res?.data || res?.items || res?.rows || [];
      setBusinesses(Array.isArray(list) ? list : []);
    } catch (e) {
      console.error("getBusinesses error:", e);
      setBusinesses([]);
    } finally {
      setLoadingBusinesses(false);
    }
  };

  useEffect(() => {
    loadBusinesses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  // ✅ fetch WA accounts when business changes
  useEffect(() => {
    const id = selectedBusiness?.id;
    if (!id) {
      setWaAccounts([]);
      setSelectedWaAccountId("");
      return;
    }

    let alive = true;
    (async () => {
      setWaLoading(true);
      try {
        const res = await getWhatsAppByBusiness(id);
        const list = res?.data || res?.items || res?.rows || [];
        if (!alive) return;
        setWaAccounts(Array.isArray(list) ? list : []);
      } catch (e) {
        console.error("getWhatsAppByBusiness error:", e);
        if (alive) setWaAccounts([]);
      } finally {
        if (alive) setWaLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [selectedBusiness?.id]);

  // ✅ when both selected -> notify parent
  useEffect(() => {
    if (!selectedBusiness?.id || !selectedWaAccountId) return;
    const wa = waAccounts.find((x) => x.id === selectedWaAccountId) || null;
    onReady?.(selectedBusiness, wa);
  }, [selectedBusiness?.id, selectedWaAccountId, waAccounts, onReady]);

  const noBusinesses = !loadingBusinesses && businesses.length === 0;

  const waDisabled = !selectedBusiness?.id || noBusinesses;

  const waLabel = useMemo(() => {
    const w = waAccounts.find((x) => x.id === selectedWaAccountId);
    if (!w) return "";
    return w.phoneNumber || w.phone_number || w.number || w.wabaId || w.id;
  }, [waAccounts, selectedWaAccountId]);

  return (
    <Box
      sx={{
        minHeight: "calc(100vh - 24px)",
        display: "grid",
        placeItems: "center",
        px: { xs: 2, md: 4 },
        py: { xs: 2, md: 4 },
        background:
          "radial-gradient(1200px 520px at 20% 10%, rgba(34,197,94,0.10), transparent 60%), radial-gradient(900px 480px at 85% 20%, rgba(59,130,246,0.10), transparent 55%)",
      }}
    >
      <Box sx={{ width: "100%", maxWidth: 980 }}>
        {/* Header */}
        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
          <Box
            sx={{
              width: 46,
              height: 46,
              borderRadius: 3,
              display: "grid",
              placeItems: "center",
              color: "white",
              fontWeight: 900,
              background: "linear-gradient(135deg, #16a34a, #22c55e)",
              boxShadow: "0 18px 42px rgba(34,197,94,0.25)",
              flex: "0 0 auto",
            }}
          >
            W
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontSize: 24, fontWeight: 900, color: "#0f172a", lineHeight: 1.1 }}>
              Inbox
            </Typography>
            <Typography sx={{ fontSize: 13, color: "#64748b", mt: 0.25 }}>
              Choose a business and WhatsApp account to load conversations.
            </Typography>
          </Box>

          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadBusinesses}
            sx={{ borderRadius: 2, textTransform: "none" }}
          >
            Refresh
          </Button>
        </Stack>

        <Paper
          elevation={0}
          sx={{
            borderRadius: 4,
            border: "1px solid #e2e8f0",
            overflow: "hidden",
            boxShadow: "0 18px 42px rgba(15,23,42,0.08)",
          }}
        >
          {/* Top gradient header */}
          <Box
            sx={{
              px: 2.2,
              py: 2,
              background:
                "linear-gradient(135deg, rgba(34,197,94,0.14), rgba(59,130,246,0.10))",
              borderBottom: "1px solid #e2e8f0",
            }}
          >
            <Typography sx={{ fontWeight: 900, color: "#0f172a" }}>
              Setup required
            </Typography>
            <Typography sx={{ fontSize: 13, color: "#64748b", mt: 0.3 }}>
              Select values below. Once selected, chats will appear automatically.
            </Typography>
          </Box>

          <Box sx={{ p: { xs: 2, md: 2.5 } }}>
            {/* Empty businesses state */}
            {noBusinesses ? (
              <Box sx={{ display: "grid", gap: 2 }}>
                <Alert
                  severity="warning"
                  variant="filled"
                  sx={{
                    borderRadius: 3,
                    background: "linear-gradient(135deg, rgba(245,158,11,0.22), rgba(239,68,68,0.18))",
                    color: "#0f172a",
                  }}
                  icon={<InfoOutlinedIcon />}
                >
                  <AlertTitle style={{ fontWeight: 900 }}>
                    No businesses found
                  </AlertTitle>
                  You don&apos;t have any businesses yet. Please create a business first to use Inbox.
                </Alert>

                <EmptyIllustration />

                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2} justifyContent="center">
                  <Button
                    variant="contained"
                    onClick={onCreateBusiness}
                    sx={{
                      textTransform: "none",
                      borderRadius: 2.5,
                      px: 2.2,
                      py: 1.1,
                      background: "linear-gradient(135deg, #16a34a, #22c55e)",
                    }}
                  >
                    Create Business 
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={loadBusinesses}
                    sx={{ textTransform: "none", borderRadius: 2.5, px: 2.2, py: 1.1 }}
                  >
                    Refresh
                  </Button>
                </Stack>
              </Box>
            ) : (
              <>
                {/* Controls */}
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                    gap: 2,
                    alignItems: "start",
                  }}
                >
                  {/* Business Autocomplete */}
                  <Box>
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.8 }}>
                      <BusinessOutlinedIcon sx={{ color: "#16a34a" }} />
                      <Typography sx={{ fontSize: 12, fontWeight: 800, color: "#334155" }}>
                        Business <span style={{ color: "#ef4444" }}>*</span>
                      </Typography>
                    </Stack>

                    <Autocomplete
                      options={businesses}
                      value={selectedBusiness}
                      onChange={(_, v) => {
                        setSelectedBusiness(v);
                        setSelectedWaAccountId("");
                      }}
                      getOptionLabel={(o) => o?.name || ""}
                      isOptionEqualToValue={(a, b) => a?.id === b?.id}
                      loading={loadingBusinesses}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          placeholder="Search & select business..."
                          size="medium"
                          InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                              <>
                                {loadingBusinesses ? <CircularProgress size={18} /> : null}
                                {params.InputProps.endAdornment}
                              </>
                            ),
                          }}
                        />
                      )}
                      sx={{
                        "& .MuiOutlinedInput-root": {
                          borderRadius: 3,
                          background: "#fff",
                        },
                      }}
                    />

                    <Typography sx={{ fontSize: 12, color: "#94a3b8", mt: 0.8 }}>
                      Pick the business where this inbox belongs.
                    </Typography>
                  </Box>

                  {/* WhatsApp Select */}
                  <Box>
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.8 }}>
                      <WhatsAppIcon sx={{ color: "#22c55e" }} />
                      <Typography sx={{ fontSize: 12, fontWeight: 800, color: "#334155" }}>
                        WhatsApp Account <span style={{ color: "#ef4444" }}>*</span>
                      </Typography>
                    </Stack>

                    <FormControl fullWidth>
                      <InputLabel id="wa-select-label">Select WhatsApp Account</InputLabel>
                      <Select
                        labelId="wa-select-label"
                        label="Select WhatsApp Account"
                        value={selectedWaAccountId}
                        onChange={(e) => setSelectedWaAccountId(e.target.value)}
                        disabled={waDisabled}
                        sx={{
                          borderRadius: 3,
                          background: waDisabled ? "#f8fafc" : "#fff",
                        }}
                        MenuProps={{
                          PaperProps: { sx: { borderRadius: 3 } },
                        }}
                      >
                        {waLoading ? (
                          <MenuItem value="" disabled>
                            Loading WhatsApp accounts...
                          </MenuItem>
                        ) : waAccounts.length === 0 ? (
                          <MenuItem value="" disabled>
                            No WhatsApp accounts for this business
                          </MenuItem>
                        ) : (
                          waAccounts.map((w) => (
                            <MenuItem key={w.id} value={w.id}>
                              {w.phoneNumber || w.phone_number || w.number || w.wabaId || w.id}
                            </MenuItem>
                          ))
                        )}
                      </Select>
                    </FormControl>

                    <Typography sx={{ fontSize: 12, color: "#94a3b8", mt: 0.8 }}>
                      Choose which WhatsApp number will handle messages.
                    </Typography>

                    {selectedWaAccountId ? (
                      <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                        <Chip
                          size="small"
                          label={`Selected: ${waLabel}`}
                          sx={{
                            borderRadius: 999,
                            background: "rgba(34,197,94,0.12)",
                            color: "#0f172a",
                            fontWeight: 700,
                          }}
                        />
                      </Stack>
                    ) : null}
                  </Box>
                </Box>

                <Divider sx={{ my: 2 }} />

                {/* Quick Guide */}
                <Paper
                  variant="outlined"
                  sx={{
                    borderRadius: 4,
                    borderStyle: "dashed",
                    borderColor: "#cbd5e1",
                    background: "#f8fafc",
                    p: 1.8,
                  }}
                >
                  <Stack direction="row" spacing={1.2} alignItems="flex-start">
                    <Box
                      sx={{
                        width: 30,
                        height: 30,
                        borderRadius: 2,
                        display: "grid",
                        placeItems: "center",
                        background: "#e2e8f0",
                        fontWeight: 900,
                        color: "#0f172a",
                        flex: "0 0 auto",
                      }}
                    >
                      i
                    </Box>
                    <Box>
                      <Typography sx={{ fontWeight: 900, color: "#0f172a" }}>
                        Quick guide
                      </Typography>
                      <Typography sx={{ fontSize: 13, color: "#64748b", mt: 0.2 }}>
                        Step 1: Select Business → Step 2: Select WhatsApp Account → Step 3: Chats load automatically.
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: "#94a3b8", mt: 0.8 }}>
                        Tip: You can also store <b>businessId</b> &amp; <b>whatsappAccountId</b> in localStorage for auto-select.
                      </Typography>
                    </Box>
                  </Stack>
                </Paper>
              </>
            )}
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}
