import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Avatar,
  Stack,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Divider,
  Backdrop,
  CircularProgress,
  Snackbar,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
  InputAdornment,
  Tooltip,
  Skeleton,
  Autocomplete,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import RefreshIcon from "@mui/icons-material/Refresh";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import UploadFileIcon from "@mui/icons-material/UploadFile";

import {
  getBusinesses,
  getWhatsAppByBusiness,
  fetchBusinessAgents,
  createAgentApi,
  updateAgentApi,
  disableBusinessAgentApi,
  deleteAgentApi,
} from "./inboxApi";

// helpers
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const MAX_IMG_MB = 2;
const TAKE_BUSINESS = 50;

const trim = (v) => String(v ?? "").trim();

// ✅ Always parse APIs as resp?.data?.data
const pickList = (resp) => {
  const list = resp?.data?.data ?? resp?.data ?? resp ?? [];
  return Array.isArray(list) ? list : [];
};

function validateSilent({
  mode,
  name,
  displayName,
  email,
  password,
  selectedBusiness,
  selectedWaAccountId,
  maxConcurrentValue,
  avatarFile,
}) {
  const e = {};
  const nm = trim(name);
  const dn = trim(displayName);
  const em = trim(email);
  const pw = String(password || "");

  if (!selectedBusiness?.id) e.businessId = "Business is required";
  if (!selectedWaAccountId) e.whatsappAccountId = "WhatsApp account is required";

  if (!nm) e.name = "Name is required";
  else if (nm.length < 2) e.name = "Name must be at least 2 characters";

  if (dn && dn.length > 50) e.displayName = "Display name too long";

  if (!em) e.email = "Email is required";
  else if (!emailRegex.test(em)) e.email = "Enter a valid email";

  if (mode === "CREATE") {
    if (!pw) e.password = "Password is required";
    else if (pw.length < 6) e.password = "Password must be at least 6 characters";

    if (!maxConcurrentValue || maxConcurrentValue < 1)
      e.maxConcurrent = "Max concurrent must be >= 1";
    else if (maxConcurrentValue > 1000)
      e.maxConcurrent = "Max concurrent too high (max 1000)";
  }

  if (avatarFile) {
    const okType = String(avatarFile.type || "").startsWith("image/");
    const sizeMb = (avatarFile.size || 0) / (1024 * 1024);
    if (!okType) e.avatar = "Only image files allowed";
    else if (sizeMb > MAX_IMG_MB) e.avatar = `Image must be <= ${MAX_IMG_MB}MB`;
  }

  return e;
}

