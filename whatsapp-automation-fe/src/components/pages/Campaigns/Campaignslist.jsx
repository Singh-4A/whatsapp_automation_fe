// src/components/pages/Campaigns/CampaignsList.jsx
//
// Schedule aur Run Now dono par pehle Audience chunne ka form aata hai (5 se 15 contacts),
// phir message sirf usi audience ko jata hai. AudiencePicker isi file ke neeche hai (alag file nahi chahiye).

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMediaQuery } from "@mui/material";

import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Avatar,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Chip,
  IconButton,
  Tooltip,
  ToggleButton,
  ToggleButtonGroup,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  Paper,
  Pagination,
  Skeleton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  Alert,
  Autocomplete,
  Checkbox,
  CircularProgress,
  FormControlLabel,
} from "@mui/material";

import CampaignIcon from "@mui/icons-material/Campaign";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import GridViewIcon from "@mui/icons-material/GridView";
import TableRowsIcon from "@mui/icons-material/TableRows";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import VisibilityIcon from "@mui/icons-material/Visibility";
import DeleteIcon from "@mui/icons-material/Delete";
import BuildIcon from "@mui/icons-material/Build";
import ScheduleIcon from "@mui/icons-material/Schedule";
import PauseCircleOutlineIcon from "@mui/icons-material/PauseCircleOutline";
import PlayCircleOutlineIcon from "@mui/icons-material/PlayCircleOutline";
import PowerSettingsNewIcon from "@mui/icons-material/PowerSettingsNew";
import PowerOffIcon from "@mui/icons-material/PowerOff";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import SellOutlinedIcon from "@mui/icons-material/SellOutlined";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";

import CampaignsSkeleton from "./CampaignsSkeleton";
import WhatsAppCampaignModal from "./WhatsAppCampaignForm";
import ViewCampaignDialog from "./ViewCampaignDialog";
import ScheduleDateTimeField from "./ScheduleDateTimeField";
import {
  MAX_RECIPIENTS,
  MIN_RECIPIENTS,
  getScheduleBounds,
  validateRecipients,
  validateSchedule,
} from "./scheduleRules";
import {
  digitsOf,
  fetchAudience,
  fetchContacts,
  fetchStats,
  fetchTags,
  importContacts as importContactsApi,
  mapContact,
} from "../../api/contactsApi";

import {
  configureCampaign,
  getAllCampaigns,
  runCampaign,
  deleteCampaign,
  getCampaignById,
  toggleCampaignActive,
} from "../../api/campaignApi";
import AudiencePicker from "./AudiencePicker";

const STATUS_OPTIONS = ["", "DRAFT", "SCHEDULED", "SENT", "FAILED"];

const EMPTY_AUD = { recipients: 0, contactIds: [], sendToAll: true, label: "", error: "", busy: false };

const statusChipSx = (status) => {
  if (status === "SENT")
    return { bgcolor: "rgba(46, 125, 50, 0.12)", color: "#2e7d32" };
  if (status === "FAILED")
    return { bgcolor: "rgba(211, 47, 47, 0.12)", color: "#d32f2f" };
  if (status === "SCHEDULED")
    return { bgcolor: "rgba(2, 136, 209, 0.12)", color: "#0288d1" };
  return { bgcolor: "rgba(251, 140, 0, 0.12)", color: "#fb8c00" };
};

const activeChipSx = (isActive) => {
  if (isActive) {
    return { bgcolor: "rgba(46,125,50,0.12)", color: "#2e7d32" };
  }
  return { bgcolor: "rgba(0,0,0,0.06)", color: "rgba(0,0,0,0.65)" };
};

const fmtDate = (iso) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return "—";
  }
};

const safeNum = (n) => (Number.isFinite(Number(n)) ? Number(n) : 0);

