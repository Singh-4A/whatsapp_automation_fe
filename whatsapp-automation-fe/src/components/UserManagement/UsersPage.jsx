import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Avatar,
  Stack,
  IconButton,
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
  Chip,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";

import {
  getBusinesses,
  getWhatsAppByBusiness,
  listUsersApi,
  createUserApi,
  updateUserApi,
  deleteUserApi,
} from "./userApi";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const MAX_IMG_MB = 2;
const TAKE_BUSINESS = 50;

const trim = (v) => String(v ?? "").trim();

// ✅ set your API base here (best: from env)
const API_BASE =
  (typeof process !== "undefined" && process.env.REACT_APP_API_URL) ||
  "http://localhost:5000";

const toImgUrl = (v) => {
  const s = trim(v);
  if (!s) return "";
  if (s.startsWith("http://") || s.startsWith("https://")) return s;
  if (s.startsWith("/")) return `${API_BASE}${s}`;
  return `${API_BASE}/${s}`;
};

function validateSilent({
  name,
  email,
  password,
  role,
  selectedBusiness,
  selectedWaAccountId,
  avatarFile,
  editMode,
}) {
  const e = {};
  const nm = trim(name);
  const em = trim(email);
  const pw = String(password || "");

  if (!selectedBusiness?.id) e.businessId = "Business is required";
  if (!selectedWaAccountId) e.whatsappAccountId = "WhatsApp account is required";

  if (!nm) e.name = "Name is required";
  else if (nm.length < 2) e.name = "Name must be at least 2 characters";

  // ✅ Email validation (Edit mode me disabled, but still must be present)
  if (!em) e.email = "Email is required";
  else if (!emailRegex.test(em)) e.email = "Enter a valid email";

  if (!role) e.role = "Role is required";

  // ✅ Password only required in CREATE mode
  if (!editMode) {
    if (!pw) e.password = "Password is required";
    else if (pw.length < 6) e.password = "Password must be at least 6 characters";
  }

  if (avatarFile) {
    const okType = String(avatarFile.type || "").startsWith("image/");
    const sizeMb = (avatarFile.size || 0) / (1024 * 1024);
    if (!okType) e.avatar = "Only image files allowed";
    else if (sizeMb > MAX_IMG_MB) e.avatar = `Image must be <= ${MAX_IMG_MB}MB`;
  }

  return e;
}