export default function AgentsPage() {
  const defaultBusinessId = localStorage.getItem("businessId") || "";

  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(false);

  // modal
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("CREATE"); // CREATE | EDIT
  const [busy, setBusy] = useState(false);
  const [editingAgent, setEditingAgent] = useState(null);

  // confirm delete
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);

  // toast
  const [snack, setSnack] = useState({ open: false, severity: "success", message: "" });
  const showToast = (severity, message) => setSnack({ open: true, severity, message });

  // form fields
  const [name, setName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [maxConcurrentPreset, setMaxConcurrentPreset] = useState("50");
  const [maxConcurrentCustom, setMaxConcurrentCustom] = useState("50");

  const [avatarFile, setAvatarFile] = useState(null);

  // business select
  const [bizInput, setBizInput] = useState(""); // ✅ typed text
  const [businesses, setBusinesses] = useState([]);
  const [bizLoading, setBizLoading] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState(null);

  // wa accounts
  const [waAccounts, setWaAccounts] = useState([]);
  const [waLoading, setWaLoading] = useState(false);
  const [selectedWaAccountId, setSelectedWaAccountId] = useState("");

  // validation
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});

  const maxConcurrentValue = useMemo(() => {
    if (maxConcurrentPreset === "CUSTOM") return Number(maxConcurrentCustom || 0);
    return Number(maxConcurrentPreset || 0);
  }, [maxConcurrentPreset, maxConcurrentCustom]);

  const avatarPreview = useMemo(() => {
    if (avatarFile) return URL.createObjectURL(avatarFile);
    if (editingAgent?.avatarUrl) return editingAgent.avatarUrl;
    return "";
  }, [avatarFile, editingAgent?.avatarUrl]);

  const markTouched = (k) => setTouched((p) => ({ ...p, [k]: true }));

  const recomputeErrors = useCallback(
    (override = {}) => {
      const e = validateSilent({
        mode,
        name,
        displayName,
        email,
        password,
        selectedBusiness,
        selectedWaAccountId,
        maxConcurrentValue,
        avatarFile,
        ...override,
      });
      setErrors(e);
      return e;
    },
    [
      mode,
      name,
      displayName,
      email,
      password,
      selectedBusiness,
      selectedWaAccountId,
      maxConcurrentValue,
      avatarFile,
    ]
  );

  const isValid = useMemo(() => {
    const e = validateSilent({
      mode,
      name,
      displayName,
      email,
      password,
      selectedBusiness,
      selectedWaAccountId,
      maxConcurrentValue,
      avatarFile,
    });
    return Object.keys(e).length === 0;
  }, [
    mode,
    name,
    displayName,
    email,
    password,
    selectedBusiness?.id,
    selectedWaAccountId,
    maxConcurrentValue,
    avatarFile,
  ]);

  const resetForm = () => {
    setName("");
    setDisplayName("");
    setEmail("");
    setPassword("");
    setShowPassword(false);

    setMaxConcurrentPreset("50");
    setMaxConcurrentCustom("50");
    setAvatarFile(null);

    setTouched({});
    setErrors({});
  };

  // -----------------------
  // load businesses (search)
  // -----------------------
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setBizLoading(true);
        const resp = await getBusinesses({ page: 1, limit: TAKE_BUSINESS, q: bizInput });
        const list = pickList(resp);
        if (!alive) return;
        setBusinesses(list);
      } catch (e) {
        console.error("getBusinesses error:", e);
        if (alive) setBusinesses([]);
      } finally {
        if (alive) setBizLoading(false);
      }
    })();
    return () => (alive = false);
  }, [bizInput]);

  // default select business (once businesses loaded)
  useEffect(() => {
    if (!defaultBusinessId) return;
    if (selectedBusiness?.id) return;
    const found = (businesses || []).find((b) => b.id === defaultBusinessId);
    if (found) setSelectedBusiness(found);
  }, [businesses, defaultBusinessId, selectedBusiness?.id]);

  // -----------------------
  // fetch whatsapp accounts when business selected
  // -----------------------
  useEffect(() => {
    const businessId = selectedBusiness?.id;
    if (!businessId) {
      setWaAccounts([]);
      setSelectedWaAccountId("");
      return;
    }

    let alive = true;
    (async () => {
      try {
        setWaLoading(true);
        const resp = await getWhatsAppByBusiness(businessId);
        const list = pickList(resp);
        if (!alive) return;

        setWaAccounts(list);
        // ✅ auto select first WA
        setSelectedWaAccountId(list?.[0]?.id || "");
      } catch (e) {
        console.error("getWhatsAppByBusiness error:", e);
        if (alive) {
          setWaAccounts([]);
          setSelectedWaAccountId("");
        }
      } finally {
        if (alive) setWaLoading(false);
      }
    })();

    return () => (alive = false);
  }, [selectedBusiness?.id]);

  // -----------------------
  // load agents for selected business
  // -----------------------
  const loadAgents = useCallback(async () => {
    const businessId = selectedBusiness?.id || defaultBusinessId;
    if (!businessId) {
      setAgents([]);
      return;
    }

    try {
      setLoading(true);
      const resp = await fetchBusinessAgents(businessId);
      const list = pickList(resp);
      setAgents(list);
    } catch (e) {
      console.error("fetchBusinessAgents error:", e);
      setAgents([]);
      showToast("error", "Failed to load agents");
    } finally {
      setLoading(false);
    }
  }, [selectedBusiness?.id, defaultBusinessId]);

  useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  // -----------------------
  // open modal actions
  // -----------------------
  const openCreate = () => {
    setMode("CREATE");
    setEditingAgent(null);
    resetForm();
    setOpen(true);
    setTimeout(() => recomputeErrors(), 0);
  };

  const openEdit = (a) => {
    setMode("EDIT");
    setEditingAgent(a);

    setAvatarFile(null);
    setName(a?.user?.name || "");
    setDisplayName(a?.displayName || "");
    setEmail(a?.user?.email || "");
    setPassword("");
    setShowPassword(false);

    setTouched({});
    setErrors({});
    setOpen(true);
    setTimeout(() => recomputeErrors(), 0);
  };

  const closeModal = () => {
    if (busy) return;
    setOpen(false);
  };

  // -----------------------
  // save create/update
  // -----------------------
  const onSave = async () => {
    // touch all
    setTouched({
      businessId: true,
      whatsappAccountId: true,
      name: true,
      displayName: true,
      email: true,
      password: true,
      maxConcurrent: true,
      avatar: true,
    });

    const e = recomputeErrors();
    if (Object.keys(e).length) {
      showToast("error", "Please fix the highlighted fields");
      return;
    }

    try {
      setBusy(true);

      if (mode === "CREATE") {
        // ✅ VERY IMPORTANT: send businessId so backend creates BusinessAgent mapping
        await createAgentApi({
          businessId: selectedBusiness?.id,
          whatsappAccountId: selectedWaAccountId,
          name: trim(name),
          email: trim(email),
          password: String(password || ""),
          displayName: trim(displayName),
          maxConcurrent: Number(maxConcurrentValue || 50),
          avatarFile,
        });

        setOpen(false);
        await loadAgents();
        showToast("success", "Agent created successfully");
        return;
      }

      // EDIT
      if (!editingAgent?.id) return;

      await updateAgentApi({
        agentId: editingAgent.id,
        name: trim(name),
        displayName: trim(displayName),
        avatarFile,
      });

      setOpen(false);
      await loadAgents();
      showToast("success", "Agent updated successfully");
    } catch (e2) {
      console.error("onSave error:", e2);
      const msg = e2?.response?.data?.message || "Save failed (check console)";
      showToast("error", msg);
    } finally {
      setBusy(false);
    }
  };

  // -----------------------
  // delete/disable
  // -----------------------
  const askDelete = (agent) => {
    setConfirmTarget(agent);
    setConfirmOpen(true);
  };

  const onConfirmDelete = async () => {
    const agent = confirmTarget;
    setConfirmOpen(false);
    if (!agent?.id) return;

    try {
      setBusy(true);

      await disableBusinessAgentApi({
        businessId: selectedBusiness?.id || defaultBusinessId,
        agentId: agent.id, // ✅ agent.id (NOT user.id)
      });

      await deleteAgentApi(agent.id);

      await loadAgents();
      showToast("success", "Agent disabled successfully");
    } catch (e) {
      console.error("delete error:", e);
      const msg = e?.response?.data?.message || "Delete failed (check console)";
      showToast("error", msg);
    } finally {
      setBusy(false);
      setConfirmTarget(null);
    }
  };

  return (
    <Box sx={{ p: 2 }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Box>
          <Typography variant="h5" fontWeight={900}>
            Agents
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.7 }}>
            Create agents and assign WhatsApp account
          </Typography>
        </Box>

        <Stack direction="row" gap={1}>
          <Button startIcon={<RefreshIcon />} variant="outlined" onClick={loadAgents} disabled={loading || busy}>
            Refresh
          </Button>
          <Button startIcon={<AddIcon />} variant="contained" onClick={openCreate} disabled={busy}>
            Create Agent
          </Button>
        </Stack>
      </Stack>

      {/* Business selector top */}
      <Card sx={{ borderRadius: 3, border: "1px solid #e5e7eb", mb: 2 }}>
        <CardContent>
          <Stack direction={{ xs: "column", md: "row" }} gap={2} alignItems="center">
            <Box sx={{ flex: 1, minWidth: 260 }}>
              <Autocomplete
                options={businesses || []}
                loading={bizLoading}
                value={selectedBusiness}
                inputValue={bizInput}
                onInputChange={(e, v) => setBizInput(v)}
                onChange={(e, val) => {
                  setSelectedBusiness(val);
                  localStorage.setItem("businessId", val?.id || "");
                }}
                isOptionEqualToValue={(o, v) => o?.id === v?.id}
                getOptionLabel={(o) => o?.name || ""}
                renderInput={(params) => (
                  <TextField {...params} label="Select Business" placeholder="Type to search business..." />
                )}
              />
            </Box>

            <Box sx={{ minWidth: 280, width: { xs: "100%", md: 280 } }}>
              <FormControl fullWidth>
                <InputLabel>WhatsApp Account</InputLabel>
                <Select
                  label="WhatsApp Account"
                  value={selectedWaAccountId}
                  onChange={(e) => setSelectedWaAccountId(e.target.value)}
                  disabled={!selectedBusiness?.id || waLoading}
                >
                  {(waAccounts || []).map((a) => (
                    <MenuItem key={a.id} value={a.id}>
                      {a.phoneNumber || a.phoneNumberId || a.id}
                    </MenuItem>
                  ))}
                </Select>
                <FormHelperText>
                  {selectedBusiness?.id ? "Select which number this agent will handle" : "Select business first"}
                </FormHelperText>
              </FormControl>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* List */}
      {loading ? (
        <AgentsSkeleton />
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1fr 1fr", lg: "1fr 1fr 1fr" },
            gap: 2,
          }}
        >
          {(agents || []).map((a) => (
            <Card key={a.id} sx={{ borderRadius: 3, border: "1px solid #e5e7eb" }}>
              <CardContent>
                <Stack direction="row" alignItems="center" justifyContent="space-between">
                  <Stack direction="row" gap={1.5} alignItems="center">
                    <Avatar src={a.avatarUrl || ""} sx={{ width: 44, height: 44 }}>
                      {(a?.user?.name || "A").slice(0, 1).toUpperCase()}
                    </Avatar>

                    <Box>
                      <Typography fontWeight={900}>{a?.user?.name || "Agent"}</Typography>
                      <Typography variant="body2" sx={{ opacity: 0.7 }}>
                        {a?.user?.email || "-"}
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack direction="row" gap={0.5}>
                    <Tooltip title="Edit">
                      <IconButton onClick={() => openEdit(a)} size="small">
                        <EditOutlinedIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete / Disable">
                      <IconButton onClick={() => askDelete(a)} size="small" color="error">
                        <DeleteOutlineIcon />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </Stack>

                <Divider sx={{ my: 1.5 }} />

                <Stack direction="row" gap={1} flexWrap="wrap">
                  {a.displayName ? <Chip size="small" label={`Display: ${a.displayName}`} /> : null}
                  <Chip size="small" variant="outlined" label={`AgentID: ${String(a.id).slice(0, 8)}...`} />
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Box>
      )}

      {/* Create/Edit Modal */}
      <Dialog
        open={open}
        onClose={closeModal}
        fullWidth
        maxWidth="md"
        PaperProps={{ sx: { borderRadius: 6, p: 1 } }}
        BackdropProps={{ sx: { backdropFilter: "blur(8px)" } }}
      >
        <DialogTitle sx={{ fontWeight: 900 }}>
          {mode === "CREATE" ? "Create Agent" : "Edit Agent"}
          <Typography variant="body2" sx={{ opacity: 0.7, mt: 0.5 }}>
            Select business → Select WhatsApp account → Fill details → Save
          </Typography>
        </DialogTitle>

        <DialogContent>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2, mt: 1 }}>
            {/* Left */}
            <Box>
              {/* Business */}
              <Autocomplete
                options={businesses || []}
                loading={bizLoading}
                value={selectedBusiness}
                inputValue={bizInput}
                onInputChange={(e, v) => setBizInput(v)}
                onChange={(e, val) => {
                  setSelectedBusiness(val);
                  markTouched("businessId");
                  setTimeout(() => recomputeErrors(), 0);
                }}
                isOptionEqualToValue={(o, v) => o?.id === v?.id}
                getOptionLabel={(o) => o?.name || ""}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    required
                    label="Select Business"
                    placeholder="Type to search business..."
                    onBlur={() => markTouched("businessId")}
                    error={!!(touched.businessId && errors.businessId)}
                    helperText={touched.businessId && errors.businessId ? errors.businessId : " "}
                  />
                )}
              />

              {/* WhatsApp account */}
              <FormControl
                fullWidth
                required
                sx={{ mt: 1 }}
                error={!!(touched.whatsappAccountId && errors.whatsappAccountId)}
              >
                <InputLabel>WhatsApp Account</InputLabel>
                <Select
                  label="WhatsApp Account"
                  value={selectedWaAccountId}
                  onChange={(e) => {
                    setSelectedWaAccountId(e.target.value);
                    markTouched("whatsappAccountId");
                    setTimeout(() => recomputeErrors(), 0);
                  }}
                  onBlur={() => markTouched("whatsappAccountId")}
                  disabled={!selectedBusiness?.id || waLoading}
                >
                  {(waAccounts || []).map((a) => (
                    <MenuItem key={a.id} value={a.id}>
                      {a.phoneNumber || a.phoneNumberId || a.id}
                    </MenuItem>
                  ))}
                </Select>
                <FormHelperText>
                  {touched.whatsappAccountId && errors.whatsappAccountId
                    ? errors.whatsappAccountId
                    : selectedBusiness?.id
                    ? "Select which number agent will handle"
                    : "Select business first"}
                </FormHelperText>
              </FormControl>

              <TextField
                required
                label="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => {
                  markTouched("name");
                  recomputeErrors();
                }}
                error={!!(touched.name && errors.name)}
                helperText={touched.name && errors.name ? errors.name : " "}
                fullWidth
                sx={{ mt: 1 }}
              />

              <TextField
                label="Display Name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                onBlur={() => {
                  markTouched("displayName");
                  recomputeErrors();
                }}
                error={!!(touched.displayName && errors.displayName)}
                helperText={touched.displayName && errors.displayName ? errors.displayName : " "}
                fullWidth
                sx={{ mt: 1 }}
              />

              <TextField
                required
                label="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => {
                  markTouched("email");
                  recomputeErrors();
                }}
                error={!!(touched.email && errors.email)}
                helperText={touched.email && errors.email ? errors.email : " "}
                fullWidth
                disabled={mode === "EDIT"}
                sx={{ mt: 1 }}
              />

              {mode === "CREATE" ? (
                <TextField
                  required
                  label="Password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => {
                    markTouched("password");
                    recomputeErrors();
                  }}
                  error={!!(touched.password && errors.password)}
                  helperText={touched.password && errors.password ? errors.password : "Minimum 6 characters"}
                  fullWidth
                  sx={{ mt: 1 }}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton edge="end" onClick={() => setShowPassword((p) => !p)}>
                          {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
              ) : (
                <Typography variant="body2" sx={{ opacity: 0.7, mt: 2 }}>
                  Password edit disabled (optional later)
                </Typography>
              )}

              {mode === "CREATE" ? (
                <FormControl fullWidth required sx={{ mt: 1 }} error={!!(touched.maxConcurrent && errors.maxConcurrent)}>
                  <InputLabel>Max Concurrent</InputLabel>
                  <Select
                    label="Max Concurrent"
                    value={maxConcurrentPreset}
                    onChange={(e) => {
                      setMaxConcurrentPreset(e.target.value);
                      markTouched("maxConcurrent");
                      setTimeout(() => recomputeErrors(), 0);
                    }}
                  >
                    <MenuItem value="10">10</MenuItem>
                    <MenuItem value="20">20</MenuItem>
                    <MenuItem value="50">50</MenuItem>
                    <MenuItem value="100">100</MenuItem>
                    <MenuItem value="200">200</MenuItem>
                    <MenuItem value="CUSTOM">Custom</MenuItem>
                  </Select>

                  {maxConcurrentPreset === "CUSTOM" ? (
                    <TextField
                      label="Custom Value"
                      type="number"
                      value={maxConcurrentCustom}
                      onChange={(e) => setMaxConcurrentCustom(e.target.value)}
                      sx={{ mt: 1 }}
                      error={!!(touched.maxConcurrent && errors.maxConcurrent)}
                      helperText={touched.maxConcurrent && errors.maxConcurrent ? errors.maxConcurrent : " "}
                    />
                  ) : (
                    <FormHelperText>{touched.maxConcurrent && errors.maxConcurrent ? errors.maxConcurrent : " "}</FormHelperText>
                  )}
                </FormControl>
              ) : null}
            </Box>

            {/* Right: Photo */}
            <Box>
              <Typography fontWeight={900} sx={{ mb: 1 }}>
                Agent Photo
              </Typography>

              <Box
                sx={{
                  border: "1px dashed #cbd5e1",
                  borderRadius: 4,
                  p: 2,
                  display: "flex",
                  gap: 2,
                  alignItems: "center",
                  background: "#fff",
                }}
              >
                <Avatar src={avatarPreview || ""} sx={{ width: 92, height: 92, border: "1px solid #e2e8f0" }}>
                  {(trim(name) || "A").slice(0, 1).toUpperCase()}
                </Avatar>

                <Box sx={{ flex: 1 }}>
                  <Button variant="outlined" component="label" startIcon={<UploadFileIcon />}>
                    Upload Image
                    <input
                      hidden
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        setAvatarFile(f);
                        markTouched("avatar");
                        setTimeout(() => recomputeErrors({ avatarFile: f }), 0);
                      }}
                    />
                  </Button>

                  <Typography variant="body2" sx={{ opacity: 0.7, mt: 1 }}>
                    JPG/PNG. Max {MAX_IMG_MB}MB.
                  </Typography>

                  {touched.avatar && errors.avatar ? (
                    <Typography variant="body2" sx={{ mt: 1, color: "error.main" }}>
                      {errors.avatar}
                    </Typography>
                  ) : (
                    <Typography variant="body2" sx={{ mt: 1, opacity: 0.75 }}>
                      {avatarFile ? `Selected: ${avatarFile.name}` : " "}
                    </Typography>
                  )}
                </Box>
              </Box>
            </Box>
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 2, justifyContent: "space-between" }}>
          <Button variant="outlined" onClick={closeModal} disabled={busy}>
            Cancel
          </Button>
          <Button variant="contained" onClick={onSave} disabled={busy || !isValid}>
            {busy ? "Saving..." : mode === "CREATE" ? "Create Agent" : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Confirm disable */}
      <Dialog open={confirmOpen} onClose={() => (busy ? null : setConfirmOpen(false))} PaperProps={{ sx: { borderRadius: 4 } }}>
        <DialogTitle sx={{ fontWeight: 900 }}>Disable Agent?</DialogTitle>
        <DialogContent>
          <Typography sx={{ opacity: 0.8 }}>
            This will remove agent from business assignment and mark it inactive. Chat history stays safe.
          </Typography>
          <Typography sx={{ mt: 1 }}>
            Agent: <b>{confirmTarget?.user?.name || "Agent"}</b>
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button variant="outlined" onClick={() => setConfirmOpen(false)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="contained" color="error" onClick={onConfirmDelete} disabled={busy}>
            Disable
          </Button>
        </DialogActions>
      </Dialog>

      {/* busy overlay */}
      <Backdrop open={busy} sx={{ color: "#fff", zIndex: 9999 }}>
        <CircularProgress color="inherit" />
      </Backdrop>

      {/* toast */}
      <Snackbar
        open={snack.open}
        autoHideDuration={3000}
        onClose={() => setSnack((p) => ({ ...p, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity={snack.severity} variant="filled" onClose={() => setSnack((p) => ({ ...p, open: false }))} sx={{ borderRadius: 2 }}>
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

function AgentsSkeleton() {
  return (
    <Box sx={{ borderRadius: 4, border: "1px solid #eef2f7", background: "#fff", p: 2 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Stack direction="row" gap={1.5} alignItems="center">
          <Skeleton variant="circular" width={44} height={44} />
          <Box>
            <Skeleton variant="text" width={220} height={26} />
            <Skeleton variant="text" width={320} height={18} />
          </Box>
        </Stack>
        <Skeleton variant="rounded" width={160} height={40} sx={{ borderRadius: 3 }} />
      </Stack>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr", lg: "1fr 1fr 1fr" },
          gap: 2,
        }}
      >
        {Array.from({ length: 9 }).map((_, idx) => (
          <Box
            key={idx}
            sx={{
              border: "1px solid #eef2f7",
              borderRadius: 4,
              overflow: "hidden",
              p: 2,
              background: "#fff",
            }}
          >
            <Skeleton variant="rounded" height={26} sx={{ borderRadius: 2, mb: 1 }} />
            <Skeleton variant="rounded" height={18} sx={{ borderRadius: 2, width: "70%", mb: 2 }} />
            <Skeleton variant="rounded" height={140} sx={{ borderRadius: 4, mb: 2 }} />
            <Stack direction="row" gap={1}>
              <Skeleton variant="rounded" width={90} height={26} sx={{ borderRadius: 99 }} />
              <Skeleton variant="rounded" width={110} height={26} sx={{ borderRadius: 99 }} />
            </Stack>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
