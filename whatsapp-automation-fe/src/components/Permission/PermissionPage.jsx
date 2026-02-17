// src/pages/Permission/PermissionPage.jsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  InputAdornment,
  Divider,
  Button,
  Stack,
  Switch,
  FormControlLabel,
  CircularProgress,
  Snackbar,
  Alert,
  Avatar,
  Chip,
  Skeleton,
} from "@mui/material";

import SearchIcon from "@mui/icons-material/Search";
import RefreshIcon from "@mui/icons-material/Refresh";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";

import {
  listPermissionsApi,
  listUsersForPermissionApi,
  getUserPermissionsApi,
  saveUserPermissionsApi,
} from "./permissionApi";

/* ================= helpers ================= */

const safeArr = (v) => (Array.isArray(v) ? v : []);

const initials = (name) => {
  const s = String(name || "").trim();
  if (!s) return "U";
  return s.slice(0, 1).toUpperCase();
};

const groupByModule = (perms) => {
  const map = {};
  for (const p of safeArr(perms)) {
    const m = p.module || "GENERAL";
    if (!map[m]) map[m] = [];
    map[m].push(p);
  }
  Object.keys(map).forEach((k) => {
    map[k].sort((a, b) => String(a.key).localeCompare(String(b.key)));
  });
  return map;
};

/* ================= skeletons ================= */

function UsersPanelSkeleton() {
  return (
    <Box>
      <Skeleton variant="text" width={110} height={28} sx={{ mb: 1 }} />
      <Skeleton variant="rounded" height={42} sx={{ borderRadius: 2 }} />
      <Divider sx={{ my: 1.5 }} />

      <Box sx={{ display: "grid", gap: 1 }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <Box
            key={i}
            sx={{
              display: "flex",
              gap: 1.2,
              alignItems: "center",
              p: 1,
              borderRadius: 2,
              border: "1px solid #eef2f7",
            }}
          >
            <Skeleton variant="circular" width={34} height={34} />
            <Box sx={{ flex: 1 }}>
              <Skeleton variant="text" width="60%" height={20} />
              <Skeleton variant="text" width="80%" height={16} />
            </Box>
            <Skeleton variant="rounded" width={52} height={22} sx={{ borderRadius: 2 }} />
          </Box>
        ))}
      </Box>
    </Box>
  );
}