export default function UserManagementPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  // modal
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // ✅ edit mode
  const [editMode, setEditMode] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);

  // toast
  const [snack, setSnack] = useState({ open: false, severity: "success", message: "" });
  const showToast = (severity, message) => setSnack({ open: true, severity, message });

  // form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("USER");

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [avatarFile, setAvatarFile] = useState(null);

  // business select
  const [bizInput, setBizInput] = useState("");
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

  const avatarPreview = useMemo(() => {
    if (avatarFile) return URL.createObjectURL(avatarFile);
    return "";
  }, [avatarFile]);

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const markTouched = (k) => setTouched((p) => ({ ...p, [k]: true }));

  const recomputeErrors = useCallback(
    (override = {}) => {
      const e = validateSilent({
        name,
        email,
        password,
        role,
        selectedBusiness,
        selectedWaAccountId,
        avatarFile,
        editMode,
        ...override,
      });
      setErrors(e);
      return e;
    },
    [name, email, password, role, selectedBusiness, selectedWaAccountId, avatarFile, editMode]
  );

  const isValid = useMemo(() => {
    const e = validateSilent({
      name,
      email,
      password,
      role,
      selectedBusiness,
      selectedWaAccountId,
      avatarFile,
      editMode,
    });
    return Object.keys(e).length === 0;
  }, [name, email, password, role, selectedBusiness?.id, selectedWaAccountId, avatarFile, editMode]);

  const resetForm = () => {
    setEditMode(false);
    setEditingUserId(null);

    setName("");
    setEmail("");
    setRole("USER");

    // ✅ password always reset (edit mode me hidden anyway)
    setPassword("");
    setShowPassword(false);

    setAvatarFile(null);

    setSelectedBusiness(null);
    setSelectedWaAccountId("");
    setWaAccounts([]);

    setTouched({});
    setErrors({});
  };

  // ✅ LOAD USERS
  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      const resp = await listUsersApi({ page: 1, limit: 20, search: "" });
      const items = resp?.data?.items || [];
      setUsers(Array.isArray(items) ? items : []);
    } catch (e) {
      console.error(e);
      setUsers([]);
      showToast("error", "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // ✅ BUSINESS SEARCH
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setBizLoading(true);
        const list = await getBusinesses({ page: 1, limit: TAKE_BUSINESS, q: bizInput });
        if (!alive) return;
        setBusinesses(Array.isArray(list) ? list : []);
      } catch (e) {
        console.error("getBusinesses:", e);
        if (alive) setBusinesses([]);
      } finally {
        if (alive) setBizLoading(false);
      }
    })();
    return () => (alive = false);
  }, [bizInput]);

  // ✅ WA BY BUSINESS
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
        const list = await getWhatsAppByBusiness(businessId);
        if (!alive) return;
        setWaAccounts(Array.isArray(list) ? list : []);

        // ✅ If edit mode & already selected id exists, keep it, else auto pick first
        setSelectedWaAccountId((prev) => prev || list?.[0]?.id || "");
      } catch (e) {
        console.error("getWhatsAppByBusiness:", e);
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

  const openCreate = () => {
    resetForm();
    setOpen(true);
    setTimeout(() => recomputeErrors(), 0);
  };

  const closeModal = () => {
    if (busy) return;
    setOpen(false);
  };

  // ✅ OPEN EDIT
  const openEdit = (u) => {
    resetForm();
    setEditMode(true);
    setEditingUserId(u?.id || null);

    setName(u?.name || "");
    setEmail(u?.email || "");
    setRole(u?.role || "USER");

    // ✅ password hidden in edit mode, keep blank
    setPassword("");

    const biz = u?.businesses?.[0] || null;
    const wa = biz?.whatsappAccounts?.[0] || null;

    setSelectedBusiness(biz ? { id: biz.id, name: biz.name } : null);
    setSelectedWaAccountId(wa?.id || "");

    setOpen(true);
    setTimeout(() => recomputeErrors(), 0);
  };

  // ✅ DELETE (wire api)
  const onDelete = async (u) => {
    const ok = window.confirm(`Delete user "${u?.name || "User"}"?`);
    if (!ok) return;

    try {
      setBusy(true);
      const resp = await deleteUserApi(u.id);
      if (!resp?.success) return showToast("error", resp?.message || "Delete failed");

      showToast("success", "User deleted successfully");
      await loadUsers();
    } catch (e) {
      console.error(e);
      showToast("error", e?.response?.data?.message || "Delete failed");
    } finally {
      setBusy(false);
    }
  };

  // ✅ SAVE (create/update)
  const onSave = async () => {
    setTouched({
      businessId: true,
      whatsappAccountId: true,
      name: true,
      email: true,
      role: true,
      password: true,
      avatar: true,
    });

    const e = recomputeErrors();
    if (Object.keys(e).length) {
      showToast("error", "Please fix highlighted fields");
      return;
    }

    try {
      setBusy(true);

      if (!editMode) {
        // ✅ CREATE
        const resp = await createUserApi({
          name: trim(name),
          email: trim(email).toLowerCase(),
          password,
          role,
          businessId: selectedBusiness?.id,
          whatsappAccountId: selectedWaAccountId,
          avatarFile,
        });

        if (!resp?.success) {
          showToast("error", resp?.message || "Create failed");
          return;
        }

        setOpen(false);
        await loadUsers();
        showToast("success", "User created successfully");
        return;
      }

    //   ✅ UPDATE (email disabled, so do NOT send email)
      const resp = await updateUserApi(editingUserId, {
        name: trim(name),
        role,
        businessId: selectedBusiness?.id,
        whatsappAccountId: selectedWaAccountId,
        avatarFile,
      });
      if (!resp?.success) return showToast("error", resp?.message || "Update failed");

      showToast("warning", "Update API not connected. Add updateUserApi()");
      setOpen(false);
      await loadUsers();
    } catch (e2) {
      console.error("save:", e2);
      showToast("error", e2?.response?.data?.message || "Save failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ p: 2 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Box>
          <Typography variant="h5" fontWeight={900}>
            User Management
          </Typography>
          {/* <Typography variant="body2" sx={{ opacity: 0.7 }}>
            Create users with Business + WhatsApp Account + Photo
          </Typography> */}
        </Box>

        <Stack direction="row" gap={1}>
          <Button startIcon={<RefreshIcon />} variant="outlined" onClick={loadUsers} disabled={loading || busy}>
            Refresh
          </Button>
          <Button startIcon={<AddIcon />} variant="contained" onClick={openCreate} disabled={busy}>
            Create User
          </Button>
        </Stack>
      </Stack>

      {loading ? (
        <UsersSkeleton />
      ) : (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr", lg: "1fr 1fr 1fr" }, gap: 2 }}>
          {(users || []).map((u) => {
            const biz = u?.businesses?.[0] || null;
            const wa = biz?.whatsappAccounts?.[0] || null;

            // ✅ avatar from user OR agent
            const avatarUrlRaw = u?.avatarUrl || u?.agent?.avatarUrl || "";
            const avatarUrl = toImgUrl(avatarUrlRaw);

            return (
              <Card key={u.id} sx={{ borderRadius: 3, border: "1px solid #e5e7eb" }}>
                <CardContent>
                  <Stack direction="row" alignItems="center" justifyContent="space-between">
                    <Stack direction="row" gap={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                      <Avatar
                        src={avatarUrl || ""}
                        sx={{ width: 44, height: 44 }}
                        imgProps={{
                          onError: (e) => {
                            e.currentTarget.src = "";
                          },
                        }}
                      >
                        {(u?.name || "U").slice(0, 1).toUpperCase()}
                      </Avatar>

                      <Box sx={{ minWidth: 0 }}>
                        <Typography fontWeight={900} noWrap>
                          {u?.name || "User"}
                        </Typography>
                        <Typography variant="body2" sx={{ opacity: 0.7 }} noWrap>
                          {u?.email || "-"}
                        </Typography>
                      </Box>
                    </Stack>

                    {/* ✅ icons */}
                    <Stack direction="row" alignItems="center" gap={0.5}>
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => openEdit(u)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Delete">
                        <IconButton size="small" color="error" onClick={() => onDelete(u)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Stack>

                  <Divider sx={{ my: 1.5 }} />

                  <Stack direction="row" gap={1} flexWrap="wrap">
                    <Chip size="small" label={`Role: ${u.role}`} />
                    <Chip size="small" variant="outlined" label={u.isActive ? "Active" : "Inactive"} />
                  </Stack>

                  <Box sx={{ mt: 1 }}>
                    <Typography variant="body2" sx={{ opacity: 0.7 }}>
                      Business: <b>{biz?.name || "-"}</b>
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.7 }}>
                      WhatsApp: <b>{wa?.phoneNumber || wa?.phoneNumberId || "-"}</b>
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      )}

      {/* ✅ Modal */}
      <Dialog
        open={open}
        onClose={closeModal}
        fullWidth
        maxWidth="md"
        PaperProps={{ sx: { borderRadius: 6, p: 1 } }}
        BackdropProps={{ sx: { backdropFilter: "blur(8px)" } }}
      >
        <DialogTitle sx={{ fontWeight: 900 }}>
          {editMode ? "Edit User" : "Create User"}
          <Typography variant="body2" sx={{ opacity: 0.7, mt: 0.5 }}>
            Select business → Select WhatsApp account → Fill details → Upload photo → Save
          </Typography>
        </DialogTitle>

        <DialogContent>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2, mt: 1 }}>
            {/* Left */}
            <Box>
              {/* BUSINESS */}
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

              {/* WHATSAPP */}
              <FormControl fullWidth required sx={{ mt: 1 }} error={!!(touched.whatsappAccountId && errors.whatsappAccountId)}>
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
                    ? "Select WhatsApp number"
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

              {/* ✅ Email disabled in Edit mode */}
              <TextField
                required
                label="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => {
                  markTouched("email");
                  recomputeErrors();
                }}
                disabled={editMode} // ✅ HERE
                error={!!(touched.email && errors.email)}
                helperText={editMode ? "Email cannot be changed" : touched.email && errors.email ? errors.email : " "}
                fullWidth
                sx={{ mt: 1 }}
              />

              <FormControl fullWidth required sx={{ mt: 1 }}>
                <InputLabel>Role</InputLabel>
                <Select
                  label="Role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  onBlur={() => {
                    markTouched("role");
                    recomputeErrors();
                  }}
                >
                  <MenuItem value="ADMIN">ADMIN</MenuItem>
                  <MenuItem value="USER">USER</MenuItem>
                  <MenuItem value="AGENT">AGENT</MenuItem>
                </Select>
                <FormHelperText>Choose role</FormHelperText>
              </FormControl>

              {/* ✅ PASSWORD HIDE IN EDIT MODE */}
              {!editMode && (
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
              )}
            </Box>

            {/* Right */}
            <Box>
              <Typography fontWeight={900} sx={{ mb: 1 }}>
                User Photo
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
                  {(trim(name) || "U").slice(0, 1).toUpperCase()}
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
            {busy ? "Saving..." : editMode ? "Update User" : "Create User"}
          </Button>
        </DialogActions>
      </Dialog>

      <Backdrop open={busy} sx={{ color: "#fff", zIndex: 9999 }}>
        <CircularProgress color="inherit" />
      </Backdrop>

      <Snackbar
        open={snack.open}
        autoHideDuration={3000}
        onClose={() => setSnack((p) => ({ ...p, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity={snack.severity}
          variant="filled"
          onClose={() => setSnack((p) => ({ ...p, open: false }))}
          sx={{ borderRadius: 2 }}
        >
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

function UsersSkeleton() {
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

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr", lg: "1fr 1fr 1fr" }, gap: 2 }}>
        {Array.from({ length: 6 }).map((_, idx) => (
          <Box key={idx} sx={{ border: "1px solid #eef2f7", borderRadius: 4, p: 2, background: "#fff" }}>
            <Skeleton variant="rounded" height={26} sx={{ borderRadius: 2, mb: 1 }} />
            <Skeleton variant="rounded" height={18} sx={{ borderRadius: 2, width: "70%", mb: 2 }} />
            <Skeleton variant="rounded" height={110} sx={{ borderRadius: 4, mb: 2 }} />
          </Box>
        ))}
      </Box>
    </Box>
  );
}