export default function CampaignsList() {
  const navigate = useNavigate();

  const [view, setView] = useState("grid");

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(9);

  const [openView, setOpenView] = useState(false);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewData, setViewData] = useState(null);

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });

  const [open, setOpen] = useState(false);
  const handleClose = () => setOpen(false);

  // search debounce
  const [searchValue, setSearchValue] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQ(searchValue), 350);
    return () => clearTimeout(t);
  }, [searchValue]);

  // audience (Schedule + Run Now dialog dono mein)
  const [aud, setAud] = useState(EMPTY_AUD);
  const [audKey, setAudKey] = useState(0);

  // schedule dialog
  const [openCfg, setOpenCfg] = useState(false);
  const [cfgRow, setCfgRow] = useState(null);
  const [cfgName, setCfgName] = useState("");
  const [cfgScheduledAt, setCfgScheduledAt] = useState("");
  const [cfgScheduleError, setCfgScheduleError] = useState("");
  const [cfgBounds, setCfgBounds] = useState(getScheduleBounds());
  const [savingCfg, setSavingCfg] = useState(false);

  // run now dialog
  const [openRun, setOpenRun] = useState(false);
  const [runRow, setRunRow] = useState(null);
  const [runError, setRunError] = useState("");
  const [runningId, setRunningId] = useState("");

  // delete confirm
  const [openDel, setOpenDel] = useState(false);
  const [delRow, setDelRow] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Activate / Deactivate confirm modal
  const [openToggle, setOpenToggle] = useState(false);
  const [toggleRow, setToggleRow] = useState(null);
  const [toggling, setToggling] = useState(false);

  const total = meta?.total || 0;
  const totalPages = Math.max(meta?.totalPages || 1, 1);
  const headerRightCount = useMemo(() => `${total} campaigns`, [total]);
  const isMobile = useMediaQuery("(max-width:900px)"); // md se niche = mobile/tablet

  const fetchData = async ({ p = page, s = status, query = q } = {}) => {
    try {
      setLoading(true);
      const data = await getAllCampaigns({
        page: p,
        limit: view === "table" ? 10 : limit,
        q: query,
        status: s,
      });
      const list = Array.isArray(data?.data) ? data.data : [];
      setRows(list);
      setMeta(data?.meta || { total: list.length, totalPages: 1 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isMobile && view !== "grid") {
      setView("grid");
    }
  }, [isMobile, view]);

  useEffect(() => {
    setPage(1);
    fetchData({ p: 1, s: status, query: q });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, status, view]);

  useEffect(() => {
    fetchData({ p: page, s: status, query: q });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  // ---------------- Schedule ----------------
  const openSchedule = (row) => {
    setCfgRow(row);
    setCfgName(row?.name || "");
    setCfgScheduledAt(row?.scheduledAt ? toDatetimeLocal(row.scheduledAt) : "");
    setCfgScheduleError("");
    setCfgBounds(getScheduleBounds());
    setAud(EMPTY_AUD);
    setAudKey((k) => k + 1); // audience form fresh khule
    setOpenCfg(true);
  };

  const scheduleCampaign = async () => {
    if (!cfgRow?.id) return;

    // 1) audience: 5 se 15 contacts
    const recErr = validateRecipients(aud.recipients);
    if (recErr) {
      setCfgScheduleError(recErr);
      return;
    }

    // 2) time: aane wala hona chahiye
    const err = validateSchedule(cfgScheduledAt);
    if (err) {
      setCfgScheduleError(err);
      return;
    }

    try {
      setSavingCfg(true);

      await configureCampaign(cfgRow.id, {
        name: cfgName.trim() || cfgRow.name,
        status: "SCHEDULED",
        scheduledAt: new Date(cfgScheduledAt).toISOString(),
        sendToAll: aud.sendToAll,
        contactIds: aud.sendToAll ? [] : aud.contactIds,
      });

      setOpenCfg(false);
      await fetchData({ p: page, s: status, query: q });
    } catch (e) {
      console.error(e);
      setCfgScheduleError(
        e?.response?.data?.message || e?.message || "Schedule nahi hua"
      );
    } finally {
      setSavingCfg(false);
    }
  };

  // ---------------- Run Now ----------------
  // Buttons par onClick={() => runNow(c)} hi hai, ye ab dialog kholta hai
  const runNow = (row) => {
    if (!row?.id) return;
    setRunRow(row);
    setRunError("");
    setAud(EMPTY_AUD);
    setAudKey((k) => k + 1);
    setOpenRun(true);
  };

  const confirmRun = async () => {
    if (!runRow?.id) return;

    const recErr = validateRecipients(aud.recipients);
    if (recErr) {
      setRunError(recErr);
      return;
    }

    try {
      setRunningId(runRow.id);
      setRunError("");
      await runCampaign(runRow.id, {
        sendToAll: aud.sendToAll,
        contactIds: aud.sendToAll ? [] : aud.contactIds,
      });
      setOpenRun(false);
      await fetchData({ p: page, s: status, query: q });
    } catch (e) {
      console.error(e);
      setRunError(e?.response?.data?.message || e?.message || "Run nahi hua");
    } finally {
      setRunningId("");
    }
  };

  // ---------------- View / Builder ----------------
  const openViewModal = async (row) => {
    if (!row?.id) return;
    try {
      setOpenView(true);
      setViewLoading(true);
      setViewData(null);

      const resp = await getCampaignById(row.id);
      const campaign = resp?.data?.data || resp?.data || resp;
      setViewData(campaign || null);
    } catch (e) {
      console.error("VIEW API ERROR:", e);
      setViewData(null);
    } finally {
      setViewLoading(false);
    }
  };

  const openCampaignBuilder = (row) => {
    const builderId = row?.flowId || row?.flow?.id;
    const campaignId = row?.id;
    const businessId = row?.business?.id;

    if (!builderId || !campaignId || !businessId) return;

    const qs = new URLSearchParams();
    qs.set("campaignId", campaignId);
    qs.set("businessId", businessId);

    navigate(`/campaigns/campaign-builder/${builderId}?${qs.toString()}`);
  };

  // ---------------- Delete ----------------
  const askDelete = (row) => {
    setDelRow(row);
    setOpenDel(true);
  };

  const confirmDelete = async () => {
    if (!delRow?.id) return;
    try {
      setDeleting(true);
      await deleteCampaign(delRow.id);
      setOpenDel(false);
      setDelRow(null);

      const willBeEmpty = rows.length === 1 && page > 1;
      const nextPage = willBeEmpty ? page - 1 : page;
      if (willBeEmpty) setPage(nextPage);

      await fetchData({ p: nextPage, s: status, query: q });
    } catch (e) {
      console.error(e);
    } finally {
      setDeleting(false);
    }
  };

  // ---------------- Activate / Deactivate ----------------
  const askToggleActive = (row) => {
    setToggleRow(row);
    setOpenToggle(true);
  };

  const confirmToggleActive = async () => {
    if (!toggleRow?.id) return;
    try {
      setToggling(true);
      const nextActive = !Boolean(toggleRow?.isActive);
      await toggleCampaignActive(toggleRow.id, nextActive);
      setOpenToggle(false);
      setToggleRow(null);
      await fetchData({ p: page, s: status, query: q });
    } catch (e) {
      console.error(e);
    } finally {
      setToggling(false);
    }
  };

  const CountsInline = ({ c, loading }) => {
    const t = safeNum(c?.totalContacts);
    const s = safeNum(c?.sentCount);
    const d = safeNum(c?.deliveredCount);
    const r = safeNum(c?.readCount);
    const f = safeNum(c?.failedCount);

    if (loading) return <Skeleton width={220} />;

    return (
      <Stack direction="row" spacing={0.8} flexWrap="wrap">
        <Chip size="small" label={`Total: ${t}`} sx={{ bgcolor: "rgba(0,0,0,0.06)", fontWeight: 800 }} />
        <Chip size="small" label={`Sent: ${s}`} sx={{ bgcolor: "rgba(46,125,50,0.12)", color: "#2e7d32", fontWeight: 800 }} />
        <Chip size="small" label={`Del: ${d}`} sx={{ bgcolor: "rgba(2,136,209,0.12)", color: "#0288d1", fontWeight: 800 }} />
        <Chip size="small" label={`Read: ${r}`} sx={{ bgcolor: "rgba(156,39,176,0.12)", color: "#7b1fa2", fontWeight: 800 }} />
        <Chip size="small" label={`Fail: ${f}`} sx={{ bgcolor: "rgba(211,47,47,0.12)", color: "#d32f2f", fontWeight: 800 }} />
      </Stack>
    );
  };

  if (loading && rows.length === 0) return <CampaignsSkeleton />;

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, background: "#f6f8fb", minHeight: "100vh" }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar sx={{ bgcolor: "rgba(32, 193, 142, 0.18)", color: "#20c18e" }}>
            <CampaignIcon />
          </Avatar>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>Campaigns</Typography>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              List of all campaigns from API
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center">
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            sx={{
              borderRadius: 2,
              bgcolor: "#20c18e",
              "&:hover": { bgcolor: "#18a97c" },
              textTransform: "none",
              fontWeight: 700,
            }}
            onClick={() => setOpen(true)}
          >
            Create Campaign
          </Button>

          {!isMobile && (
            <ToggleButtonGroup
              exclusive
              value={view}
              onChange={(_, v) => v && setView(v)}
              sx={{ "& .MuiToggleButton-root": { borderRadius: 2, px: 1.2 } }}
            >
              <ToggleButton value="grid">
                <GridViewIcon fontSize="small" />
              </ToggleButton>
              <ToggleButton value="table">
                <TableRowsIcon fontSize="small" />
              </ToggleButton>
            </ToggleButtonGroup>
          )}
        </Stack>
      </Stack>

      {/* Filters */}
      <Card sx={{ borderRadius: 3, mb: 2 }}>
        <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "2fr 1fr 220px" },
              gap: 2,
              alignItems: "center",
            }}
          >
            <TextField
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search by campaign / template / business..."
              fullWidth
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: "text.secondary" }} />
                  </InputAdornment>
                ),
              }}
            />

            <FormControl fullWidth>
              <InputLabel id="status-label">All status</InputLabel>
              <Select
                labelId="status-label"
                label="All status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {STATUS_OPTIONS.map((s) => (
                  <MenuItem key={s || "ALL"} value={s}>
                    {s ? s : "All status"}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Box
              sx={{
                height: 44,
                borderRadius: 999,
                bgcolor: "#eef1f4",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
              }}
            >
              {loading ? <Skeleton width={90} /> : headerRightCount}
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* GRID */}
      {isMobile || view === "grid" ? (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 1fr" },
            gap: 2,
          }}
        >
          {(loading ? Array.from({ length: 9 }) : rows).map((c, idx) => (
            <Card key={c?.id || idx} sx={{ borderRadius: 3 }}>
              <CardContent sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                  <Typography sx={{ fontWeight: 800, pr: 1 }} noWrap>
                    {loading ? <Skeleton width={160} /> : c?.name || "—"}
                  </Typography>

                  {loading ? (
                    <Skeleton width={84} height={26} />
                  ) : (
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip
                        size="small"
                        label={c?.isActive ? "ACTIVE" : "INACTIVE"}
                        sx={{ borderRadius: 999, fontWeight: 900, ...activeChipSx(Boolean(c?.isActive)) }}
                      />
                      <Chip
                        size="small"
                        label={c?.status || "DRAFT"}
                        sx={{ borderRadius: 999, fontWeight: 800, ...statusChipSx(c?.status) }}
                      />
                    </Stack>
                  )}
                </Stack>

                <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap">
                  {loading ? (
                    <>
                      <Skeleton width={110} height={24} />
                      <Skeleton width={110} height={24} />
                    </>
                  ) : (
                    <>
                      <Chip size="small" label={c?.business?.name || "Business"} sx={{ bgcolor: "rgba(0,0,0,0.06)", fontWeight: 700 }} />
                      <Chip
                        size="small"
                        label={c?.template?.name || (c?.type === "FLOW" ? c?.flow?.name || "Flow" : "Template")}
                        sx={{ bgcolor: "rgba(0,0,0,0.06)", fontWeight: 700 }}
                      />
                    </>
                  )}
                </Stack>

                <Box sx={{ mt: 1.2 }}>
                  <CountsInline c={c} loading={loading} />
                </Box>

                <Box sx={{ mt: 1.5, borderTop: "1px solid #eee", pt: 1.2 }}>
                  <Typography sx={{ fontSize: 12, color: "text.secondary", fontWeight: 700 }}>
                    Created: {loading ? <Skeleton width={160} /> : fmtDate(c?.createdAt)}
                  </Typography>
                  <Typography sx={{ mt: 0.3, fontSize: 12, color: "text.secondary", fontWeight: 700 }}>
                    Scheduled: {loading ? <Skeleton width={160} /> : fmtDate(c?.scheduledAt)}
                  </Typography>
                </Box>

                {/* Actions */}
                <Stack direction="row" justifyContent="flex-end" spacing={1} sx={{ mt: 1.2 }}>
                  <Tooltip title="View">
                    <span>
                      <IconButton size="small" disabled={loading} onClick={() => openViewModal(c)}>
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>

                  <Tooltip title="Open Builder (Flow Configure)">
                    <span>
                      <IconButton
                        size="small"
                        disabled={loading || !c?.flowId}
                        onClick={() => openCampaignBuilder(c)}
                        sx={{
                          bgcolor: "rgba(2, 136, 209, 0.10)",
                          border: "1px solid rgba(2, 136, 209, 0.22)",
                          "&:hover": { bgcolor: "rgba(2, 136, 209, 0.16)" },
                        }}
                      >
                        <BuildIcon fontSize="small" sx={{ color: "#0288d1" }} />
                      </IconButton>
                    </span>
                  </Tooltip>

                  <Tooltip title="Schedule Campaign">
                    <span>
                      <IconButton
                        size="small"
                        disabled={loading}
                        onClick={() => openSchedule(c)}
                        sx={{
                          bgcolor: "rgba(251, 140, 0, 0.12)",
                          border: "1px solid rgba(251, 140, 0, 0.25)",
                          "&:hover": { bgcolor: "rgba(251, 140, 0, 0.18)" },
                        }}
                      >
                        <ScheduleIcon fontSize="small" sx={{ color: "#fb8c00" }} />
                      </IconButton>
                    </span>
                  </Tooltip>

                  <Tooltip title="Run Now">
                    <span>
                      <IconButton
                        size="small"
                        disabled={loading || runningId === c?.id || !c?.isActive}
                        onClick={() => runNow(c)}
                        sx={{
                          bgcolor: "rgba(32, 193, 142, 0.12)",
                          border: "1px solid rgba(32, 193, 142, 0.25)",
                          "&:hover": { bgcolor: "rgba(32, 193, 142, 0.18)" },
                        }}
                      >
                        <PlayArrowIcon fontSize="small" sx={{ color: "#18a97c" }} />
                      </IconButton>
                    </span>
                  </Tooltip>

                  {/* ACTIVE/INACTIVE toggle button */}
                  <Tooltip title={c?.isActive ? "Deactivate" : "Activate"}>
                    <span>
                      <IconButton
                        size="small"
                        disabled={loading}
                        onClick={() => askToggleActive(c)}
                        sx={{
                          bgcolor: c?.isActive ? "rgba(46,125,50,0.10)" : "rgba(0,0,0,0.06)",
                          border: c?.isActive
                            ? "1px solid rgba(46,125,50,0.22)"
                            : "1px solid rgba(0,0,0,0.12)",
                          "&:hover": {
                            bgcolor: c?.isActive ? "rgba(46,125,50,0.16)" : "rgba(0,0,0,0.10)",
                          },
                        }}
                      >
                        {c?.isActive ? (
                          <PowerSettingsNewIcon fontSize="small" sx={{ color: "#2e7d32" }} />
                        ) : (
                          <PowerOffIcon fontSize="small" sx={{ color: "rgba(0,0,0,0.55)" }} />
                        )}
                      </IconButton>
                    </span>
                  </Tooltip>

                  <Tooltip title="Delete">
                    <span>
                      <IconButton
                        size="small"
                        disabled={loading || deleting}
                        onClick={() => askDelete(c)}
                        sx={{
                          bgcolor: "rgba(211,47,47,0.10)",
                          border: "1px solid rgba(211,47,47,0.22)",
                          "&:hover": { bgcolor: "rgba(211,47,47,0.16)" },
                        }}
                      >
                        <DeleteIcon fontSize="small" sx={{ color: "#d32f2f" }} />
                      </IconButton>
                    </span>
                  </Tooltip>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Box>
      ) : (
        /* TABLE */
        <TableContainer component={Paper} sx={{ borderRadius: 3, overflow: "hidden" }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 800 }}>Name</TableCell>
                <TableCell sx={{ fontWeight: 800 }}>Business</TableCell>
                <TableCell sx={{ fontWeight: 800 }}>Template / Flow</TableCell>
                <TableCell sx={{ fontWeight: 800 }}>Active</TableCell>
                <TableCell sx={{ fontWeight: 800 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 800 }}>Counts</TableCell>
                <TableCell sx={{ fontWeight: 800 }}>Scheduled</TableCell>
                <TableCell sx={{ fontWeight: 800 }}>Created</TableCell>
                <TableCell sx={{ fontWeight: 800 }} align="right">Actions</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {(loading ? Array.from({ length: 10 }) : rows).map((c, idx) => (
                <TableRow key={c?.id || idx} hover>
                  <TableCell sx={{ fontWeight: 700 }}>
                    {loading ? <Skeleton width={180} /> : c?.name || "—"}
                  </TableCell>

                  <TableCell>
                    {loading ? <Skeleton width={140} /> : c?.business?.name || "—"}
                  </TableCell>

                  <TableCell>
                    {loading ? <Skeleton width={140} /> : c?.type === "FLOW" ? c?.flow?.name || "Flow" : c?.template?.name || "—"}
                  </TableCell>

                  <TableCell>
                    {loading ? (
                      <Skeleton width={90} height={26} />
                    ) : (
                      <Chip
                        size="small"
                        label={c?.isActive ? "ACTIVE" : "INACTIVE"}
                        sx={{ borderRadius: 999, fontWeight: 900, ...activeChipSx(Boolean(c?.isActive)) }}
                      />
                    )}
                  </TableCell>

                  <TableCell>
                    {loading ? (
                      <Skeleton width={90} height={26} />
                    ) : (
                      <Chip
                        size="small"
                        label={c?.status || "DRAFT"}
                        sx={{ borderRadius: 999, fontWeight: 800, ...statusChipSx(c?.status) }}
                      />
                    )}
                  </TableCell>

                  <TableCell><CountsInline c={c} loading={loading} /></TableCell>

                  <TableCell>{loading ? <Skeleton width={180} /> : fmtDate(c?.scheduledAt)}</TableCell>
                  <TableCell>{loading ? <Skeleton width={180} /> : fmtDate(c?.createdAt)}</TableCell>

                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      <Tooltip title="View">
                        <span>
                          <IconButton size="small" disabled={loading} onClick={() => openViewModal(c)}>
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>

                      <Tooltip title="Open Builder (Flow Configure)">
                        <span>
                          <IconButton
                            size="small"
                            disabled={loading || !c?.flowId}
                            onClick={() => openCampaignBuilder(c)}
                            sx={{ bgcolor: "rgba(2, 136, 209, 0.10)", border: "1px solid rgba(2, 136, 209, 0.22)" }}
                          >
                            <BuildIcon fontSize="small" sx={{ color: "#0288d1" }} />
                          </IconButton>
                        </span>
                      </Tooltip>

                      <Tooltip title="Schedule Campaign">
                        <span>
                          <IconButton
                            size="small"
                            disabled={loading}
                            onClick={() => openSchedule(c)}
                            sx={{ bgcolor: "rgba(251, 140, 0, 0.10)", border: "1px solid rgba(251, 140, 0, 0.22)" }}
                          >
                            <ScheduleIcon fontSize="small" sx={{ color: "#fb8c00" }} />
                          </IconButton>
                        </span>
                      </Tooltip>

                      <Tooltip title="Run Now">
                        <span>
                          <IconButton
                            size="small"
                            disabled={loading || runningId === c?.id || !c?.isActive}
                            onClick={() => runNow(c)}
                            sx={{ bgcolor: "rgba(32, 193, 142, 0.10)", border: "1px solid rgba(32, 193, 142, 0.22)" }}
                          >
                            <PlayArrowIcon fontSize="small" sx={{ color: "#18a97c" }} />
                          </IconButton>
                        </span>
                      </Tooltip>

                      {/* ACTIVE/INACTIVE toggle button */}
                      <Tooltip title={c?.isActive ? "Deactivate" : "Activate"}>
                        <span>
                          <IconButton
                            size="small"
                            disabled={loading}
                            onClick={() => askToggleActive(c)}
                            sx={{ bgcolor: "rgba(0,0,0,0.06)", border: "1px solid rgba(0,0,0,0.12)" }}
                          >
                            {c?.isActive ? <PauseCircleOutlineIcon fontSize="small" /> : <PlayCircleOutlineIcon fontSize="small" />}
                          </IconButton>
                        </span>
                      </Tooltip>

                      <Tooltip title="Delete">
                        <span>
                          <IconButton
                            size="small"
                            disabled={loading || deleting}
                            onClick={() => askDelete(c)}
                            sx={{ bgcolor: "rgba(211,47,47,0.10)", border: "1px solid rgba(211,47,47,0.22)" }}
                          >
                            <DeleteIcon fontSize="small" sx={{ color: "#d32f2f" }} />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Pagination */}
      <Stack direction="row" justifyContent="center" sx={{ mt: 3 }}>
        <Pagination count={totalPages} page={page} onChange={(_, p) => setPage(p)} shape="rounded" color="primary" />
      </Stack>

      {/* Create Modal */}
      <WhatsAppCampaignModal open={open} onClose={handleClose} />

      {/* ---------------- Schedule Modal: Audience + Date/Time ---------------- */}
      <Dialog open={openCfg} onClose={() => !savingCfg && setOpenCfg(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontWeight: 900 }}>Schedule Campaign</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Campaign Name"
              value={cfgName}
              onChange={(e) => setCfgName(e.target.value)}
              fullWidth
            />

            {/* ✅ pehle audience chunein */}
            <AudiencePicker resetKey={audKey} onChange={setAud} />

            <Divider />

            <Typography sx={{ fontWeight: 800, fontSize: 14 }}>Send at</Typography>
            <ScheduleDateTimeField
              value={cfgScheduledAt}
              onChange={(v) => {
                setCfgScheduledAt(v);
                setCfgScheduleError("");
              }}
              min={cfgBounds.min}
              error={cfgScheduleError}
            />

            <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
              Business: <b>{cfgRow?.business?.name || "-"}</b> •{" "}
              {cfgRow?.type === "FLOW" ? (
                <>Flow: <b>{cfgRow?.flow?.name || "-"}</b></>
              ) : (
                <>Template: <b>{cfgRow?.template?.name || "-"}</b></>
              )}
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button disabled={savingCfg} onClick={() => setOpenCfg(false)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button
            variant="contained"
            onClick={scheduleCampaign}
            disabled={savingCfg || aud.busy}
            sx={{ textTransform: "none", fontWeight: 800, bgcolor: "#20c18e", "&:hover": { bgcolor: "#18a97c" } }}
          >
            {savingCfg ? "Saving..." : "Schedule"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ---------------- Run Now Modal: Audience ---------------- */}
      <Dialog open={openRun} onClose={() => !runningId && setOpenRun(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontWeight: 900 }}>Run Campaign</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Typography sx={{ fontSize: 13, color: "text.secondary", mb: 2 }}>
            <b>{runRow?.name}</b> ko kin logon ko bhejna hai, wo chunein.
          </Typography>

          <AudiencePicker resetKey={audKey} onChange={setAud} />

          {runError && (
            <Typography sx={{ mt: 1.5, fontSize: 13, color: "#d32f2f", fontWeight: 600 }}>
              {runError}
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button disabled={!!runningId} onClick={() => setOpenRun(false)} sx={{ textTransform: "none" }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={confirmRun}
            disabled={!!runningId || aud.busy}
            sx={{ textTransform: "none", fontWeight: 800, bgcolor: "#20c18e", "&:hover": { bgcolor: "#18a97c" } }}
          >
            {runningId ? "Sending..." : `Send to ${aud.recipients} contacts`}
          </Button>
        </DialogActions>
      </Dialog>

      {/* View */}
      <ViewCampaignDialog open={openView} onClose={() => setOpenView(false)} loading={viewLoading} data={viewData} />

      {/* Delete Confirm */}
      <Dialog open={openDel} onClose={() => (!deleting ? setOpenDel(false) : null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 900 }}>Delete Campaign</DialogTitle>
        <DialogContent sx={{ pt: 1.5 }}>
          <Typography sx={{ fontWeight: 700 }}>
            Are you sure you want to delete{" "}
            <span style={{ color: "#d32f2f" }}>{delRow?.name || "this campaign"}</span>?
          </Typography>
          <Divider sx={{ my: 1.5 }} />
          <Typography sx={{ fontSize: 12, color: "text.secondary" }}>This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button disabled={deleting} onClick={() => setOpenDel(false)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button
            variant="contained"
            disabled={deleting}
            onClick={confirmDelete}
            sx={{ textTransform: "none", fontWeight: 900, bgcolor: "#d32f2f", "&:hover": { bgcolor: "#b71c1c" } }}
          >
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Activate/Deactivate Confirm */}
      <Dialog open={openToggle} onClose={() => (!toggling ? setOpenToggle(false) : null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 900 }}>
          {toggleRow?.isActive ? "Deactivate Campaign" : "Activate Campaign"}
        </DialogTitle>
        <DialogContent sx={{ pt: 1.5 }}>
          <Typography sx={{ fontWeight: 700 }}>
            {toggleRow?.isActive
              ? `Do you want to deactivate "${toggleRow?.name || "this campaign"}"?`
              : `Do you want to activate "${toggleRow?.name || "this campaign"}"?`}
          </Typography>
          <Divider sx={{ my: 1.5 }} />
          <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
            {toggleRow?.isActive
              ? "Deactivated campaign will not be allowed to run."
              : "Activated campaign will be allowed to run."}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button disabled={toggling} onClick={() => setOpenToggle(false)} sx={{ textTransform: "none" }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={toggling}
            onClick={confirmToggleActive}
            sx={{
              textTransform: "none",
              fontWeight: 900,
              bgcolor: toggleRow?.isActive ? "#d32f2f" : "#20c18e",
              "&:hover": { bgcolor: toggleRow?.isActive ? "#b71c1c" : "#18a97c" },
            }}
          >
            {toggling ? "Updating..." : toggleRow?.isActive ? "Deactivate" : "Activate"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function toDatetimeLocal(iso) {
  try {
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return "";
  }
}


// =====================================================================
// AudiencePicker: Schedule / Run Now dialog ke andar audience chunne ka form
//   onChange({ recipients, contactIds, sendToAll, label, error, busy })
// =====================================================================
const BRAND = "#20c18e";
const BRAND_DARK = "#18a97c";

const OPTIONS = [
  { key: "all", title: "All Contacts", icon: PeopleAltRoundedIcon, color: BRAND, bg: "#e3f8f0" },
  { key: "tags", title: "By Tags", icon: SellOutlinedIcon, color: "#2563EB", bg: "#e5eeff", sub: "VIP, Regular, New" },
  { key: "select", title: "Select Contacts", icon: PersonRoundedIcon, color: "#2563EB", bg: "#e5eeff", sub: "Choose manually" },
  { key: "csv", title: "Import CSV", icon: CloudUploadOutlinedIcon, color: "#2563EB", bg: "#e5eeff", sub: "Upload your list" },
  { key: "recent", title: "Recent Customers", icon: AccessTimeRoundedIcon, color: "#2563EB", bg: "#e5eeff", sub: "Last 30 days" },
  { key: "optin", title: "Marketing Opt-in", icon: StarRoundedIcon, color: "#F59E0B", bg: "#fff3dc", sub: "Only opted-in" },
];

const SAMPLE_CSV = "phone,name,tags\n9876543210,Rohit,VIP\n9123456780,Sneha,New|Regular\n";

function parseCsv(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length && /phone/i.test(lines[0])) lines.shift();
  return lines
    .map((line) => {
      const [phone = "", name = "", tagsRaw = ""] = line.split(",").map((c) => c.trim());
      return { phone, name, tags: tagsRaw ? tagsRaw.split(/[|;]/).map((t) => t.trim()).filter(Boolean) : [] };
    })
    .filter((r) => digitsOf(r.phone).length >= 8);
}