function PermissionPanelSkeleton() {
  return (
    <Box>
      {/* top header skeleton */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        alignItems={{ xs: "stretch", sm: "center" }}
        justifyContent="space-between"
        spacing={1}
      >
        <Box>
          <Skeleton variant="text" width={200} height={24} />
          <Skeleton variant="text" width={260} height={16} />
        </Box>

        <Skeleton variant="rounded" height={40} sx={{ borderRadius: 2, width: { xs: "100%", sm: 260 } }} />
      </Stack>

      <Divider sx={{ my: 1.5 }} />

      {/* module skeletons */}
      {Array.from({ length: 3 }).map((_, mIdx) => (
        <Box key={mIdx} sx={{ mb: 2 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 0.6 }}>
            <Box>
              <Skeleton variant="text" width={120} height={20} />
              <Skeleton variant="text" width={90} height={14} />
            </Box>
            <Skeleton variant="rounded" width={120} height={26} sx={{ borderRadius: 99 }} />
          </Stack>

          <Divider sx={{ mb: 1 }} />

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" }, gap: 1 }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <Box
                key={i}
                sx={{
                  border: "1px solid #eef2f7",
                  borderRadius: 2,
                  p: 1.2,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 1,
                }}
              >
                <Box sx={{ flex: 1 }}>
                  <Skeleton variant="text" width="65%" height={18} />
                  <Skeleton variant="text" width="45%" height={14} />
                </Box>
                <Skeleton variant="rounded" width={42} height={22} sx={{ borderRadius: 99 }} />
              </Box>
            ))}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

/* ================= component ================= */

export default function PermissionPage() {
  const [loadingMaster, setLoadingMaster] = useState(false);
  const [saving, setSaving] = useState(false);

  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState("");

  const [permissions, setPermissions] = useState([]);
  const [permSearch, setPermSearch] = useState("");

  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedKeys, setSelectedKeys] = useState([]);
  const [selectedLoading, setSelectedLoading] = useState(false);

  const [snack, setSnack] = useState({ open: false, severity: "success", message: "" });
  const showToast = (severity, message) => setSnack({ open: true, severity, message });

  /* ---------- load master permissions ---------- */
  const loadMasterPermissions = useCallback(async () => {
    try {
      setLoadingMaster(true);
      const resp = await listPermissionsApi();
      const list = safeArr(resp?.data);
      setPermissions(list);
    } catch (e) {
      console.error("listPermissionsApi error:", e);
      setPermissions([]);
      showToast("error", "Failed to load permission master list");
    } finally {
      setLoadingMaster(false);
    }
  }, []);

  /* ---------- load users ---------- */
  const loadUsers = useCallback(async () => {
    try {
      setUsersLoading(true);
      const resp = await listUsersForPermissionApi({ page: 1, limit: 100, search: userSearch });
      const items = safeArr(resp?.data?.items);
      setUsers(items);

      if (!selectedUser && items.length) setSelectedUser(items[0]);
    } catch (e) {
      console.error("listUsersForPermissionApi error:", e);
      setUsers([]);
      showToast("error", "Failed to load users");
    } finally {
      setUsersLoading(false);
    }
  }, [userSearch, selectedUser]);

  /* ---------- load selected user perms ---------- */
  const loadSelectedUserPerms = useCallback(async (userId) => {
    if (!userId) {
      setSelectedKeys([]);
      return;
    }
    try {
      setSelectedLoading(true);
      const resp = await getUserPermissionsApi(userId);
      setSelectedKeys(safeArr(resp?.data));
    } catch (e) {
      console.error("getUserPermissionsApi error:", e);
      setSelectedKeys([]);
      showToast("error", "Failed to load user permissions");
    } finally {
      setSelectedLoading(false);
    }
  }, []);

  /* ---------- initial ---------- */
  useEffect(() => {
    loadMasterPermissions();
  }, [loadMasterPermissions]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (selectedUser?.id) loadSelectedUserPerms(selectedUser.id);
  }, [selectedUser?.id, loadSelectedUserPerms]);

  /* ---------- filtered master perms ---------- */
  const filteredMaster = useMemo(() => {
    const q = String(permSearch || "").trim().toLowerCase();
    if (!q) return permissions;

    return safeArr(permissions).filter((p) => {
      const k = String(p.key || "").toLowerCase();
      const n = String(p.name || "").toLowerCase();
      const m = String(p.module || "").toLowerCase();
      return k.includes(q) || n.includes(q) || m.includes(q);
    });
  }, [permissions, permSearch]);

  const grouped = useMemo(() => groupByModule(filteredMaster), [filteredMaster]);
  const modules = useMemo(() => Object.keys(grouped).sort(), [grouped]);

  /* ---------- toggles ---------- */
  const hasKey = useCallback((key) => selectedKeys.includes(key), [selectedKeys]);

  const toggleKey = (key) => {
    setSelectedKeys((prev) => {
      if (prev.includes(key)) return prev.filter((x) => x !== key);
      return [...prev, key];
    });
  };

  const setModuleAll = (moduleName, on) => {
    const keys = safeArr(grouped[moduleName]).map((p) => p.key);
    setSelectedKeys((prev) => {
      const set = new Set(prev);
      if (on) keys.forEach((k) => set.add(k));
      else keys.forEach((k) => set.delete(k));
      return Array.from(set);
    });
  };

  const moduleCounts = (moduleName) => {
    const keys = safeArr(grouped[moduleName]).map((p) => p.key);
    const onCount = keys.filter((k) => selectedKeys.includes(k)).length;
    return { onCount, total: keys.length };
  };

  const moduleState = (moduleName) => {
    const { onCount, total } = moduleCounts(moduleName);
    if (!total) return { checked: false, indeterminate: false };
    if (onCount === 0) return { checked: false, indeterminate: false };
    if (onCount === total) return { checked: true, indeterminate: false };
    return { checked: true, indeterminate: true };
  };

  /* ---------- save ---------- */
  const onSave = async () => {
    if (!selectedUser?.id) return showToast("error", "Select a user first");

    try {
      setSaving(true);
      const resp = await saveUserPermissionsApi(selectedUser.id, selectedKeys);

      if (!resp?.success) {
        showToast("error", resp?.message || "Save failed");
        return;
      }

      // if editing current user => update localStorage
      try {
        const me = JSON.parse(localStorage.getItem("user") || "null");
        if (me?.id === selectedUser.id) {
          localStorage.setItem("permissions", JSON.stringify(selectedKeys));
          // ✅ sidebar refresh immediately (no slice/context)
          window.location.reload();
        }
      } catch {}

      showToast("success", "Permissions saved");
    } catch (e) {
      console.error(e);
      showToast("error", e?.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const onRefresh = async () => {
    await Promise.all([loadMasterPermissions(), loadUsers()]);
    if (selectedUser?.id) await loadSelectedUserPerms(selectedUser.id);
  };

  const rightBusy = loadingMaster || selectedLoading || saving;
  const showUsersSkeleton = usersLoading && !users.length;
  const showPermSkeleton = (loadingMaster && !permissions.length) || (selectedLoading && !selectedKeys.length);

  return (
    <Box sx={{ p: { xs: 1.2, md: 2 } }}>
      {/* Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        alignItems={{ xs: "stretch", sm: "center" }}
        justifyContent="space-between"
        spacing={1.2}
        sx={{ mb: 2 }}
      >
        <Box>
          <Typography variant="h5" fontWeight={900}>
            Permission Management
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.7 }}>
            Select a user → enable/disable permissions → Save
          </Typography>
        </Box>

        <Stack direction="row" gap={1} justifyContent={{ xs: "flex-start", sm: "flex-end" }}>
          <Button
            startIcon={<RefreshIcon />}
            variant="outlined"
            onClick={onRefresh}
            disabled={usersLoading || loadingMaster || selectedLoading || saving}
          >
            Refresh
          </Button>

          <Button startIcon={<SaveRoundedIcon />} variant="contained" onClick={onSave} disabled={!selectedUser?.id || rightBusy}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </Stack>
      </Stack>

      {/* Layout */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "360px 1fr" },
          gap: 2,
        }}
      >
        {/* Users */}
        <Card sx={{ borderRadius: 3, border: "1px solid #e5e7eb" }}>
          <CardContent>
            {showUsersSkeleton ? (
              <UsersPanelSkeleton />
            ) : (
              <>
                <Typography fontWeight={900} sx={{ mb: 1 }}>
                  Users
                </Typography>

                <TextField
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search user..."
                  size="small"
                  fullWidth
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
                />

                <Divider sx={{ my: 1.5 }} />

                {usersLoading ? (
                  <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                    <CircularProgress size={22} />
                  </Box>
                ) : (
                  <Box sx={{ maxHeight: { xs: "40vh", md: "70vh" }, overflow: "auto", pr: 0.5 }}>
                    {users.map((u) => {
                      const active = selectedUser?.id === u.id;
                      return (
                        <Box key={u.id} onClick={() => setSelectedUser(u)} role="button" style={{ cursor: "pointer" }}>
                          <Box
                            sx={{
                              display: "flex",
                              gap: 1.2,
                              alignItems: "center",
                              p: 1,
                              borderRadius: 2,
                              border: "1px solid",
                              borderColor: active ? "rgba(43,179,163,0.45)" : "transparent",
                              bgcolor: active ? "rgba(43,179,163,0.10)" : "transparent",
                              "&:hover": { bgcolor: "rgba(2,6,23,0.04)" },
                            }}
                          >
                            <Avatar sx={{ width: 34, height: 34 }}>{initials(u?.name)}</Avatar>

                            <Box sx={{ minWidth: 0, flex: 1 }}>
                              <Typography fontWeight={800} noWrap>
                                {u?.name || "User"}
                              </Typography>
                              <Typography variant="caption" sx={{ opacity: 0.7 }} noWrap>
                                {u?.email || "-"}
                              </Typography>
                            </Box>

                            <Chip size="small" label={u?.role || "USER"} />
                          </Box>
                        </Box>
                      );
                    })}

                    {!users.length && (
                      <Typography variant="body2" sx={{ opacity: 0.7, mt: 2 }}>
                        No users found
                      </Typography>
                    )}
                  </Box>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Permissions */}
        <Card sx={{ borderRadius: 3, border: "1px solid #e5e7eb" }}>
          <CardContent>
            {showPermSkeleton ? (
              <PermissionPanelSkeleton />
            ) : (
              <>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  alignItems={{ xs: "stretch", sm: "center" }}
                  justifyContent="space-between"
                  spacing={1}
                >
                  <Box>
                    <Typography fontWeight={900}>
                      Permissions {selectedUser?.name ? `— ${selectedUser.name}` : ""}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.7 }}>
                      Toggle permissions module-wise
                    </Typography>
                  </Box>

                  <Stack direction="row" gap={1} alignItems="center" justifyContent="flex-end">
                    {selectedLoading && <CircularProgress size={20} />}
                    <TextField
                      size="small"
                      placeholder="Search permission..."
                      value={permSearch}
                      onChange={(e) => setPermSearch(e.target.value)}
                      sx={{ width: { xs: "100%", sm: 260 } }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon fontSize="small" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Stack>
                </Stack>

                <Divider sx={{ my: 1.5 }} />

                {!selectedUser?.id ? (
                  <Typography variant="body2" sx={{ opacity: 0.7 }}>
                    Select a user from left panel
                  </Typography>
                ) : (
                  <Box sx={{ maxHeight: { xs: "55vh", md: "72vh" }, overflow: "auto", pr: 0.5 }}>
                    {modules.map((m) => {
                      const st = moduleState(m);
                      const { onCount, total } = moduleCounts(m);

                      return (
                        <Box key={m} sx={{ mb: 2 }}>
                          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 0.5 }}>
                            <Box>
                              <Typography sx={{ fontWeight: 900 }}>{m}</Typography>
                              <Typography variant="caption" sx={{ opacity: 0.7 }}>
                                {onCount}/{total} enabled
                              </Typography>
                            </Box>

                            <FormControlLabel
                              label={st.indeterminate ? "Partial" : st.checked ? "All On" : "All Off"}
                              labelPlacement="start"
                              control={
                                <Switch checked={st.checked} onChange={(e) => setModuleAll(m, e.target.checked)} />
                              }
                              sx={{ m: 0 }}
                            />
                          </Stack>

                          <Divider sx={{ mb: 1 }} />

                          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" }, gap: 1 }}>
                            {safeArr(grouped[m]).map((p) => (
                              <Box
                                key={p.key}
                                sx={{
                                  border: "1px solid #eef2f7",
                                  borderRadius: 2,
                                  p: 1.2,
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  gap: 1,
                                  bgcolor: hasKey(p.key) ? "rgba(43,179,163,0.06)" : "transparent",
                                }}
                              >
                                <Box sx={{ minWidth: 0 }}>
                                  <Typography sx={{ fontWeight: 800, fontSize: 14 }} noWrap>
                                    {p.name || p.key}
                                  </Typography>
                                  <Typography variant="caption" sx={{ opacity: 0.7 }} noWrap>
                                    {p.key}
                                  </Typography>
                                </Box>

                                <Switch checked={hasKey(p.key)} onChange={() => toggleKey(p.key)} />
                              </Box>
                            ))}
                          </Box>
                        </Box>
                      );
                    })}

                    {!modules.length && (
                      <Typography variant="body2" sx={{ opacity: 0.7 }}>
                        No permissions found. Make sure you seeded Permission table.
                      </Typography>
                    )}
                  </Box>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </Box>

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
