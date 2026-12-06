// src/components/pages/Contacts/ContactsPage.jsx
//
// Backend se juda hua (contactsApi.js). Route:
//   <Route path="/contacts/*" element={<ContactsPage />} />
//
//   /contacts          -> All Contacts
//   /contacts/add      -> Add Contact dialog
//   /contacts/import   -> Import CSV dialog
//   /contacts/tags     -> Manage Tags dialog
//   /contacts/consent  -> Marketing Consent (opted-out contacts filter)

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Alert,
  Autocomplete,
  Avatar,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  FormControlLabel,
  IconButton,
  InputAdornment,
  LinearProgress,
  Menu,
  MenuItem,
  Pagination,
  Paper,
  Select,
  Skeleton,
  Snackbar,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import VerifiedUserRoundedIcon from "@mui/icons-material/VerifiedUserRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import FilterAltOutlinedIcon from "@mui/icons-material/FilterAltOutlined";
import PersonAddAltRoundedIcon from "@mui/icons-material/PersonAddAltRounded";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import FileUploadOutlinedIcon from "@mui/icons-material/FileUploadOutlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import TrackChangesRoundedIcon from "@mui/icons-material/TrackChangesRounded";
import SellOutlinedIcon from "@mui/icons-material/SellOutlined";
import EventRoundedIcon from "@mui/icons-material/EventRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import CampaignRoundedIcon from "@mui/icons-material/CampaignRounded";
import LocalOfferRoundedIcon from "@mui/icons-material/LocalOfferRounded";

import {
  createContact,
  deleteContact as deleteContactApi,
  deleteTag as deleteTagApi,
  digitsOf,
  fetchAudience,
  fetchContacts,
  fetchStats,
  fetchTags,
  importContacts as importContactsApi,
  mapContact,
  setOptIn,
  splitPhone,
  updateContact as updateContactApi,
} from "../../api/contactsApi";
// ⚠️ apne project mein WhatsAppCampaignModal.jsx jahan rakhi hai wahi path likhein
import WhatsAppCampaignModal from "../Campaigns/WhatsAppCampaignForm";

const BRAND = "#1DAA61";
const BRAND_DARK = "#168a4e";

const DEFAULT_TAGS = ["VIP", "Regular", "New", "Customer"]; // sirf suggestions ke liye
const SOURCE_FILTERS = [
  // { label: "WhatsApp", key: "whatsapp" },
  { label: "Import CSV", key: "csv" },
  { label: "Order", key: "order" },
  { label: "Manual Add", key: "manual" },
];
const COUNTRY_CODES = ["+91", "+1", "+44", "+971", "+61"];
const PAGE_SIZE = 10;

const TAG_STYLES = {
  VIP: { bg: "#FEF3C7", color: "#B45309" },
  Regular: { bg: "#DBEAFE", color: "#1D4ED8" },
  New: { bg: "#DCFCE7", color: "#15803D" },
  Customer: { bg: "#EDE9FE", color: "#6D28D9" },
};
const DEFAULT_TAG_STYLE = { bg: "#F1F5F9", color: "#475569" };

const AVATAR_COLORS = [
  { bg: "#DBEAFE", color: "#1D4ED8" },
  { bg: "#DCFCE7", color: "#15803D" },
  { bg: "#EDE9FE", color: "#6D28D9" },
  { bg: "#FEF3C7", color: "#B45309" },
  { bg: "#CFFAFE", color: "#0E7490" },
];

const SOURCE_ICONS = {
  WhatsApp: <WhatsAppIcon sx={{ fontSize: 20, color: "#25D366" }} />,
  "Import CSV": <FileUploadOutlinedIcon sx={{ fontSize: 20, color: "#64748b" }} />,
  Order: <ShoppingCartOutlinedIcon sx={{ fontSize: 20, color: "#64748b" }} />,
  "Manual Add": <PersonAddAltRoundedIcon sx={{ fontSize: 20, color: "#64748b" }} />,
};

// ----------------------------- helpers -------------------------------------
const initialsOf = (name, phone) => {
  const n = (name || "").trim();
  if (!n) return digitsOf(phone).slice(-2) || "?";
  const parts = n.split(/\s+/);
  return (parts[0][0] + (parts[1]?.[0] || "")).toUpperCase();
};

const formatDate = (iso) => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  const date = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const time = d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  return `${date}, ${time}`;
};

const tagStyle = (tag) => TAG_STYLES[tag] || DEFAULT_TAG_STYLE;

function TagChip({ tag, onDelete, ...rest }) {
  const s = tagStyle(tag);
  return (
    <Chip
      size="small"
      label={tag}
      onDelete={onDelete}
      {...rest}
      sx={{ bgcolor: s.bg, color: s.color, fontWeight: 700, borderRadius: "8px", height: 24 }}
    />
  );
}

const SAMPLE_CSV = "phone,name,tags\n9876543210,Rohit,VIP\n9123456780,Sneha,New|Regular\n";

// CSV: phone,name(optional),tags(optional)  -> [{ phone, name, tags }]
function parseCsv(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length && /phone/i.test(lines[0])) lines.shift();
  return lines
    .map((line) => {
      const [phone = "", name = "", tagsRaw = ""] = line.split(",").map((c) => c.trim());
      return {
        phone,
        name,
        tags: tagsRaw ? tagsRaw.split(/[|;]/).map((t) => t.trim()).filter(Boolean) : [],
      };
    })
    .filter((r) => digitsOf(r.phone).length >= 8);
}

// Dialog ka common header (icon + title + subtitle + close)
function DialogShell({ open, onClose, icon, title, subtitle, children, maxWidth = "sm" }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth={maxWidth}
      PaperProps={{ sx: { borderRadius: "18px" } }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 3, pt: 2.5, pb: 1 }}>
        <Box
          sx={{
            width: 44, height: 44, borderRadius: "14px", bgcolor: "#E8F7EE", color: BRAND,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          {icon}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography fontWeight={800} fontSize={18}>{title}</Typography>
          <Typography variant="body2" color="text.secondary">{subtitle}</Typography>
        </Box>
        <IconButton onClick={onClose} size="small"><CloseRoundedIcon /></IconButton>
      </Box>
      <DialogContent sx={{ px: 3, pb: 3 }}>{children}</DialogContent>
    </Dialog>
  );
}

const primaryBtnSx = {
  bgcolor: BRAND, color: "#fff", fontWeight: 700, textTransform: "none", borderRadius: "10px",
  boxShadow: "none", "&:hover": { bgcolor: BRAND_DARK, boxShadow: "none" },
};

// ----------------------------- stat card -----------------------------------
function StatCard({ icon, value, label, bg, iconBg, iconColor, loading }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2, borderRadius: "16px", bgcolor: bg, display: "flex", alignItems: "center", gap: 1.8,
        border: "1px solid rgba(15,23,42,0.04)",
      }}
    >
      <Box
        sx={{
          width: 54, height: 54, borderRadius: "16px", bgcolor: iconBg, color: iconColor,
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}
      >
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        {loading ? (
          <Skeleton variant="text" width={70} height={38} />
        ) : (
          <Typography fontWeight={800} fontSize={26} lineHeight={1.1}>{Number(value).toLocaleString()}</Typography>
        )}
        <Typography variant="body2" color="text.secondary">{label}</Typography>
      </Box>
    </Paper>
  );
}

// ============================== PAGE =======================================
export default function ContactsPage() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const mode = pathname.replace(/\/+$/, "").split("/")[2] || "list"; // list | add | import | tags | consent

  // server data
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [stats, setStats] = useState({ total: 0, whatsapp: 0, optedIn: 0, newThisMonth: 0 });
  const [tagList, setTagList] = useState([]); // [{ name, count }]
  const [loading, setLoading] = useState(true);
  const [firstLoad, setFirstLoad] = useState(true); // pehli baar data aane tak skeleton
  const [statsLoaded, setStatsLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [extraTags, setExtraTags] = useState([]); // abhi tak kisi contact ko assign nahi (sirf suggestion)
  const [selectedIds, setSelectedIds] = useState(new Set());

  // filters
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [tagFilter, setTagFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [filterAnchor, setFilterAnchor] = useState(null);

  // dialogs (URL se ya button se)
  const [localAdd, setLocalAdd] = useState(false);
  const [localImport, setLocalImport] = useState(false);
  const [audienceOpen, setAudienceOpen] = useState(false);
  const [campaignModal, setCampaignModal] = useState({ open: false, audience: null });
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState(null);

  const addOpen = mode === "add" || localAdd || !!editing;
  const importOpen = mode === "import" || localImport;
  const tagsOpen = mode === "tags";

  const showToast = (message, severity = "success") => setToast({ message, severity });
  const refresh = () => setRefreshKey((k) => k + 1);

  // search debounce
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  // Marketing Consent page: opted-out contacts dikhao
  useEffect(() => {
    if (mode === "consent") { setStatusFilter("optout"); setPage(1); }
  }, [mode]);

  // ---------------- API: list ----------------
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError("");

    fetchContacts({
      page,
      limit: PAGE_SIZE,
      search: debouncedSearch,
      tag: tagFilter === "all" ? "" : tagFilter,
      status: statusFilter === "all" ? "" : statusFilter,
      source: sourceFilter === "all" ? "" : sourceFilter,
    })
      .then((res) => {
        if (cancelled) return;
        setRows((res.data || []).map(mapContact));
        setTotal(res.meta?.total ?? 0);
        setTotalPages(Math.max(res.meta?.totalPages ?? 1, 1));
      })
      .catch((e) => !cancelled && setLoadError(e.message))
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
        setFirstLoad(false);
      });

    return () => { cancelled = true; };
  }, [page, debouncedSearch, tagFilter, statusFilter, sourceFilter, refreshKey]);

  // delete ke baad page khaali ho jaye to pichhle page par jao
  useEffect(() => {
    if (!loading && !rows.length && page > 1) setPage((p) => p - 1);
  }, [loading, rows.length, page]);

  // ---------------- API: stats + tags ----------------
  const loadStats = () =>
    fetchStats()
      .then((r) => setStats(r.data))
      .catch(() => { })
      .finally(() => setStatsLoaded(true));
  const loadTags = () => fetchTags().then((r) => setTagList(r.data || [])).catch(() => { });

  useEffect(() => {
    loadStats();
    loadTags();
  }, [refreshKey]);

  const allTags = useMemo(() => {
    const set = new Set([...DEFAULT_TAGS, ...extraTags, ...tagList.map((t) => t.name)]);
    return [...set];
  }, [tagList, extraTags]);

  const from = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(page * PAGE_SIZE, total);

  // table mein checkbox se chune hue (is page ke) contacts: Audience > Select Contacts mein pehle se bhar jate hain
  const tableSelected = rows.filter((r) => selectedIds.has(r.id));

  const allRowsSelected = rows.length > 0 && rows.every((r) => selectedIds.has(r.id));
  const someRowsSelected = rows.some((r) => selectedIds.has(r.id));

  // ---------------- handlers ----------------
  const closeRouteDialogs = () => {
    setLocalAdd(false);
    setLocalImport(false);
    setEditing(null);
    if (mode !== "list") navigate("/contacts");
  };

  const toggleRow = (id) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const toggleAllRows = () =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allRowsSelected) rows.forEach((r) => next.delete(r.id));
      else rows.forEach((r) => next.add(r.id));
      return next;
    });

  const toggleOptIn = async (c) => {
    const next = !c.optIn;
    setRows((prev) => prev.map((x) => (x.id === c.id ? { ...x, optIn: next } : x))); // optimistic
    try {
      await setOptIn(c.id, next);
      loadStats();
    } catch (e) {
      setRows((prev) => prev.map((x) => (x.id === c.id ? { ...x, optIn: c.optIn } : x)));
      showToast(e.message, "error");
    }
  };

  const deleteContact = async (c) => {
    if (!window.confirm(`Delete ${c.name || c.phone}?`)) return;
    try {
      await deleteContactApi(c.id);
      setSelectedIds((prev) => { const n = new Set(prev); n.delete(c.id); return n; });
      showToast("Contact deleted");
      refresh();
    } catch (e) {
      showToast(e.message, "error");
    }
  };

  // error string return karta hai (dialog mein dikhane ke liye) ya null
  const saveContact = async (data) => {
    const payload = {
      name: data.name,
      phone: data.phone,
      countryCode: data.countryCode,
      tags: data.tags,
      optedIn: data.optedIn,
    };
    try {
      if (data.id) {
        await updateContactApi(data.id, payload);
        showToast("Contact updated");
      } else {
        await createContact({ ...payload, source: "manual" });
        showToast("Contact added");
      }
      closeRouteDialogs();
      refresh();
      return null;
    } catch (e) {
      return e.message;
    }
  };

  const onImported = ({ imported, skipped, invalid }) => {
    const extra = [skipped && `${skipped} duplicate`, invalid && `${invalid} invalid`].filter(Boolean).join(", ");
    showToast(`${imported} contacts import hue${extra ? ` (${extra} skip)` : ""}`);
    closeRouteDialogs();
    refresh();
  };

  const deleteTag = async (name) => {
    try {
      await deleteTagApi(name);
      setExtraTags((prev) => prev.filter((t) => t !== name));
      if (tagFilter === name) setTagFilter("all");
      showToast(`Tag "${name}" hata diya`);
      refresh();
    } catch (e) {
      showToast(e.message, "error");
    }
  };

  const resetFilters = () => {
    setSearch(""); setDebouncedSearch(""); setTagFilter("all"); setStatusFilter("all"); setSourceFilter("all"); setPage(1);
  };

  const activeSourceLabel = SOURCE_FILTERS.find((s) => s.key === sourceFilter)?.label;

  // ============================== UI =======================================
  return (
    <Box
      sx={{
        p: { xs: 2, md: 3 },
        pb: { xs: 10, md: 3 }, // mobile par niche extra jagah taaki pagination cut na ho
        bgcolor: "#F6F8FB",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        height: { xs: "auto", md: "100%" }, // mobile: natural height, layout ka scroll use hoga
        minHeight: { xs: "100%", md: 0 },
        overflow: { xs: "visible", md: "hidden" }, // desktop par page scroll nahi
      }}
    >
      {/* PAGE HEADER */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2.5, flexWrap: "wrap", flexShrink: 0 }}>
        <Box
          sx={{
            width: 52, height: 52, borderRadius: "16px", bgcolor: "#DDF3E7", color: BRAND,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          <PersonAddAltRoundedIcon />
        </Box>
        <Box sx={{ flex: 1, minWidth: 200 }}>
          <Typography fontWeight={800} fontSize={22}>Contacts</Typography>
          <Typography variant="body2" color="text.secondary">
            Manage your customer list and send campaigns
          </Typography>
        </Box>
        {/* <Button
          variant="contained"
          startIcon={<AddRoundedIcon />}
          onClick={() => setAudienceOpen(true)}
          sx={{ ...primaryBtnSx, borderRadius: "999px", px: 2.5, py: 1 }}
        >
          Create Campaign
        </Button> */}
      </Box>

      {/* STATS */}
      <Box
        sx={{
          display: "grid", gap: 2, mb: 2.5, flexShrink: 0,
          gridTemplateColumns: { xs: "1fr 1fr", lg: "repeat(4, 1fr)" },
        }}
      >
        <StatCard loading={!statsLoaded} icon={<PeopleAltRoundedIcon fontSize="large" />} value={stats.total} label="Total Contacts" bg="#E8F7EE" iconBg="#CBEED9" iconColor={BRAND} />
        <StatCard loading={!statsLoaded} icon={<WhatsAppIcon fontSize="large" />} value={stats.whatsapp} label="WhatsApp Users" bg="#E6F0FF" iconBg="#CFE0FF" iconColor="#2563EB" />
        <StatCard loading={!statsLoaded} icon={<VerifiedUserRoundedIcon fontSize="large" />} value={stats.optedIn} label="Marketing Opt-in" bg="#F1EAFE" iconBg="#E1D4FB" iconColor="#7C3AED" />
        <StatCard loading={!statsLoaded} icon={<StarRoundedIcon fontSize="large" />} value={stats.newThisMonth} label="New This Month" bg="#FFF4DB" iconBg="#FFE7A8" iconColor="#F59E0B" />
      </Box>

      {mode === "consent" && (
        <Alert
          severity="info"
          sx={{ mb: 2, borderRadius: "12px", flexShrink: 0 }}
          action={<Button color="inherit" size="small" onClick={() => { resetFilters(); navigate("/contacts"); }}>Show all</Button>}
        >
          Marketing Consent: abhi wo contacts dikh rahe hain jinhone marketing opt-in nahi kiya.
        </Alert>
      )}

      {loadError && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: "12px", flexShrink: 0 }} action={<Button color="inherit" size="small" onClick={refresh}>Retry</Button>}>
          {loadError}
        </Alert>
      )}

      {/* TABLE CARD */}
      <Paper
        elevation={0}
        sx={{
          borderRadius: "18px", border: "1px solid #E8ECF2", overflow: "hidden",
          display: "flex", flexDirection: "column",
          flex: { xs: "none", md: 1 }, // desktop: bachi hui height le lo
          minHeight: 0,
        }}
      >
        {/* toolbar */}
        <Box sx={{ p: 2, display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "center", flexShrink: 0 }}>
          <TextField
            size="small"
            placeholder="Search by name or phone..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            sx={{ flex: "1 1 260px", "& .MuiOutlinedInput-root": { borderRadius: "12px" } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment>
              ),
            }}
          />

          <Select
            size="small" value={tagFilter}
            onChange={(e) => { setTagFilter(e.target.value); setPage(1); }}
            sx={{ minWidth: 120, borderRadius: "12px" }}
          >
            <MenuItem value="all">All Tags</MenuItem>
            {tagList.map((t) => <MenuItem key={t.name} value={t.name}>{t.name} ({t.count})</MenuItem>)}
          </Select>

          <Select
            size="small" value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            sx={{ minWidth: 120, borderRadius: "12px" }}
          >
            <MenuItem value="all">All Status</MenuItem>
            <MenuItem value="optin">Opted-in</MenuItem>
            <MenuItem value="optout">Opted-out</MenuItem>
          </Select>

          <Button
            variant="outlined"
            startIcon={<FilterAltOutlinedIcon />}
            onClick={(e) => setFilterAnchor(e.currentTarget)}
            sx={{ textTransform: "none", fontWeight: 700, borderRadius: "12px", color: "#334155", borderColor: "#D5DBE5" }}
          >
            Filter{activeSourceLabel ? ` (${activeSourceLabel})` : ""}
          </Button>
          <Menu anchorEl={filterAnchor} open={!!filterAnchor} onClose={() => setFilterAnchor(null)}>
            <MenuItem disabled sx={{ opacity: "1 !important", fontWeight: 700, fontSize: 13 }}>Source</MenuItem>
            <MenuItem selected={sourceFilter === "all"} onClick={() => { setSourceFilter("all"); setPage(1); setFilterAnchor(null); }}>
              All sources
            </MenuItem>
            {SOURCE_FILTERS.map((s) => (
              <MenuItem
                key={s.key} selected={sourceFilter === s.key}
                onClick={() => { setSourceFilter(s.key); setPage(1); setFilterAnchor(null); }}
              >
                {s.label}
              </MenuItem>
            ))}
            <MenuItem onClick={() => { resetFilters(); setFilterAnchor(null); }} sx={{ color: "#ef4444" }}>
              Clear all filters
            </MenuItem>
          </Menu>

          <Button
            variant="contained" startIcon={<PersonAddAltRoundedIcon />}
            onClick={() => setLocalAdd(true)} sx={primaryBtnSx}
          >
            Add Contact
          </Button>
          <Button
            variant="outlined" startIcon={<CloudUploadOutlinedIcon />}
            onClick={() => setLocalImport(true)}
            sx={{ textTransform: "none", fontWeight: 700, borderRadius: "10px", color: BRAND, borderColor: BRAND }}
          >
            Import CSV
          </Button>
        </Box>

        {loading
          ? <LinearProgress sx={{ flexShrink: 0, "& .MuiLinearProgress-bar": { bgcolor: BRAND }, bgcolor: "#DDF3E7" }} />
          : <Box sx={{ height: 4, flexShrink: 0 }} />}

        {/* table: sirf yahi scroll hoga (desktop), header sticky */}
        <TableContainer sx={{ flex: { xs: "none", md: 1 }, minHeight: 0, overflow: "auto" }}>
          <Table stickyHeader size="medium" sx={{ minWidth: 860 }}>
            <TableHead>
              <TableRow sx={{ "& th": { fontWeight: 700, color: "#334155", bgcolor: "#fff", borderBottom: "1px solid #EEF1F6" } }}>
                <TableCell padding="checkbox">
                  <Checkbox checked={allRowsSelected} indeterminate={!allRowsSelected && someRowsSelected} onChange={toggleAllRows} />
                </TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Phone Number</TableCell>
                <TableCell>Tags</TableCell>
                <TableCell>Opt-in Status</TableCell>
                <TableCell>Source</TableCell>
                <TableCell>Added On</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {/* pehli load: skeleton rows */}
              {firstLoad &&
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={`sk-${i}`}>
                    <TableCell padding="checkbox"><Skeleton variant="rounded" width={18} height={18} sx={{ m: 1.5 }} /></TableCell>
                    <TableCell>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                        <Skeleton variant="circular" width={36} height={36} />
                        <Skeleton variant="text" width={110} />
                      </Box>
                    </TableCell>
                    <TableCell><Skeleton variant="text" width={120} /></TableCell>
                    <TableCell><Skeleton variant="rounded" width={70} height={24} /></TableCell>
                    <TableCell><Skeleton variant="rounded" width={40} height={22} /></TableCell>
                    <TableCell><Skeleton variant="text" width={90} /></TableCell>
                    <TableCell><Skeleton variant="text" width={140} /></TableCell>
                    <TableCell align="right"><Skeleton variant="rounded" width={72} height={30} sx={{ ml: "auto" }} /></TableCell>
                  </TableRow>
                ))}
              {!firstLoad && rows.map((c, i) => {
                const av = AVATAR_COLORS[(i + (page - 1) * PAGE_SIZE) % AVATAR_COLORS.length];
                return (
                  <TableRow key={c.id} hover selected={selectedIds.has(c.id)} sx={{ "& td": { borderBottom: "1px solid #F1F4F9" } }}>
                    <TableCell padding="checkbox">
                      <Checkbox checked={selectedIds.has(c.id)} onChange={() => toggleRow(c.id)} />
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                        <Avatar sx={{ width: 36, height: 36, fontSize: 13, fontWeight: 800, bgcolor: av.bg, color: av.color }}>
                          {initialsOf(c.name, c.phone)}
                        </Avatar>
                        <Typography fontWeight={600} fontSize={14}>{c.name || "—"}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>{c.phone}</TableCell>
                    <TableCell>
                      <Box sx={{ display: "flex", gap: 0.7, flexWrap: "wrap" }}>
                        {c.tags.length ? c.tags.map((t) => <TagChip key={t} tag={t} />) : "—"}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={c.optIn} onChange={() => toggleOptIn(c)}
                        sx={{
                          "& .Mui-checked": { color: BRAND },
                          "& .Mui-checked + .MuiSwitch-track": { bgcolor: BRAND, opacity: 1 },
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      {(() => {
                        const src = c.source && c.source !== "—" ? c.source : "WhatsApp"; // empty/null => WhatsApp
                        return (
                          <Box sx={{ display: "flex", alignItems: "center", gap: 1, whiteSpace: "nowrap" }}>
                            {SOURCE_ICONS[src] || SOURCE_ICONS.WhatsApp} <span>{src}</span>
                          </Box>
                        );
                      })()}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap", color: "#475569" }}>{formatDate(c.addedAt)}</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                      <IconButton
                        size="small" onClick={() => setEditing(c)}
                        sx={{ border: "1px solid #D5DBE5", borderRadius: "10px", color: "#2563EB", mr: 1 }}
                      >
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small" onClick={() => deleteContact(c)}
                        sx={{ border: "1px solid #FBD0D0", borderRadius: "10px", color: "#ef4444", bgcolor: "#FFF5F5" }}
                      >
                        <DeleteOutlineRoundedIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })}
              {!rows.length && !loading && !firstLoad && (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6, color: "text.secondary" }}>
                    Koi contact nahi mila
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* footer: hamesha niche pinned */}
        <Box
          sx={{
            p: 2, display: "flex", justifyContent: "space-between", alignItems: "center",
            flexWrap: "wrap", gap: 1, flexShrink: 0, borderTop: "1px solid #EEF1F6", bgcolor: "#fff",
          }}
        >
          <Typography variant="body2" fontWeight={600}>
            {firstLoad ? "Loading contacts..." : `Showing ${from} to ${to} of ${total.toLocaleString()} contacts`}
          </Typography>
          <Pagination
            count={totalPages} page={page} onChange={(_, p) => setPage(p)} shape="rounded" size="small"
            sx={{ "& .Mui-selected": { bgcolor: `${BRAND} !important`, color: "#fff" } }}
          />
        </Box>
      </Paper>

      {/* DIALOGS */}
      <AddContactDialog
        key={editing ? `edit-${editing.id}` : "add"}
        open={addOpen}
        onClose={closeRouteDialogs}
        initial={editing}
        allTags={allTags}
        onSave={saveContact}
      />

      <ImportCsvDialog open={importOpen} onClose={closeRouteDialogs} onDone={onImported} />

      <AudienceDialog
        open={audienceOpen}
        onClose={() => setAudienceOpen(false)}
        optedInCount={stats.optedIn}
        allTags={allTags}
        tableSelected={tableSelected}
        onImportCsv={() => {
          setAudienceOpen(false);
          setCampaignModal({ open: false, audience: null });
          setLocalImport(true);
        }}
        onNext={(audience) => {
          // audience (contactIds / sendToAll) Campaign modal ko jata hai.
          // Modal pehle se khula ho (Change dabaya tha) to sirf audience badalta hai,
          // campaign ka naam / template waise hi rehte hain.
          setAudienceOpen(false);
          setCampaignModal({ open: true, audience });
        }}
      />

      <WhatsAppCampaignModal
        open={campaignModal.open}
        audience={campaignModal.audience}
        // "Change" -> audience selection modal ke upar khulta hai, modal band nahi hota
        onChangeAudience={() => setAudienceOpen(true)}
        onClose={() => setCampaignModal({ open: false, audience: null })}
      />

      <TagsDialog
        open={tagsOpen}
        onClose={closeRouteDialogs}
        tags={[
          ...tagList,
          ...extraTags.filter((t) => !tagList.some((x) => x.name === t)).map((name) => ({ name, count: 0 })),
        ]}
        onAdd={(t) => setExtraTags((prev) => (prev.includes(t) ? prev : [...prev, t]))}
        onDelete={deleteTag}
      />

      <Snackbar
        open={!!toast} autoHideDuration={3500} onClose={() => setToast(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        {toast ? <Alert severity={toast.severity} variant="filled" onClose={() => setToast(null)}>{toast.message}</Alert> : undefined}
      </Snackbar>
    </Box>
  );
}

// ========================== ADD / EDIT CONTACT =============================
function AddContactDialog({ open, onClose, initial, allTags, onSave }) {
  const isEdit = !!initial;
  const split = initial ? splitPhone({ phone: initial.rawPhone, countryCode: initial.countryCode }) : null;
  const ccOptions = split && !COUNTRY_CODES.includes(split.cc) ? [split.cc, ...COUNTRY_CODES] : COUNTRY_CODES;

  const [name, setName] = useState(initial?.name || "");
  const [cc, setCc] = useState(split?.cc || "+91");
  const [phone, setPhone] = useState(split?.national || "");
  const [tags, setTags] = useState(initial?.tags || []);
  const [optIn, setOptIn] = useState(initial ? initial.optIn : true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const d = digitsOf(phone);
    if (d.length < 7 || d.length > 15) { setError("Sahi mobile number daalein"); return; }
    setBusy(true);
    const err = await onSave({ id: initial?.id, name: name.trim(), phone: d, countryCode: cc, tags, optedIn: optIn });
    setBusy(false);
    if (err) setError(err);
  };

  return (
    <DialogShell
      open={open} onClose={onClose}
      icon={<PersonAddAltRoundedIcon />}
      title={isEdit ? "Edit Contact" : "Add Contact"}
      subtitle={isEdit ? "Update customer details" : "Manually add a new customer"}
    >
      <Typography fontWeight={700} fontSize={14} mb={0.5}>Name <span style={{ color: "#94a3b8", fontWeight: 400 }}>(Optional)</span></Typography>
      <TextField fullWidth size="small" placeholder="Enter customer name" value={name} onChange={(e) => setName(e.target.value)} sx={{ mb: 2 }} />

      <Typography fontWeight={700} fontSize={14} mb={0.5}>Phone Number <span style={{ color: "#ef4444" }}>*</span></Typography>
      <Box sx={{ display: "flex", gap: 1, mb: 2 }}>
        <Select size="small" value={cc} onChange={(e) => setCc(e.target.value)} sx={{ minWidth: 92 }}>
          {ccOptions.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
        </Select>
        <TextField
          fullWidth size="small" placeholder="Enter mobile number" value={phone}
          onChange={(e) => { setPhone(e.target.value); setError(""); }}
          error={!!error} helperText={error}
          inputProps={{ inputMode: "numeric" }}
        />
      </Box>

      <Typography fontWeight={700} fontSize={14} mb={0.5}>Tags <span style={{ color: "#94a3b8", fontWeight: 400 }}>(Optional)</span></Typography>
      <Autocomplete
        multiple freeSolo size="small" options={allTags} value={tags}
        onChange={(_, v) => setTags([...new Set(v.map((t) => String(t).trim()).filter(Boolean))])}
        renderTags={(value, getTagProps) =>
          value.map((t, i) => {
            const { key, ...tp } = getTagProps({ index: i });
            return <TagChip key={key} tag={t} {...tp} />;
          })
        }
        renderInput={(params) => <TextField {...params} placeholder={tags.length ? "" : "Type & press Enter"} />}
        sx={{ mb: 1.5 }}
      />

      <FormControlLabel
        control={<Checkbox checked={optIn} onChange={(e) => setOptIn(e.target.checked)} sx={{ "&.Mui-checked": { color: BRAND } }} />}
        label="Allow marketing messages"
        sx={{ mb: 2 }}
      />

      <Button
        fullWidth variant="contained" disabled={busy}
        startIcon={busy ? <CircularProgress size={16} color="inherit" /> : isEdit ? null : <AddRoundedIcon />}
        onClick={submit} sx={{ ...primaryBtnSx, py: 1.2 }}
      >
        {isEdit ? "Save Changes" : "Add Contact"}
      </Button>
    </DialogShell>
  );
}

// ============================== IMPORT CSV =================================
function ImportCsvDialog({ open, onClose, onDone }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(true);
  const [busy, setBusy] = useState(false);

  const reset = () => { setFile(null); setError(""); setDrag(false); setBusy(false); };
  const close = () => { reset(); onClose(); };

  const pickFile = (f) => {
    if (!f) return;
    if (!/\.csv$/i.test(f.name)) { setError("Sirf .csv file upload karein"); return; }
    setError("");
    setFile(f);
  };

  const upload = async () => {
    if (!file) { setError("Pehle CSV file choose karein"); return; }
    const parsed = parseCsv(await file.text());
    if (!parsed.length) { setError("Koi valid phone number nahi mila. CSV format check karein"); return; }
    if (parsed.length > 5000) { setError("Ek baar mein max 5000 contacts import ho sakte hain"); return; }

    setBusy(true);
    try {
      const res = await importContactsApi(parsed, consent);
      reset();
      onDone(res.data);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  const downloadSample = () => {
    const url = URL.createObjectURL(new Blob([SAMPLE_CSV], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = "contacts-sample.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DialogShell
      open={open} onClose={close}
      icon={<CloudUploadOutlinedIcon />}
      title="Import CSV Contacts" subtitle="Upload CSV file with phone numbers"
    >
      <Box
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pickFile(e.dataTransfer.files?.[0]); }}
        sx={{
          border: `2px dashed ${drag ? BRAND : "#C7D0DD"}`, bgcolor: drag ? "#F0FAF4" : "#FAFBFD",
          borderRadius: "14px", py: 4, px: 2, textAlign: "center", cursor: "pointer", mb: 2,
        }}
      >
        <CloudUploadOutlinedIcon sx={{ fontSize: 52, color: BRAND }} />
        <Typography fontWeight={700} mt={1}>
          {file ? file.name : "Drag & drop your CSV file here"}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {file ? `${(file.size / 1024).toFixed(1)} KB` : "or click to browse"}
        </Typography>
        <input ref={inputRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => pickFile(e.target.files?.[0])} />
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box sx={{ display: "flex", gap: 1.2, alignItems: "flex-start", p: 1.5, mb: 1, borderRadius: "12px", bgcolor: "#EAF8F0", border: "1px solid #CBEBD8" }}>
        <CheckCircleOutlineRoundedIcon sx={{ color: BRAND }} />
        <Box>
          <Typography variant="body2">CSV format: phone,name(optional),tags(optional)</Typography>
          <Typography variant="body2">Example: 9876543210,Rohit,VIP</Typography>
          <Typography variant="caption" color="text.secondary">Multiple tags: VIP|Regular. 10 digit number par +91 apne aap lagta hai.</Typography>
        </Box>
      </Box>

      <FormControlLabel
        control={<Checkbox checked={consent} onChange={(e) => setConsent(e.target.checked)} sx={{ "&.Mui-checked": { color: BRAND } }} />}
        label="In contacts ne marketing messages ke liye consent diya hai"
        sx={{ mb: 1 }}
      />

      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Button startIcon={<DownloadRoundedIcon />} onClick={downloadSample} sx={{ textTransform: "none", fontWeight: 700, color: BRAND }}>
          Download Sample
        </Button>
        <Button
          variant="contained" onClick={upload} disabled={busy}
          startIcon={busy ? <CircularProgress size={16} color="inherit" /> : null}
          sx={{ ...primaryBtnSx, px: 4, py: 1.1 }}
        >
          Upload File
        </Button>
      </Box>
    </DialogShell>
  );
}

// ======================== CAMPAIGN AUDIENCE SELECTION ======================
function AudienceDialog({ open, onClose, optedInCount, allTags, tableSelected = [], onImportCsv, onNext }) {
  const [type, setType] = useState("all");
  const [pickedTags, setPickedTags] = useState([]);
  const [auto, setAuto] = useState({ count: 0, contactIds: [], loading: false, error: "" });

  // "Select Contacts": yahin search karke chunein (modal band karne ki zaroorat nahi)
  const [picked, setPicked] = useState([]); // [{ id, name, phone, ... }]
  const [pickQuery, setPickQuery] = useState("");
  const [pickOptions, setPickOptions] = useState([]);
  const [pickLoading, setPickLoading] = useState(false);

  // dialog khulte hi table ke chune hue (opted-in) contacts pehle se bhar do
  useEffect(() => {
    if (!open || !tableSelected.length) return;
    setPicked((prev) => (prev.length ? prev : tableSelected.filter((c) => c.optIn)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // search (server side, sirf opted-in contacts)
  useEffect(() => {
    if (!open || type !== "select") return undefined;
    let cancelled = false;
    const t = setTimeout(() => {
      setPickLoading(true);
      fetchContacts({ page: 1, limit: 20, search: pickQuery.trim(), status: "optin" })
        .then((r) => !cancelled && setPickOptions((r.data || []).map(mapContact)))
        .catch(() => { })
        .finally(() => !cancelled && setPickLoading(false));
    }, 300);
    return () => { cancelled = true; clearTimeout(t); };
  }, [open, type, pickQuery]);

  // all / tags / recent ka count backend se (sirf opted-in)
  useEffect(() => {
    if (!open || !["all", "tags", "recent"].includes(type)) return undefined;
    if (type === "tags" && !pickedTags.length) {
      setAuto({ count: 0, contactIds: [], loading: false, error: "" });
      return undefined;
    }

    let cancelled = false;
    setAuto((a) => ({ ...a, loading: true, error: "" }));
    fetchAudience({ type, tags: pickedTags })
      .then((r) => !cancelled && setAuto({ count: r.data.count, contactIds: r.data.contactIds || [], loading: false, error: "" }))
      .catch((e) => !cancelled && setAuto({ count: 0, contactIds: [], loading: false, error: e.message }));
    return () => { cancelled = true; };
  }, [open, type, pickedTags]);

  const count = type === "select" ? picked.length : type === "csv" ? 0 : auto.count;
  const contactIds = type === "select" ? picked.map((c) => c.id) : type === "all" ? [] : auto.contactIds;

  const options = [
    { key: "all", icon: <PeopleAltRoundedIcon />, title: "All Contacts", sub: `(${Number(optedInCount).toLocaleString()} opted-in)` },
    { key: "tags", icon: <SellOutlinedIcon />, title: "By Tags", sub: "(e.g. VIP, Regular)" },
    { key: "select", icon: <PersonAddAltRoundedIcon />, title: "Select Contacts", sub: "(Choose from list)" },
    { key: "csv", icon: <FileUploadOutlinedIcon />, title: "Import CSV", sub: "(Upload specific list)" },
    { key: "recent", icon: <EventRoundedIcon />, title: "Recent Customers", sub: "(Last 30 days)" },
  ];

  const next = () => {
    if (type === "csv") { onImportCsv(); return; }
    onNext({
      type,
      tags: type === "tags" ? pickedTags : [],
      contactIds, // khaali = sab opted-in contacts (createCampaign yahi expect karta hai)
      sendToAll: type === "all",
      count,
    });
  };

  return (
    <DialogShell
      open={open} onClose={onClose} maxWidth="md"
      icon={<TrackChangesRoundedIcon />}
      title="Campaign Audience Selection" subtitle="Choose your audience for this campaign"
    >
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, mb: 2 }}>
        {options.map((o) => {
          const active = type === o.key;
          return (
            <Box
              key={o.key} onClick={() => setType(o.key)}
              sx={{
                display: "flex", alignItems: "center", gap: 1.5, p: 1.6, borderRadius: "12px", cursor: "pointer",
                border: `1.5px solid ${active ? BRAND : "#E3E8EF"}`, bgcolor: active ? "#EAF8F0" : "#fff",
              }}
            >
              <Box sx={{ color: active ? BRAND : "#64748b", display: "flex" }}>{o.icon}</Box>
              <Box sx={{ flex: 1 }}>
                <Typography fontWeight={700} fontSize={14}>{o.title}</Typography>
                <Typography variant="caption" color="text.secondary">{o.sub}</Typography>
              </Box>
              <Box
                sx={{
                  width: 18, height: 18, borderRadius: "50%", border: `2px solid ${active ? BRAND : "#CBD5E1"}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}
              >
                {active && <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: BRAND }} />}
              </Box>
            </Box>
          );
        })}
      </Box>

      {type === "tags" && (
        <Autocomplete
          multiple size="small" options={allTags} value={pickedTags} onChange={(_, v) => setPickedTags(v)}
          renderTags={(value, getTagProps) =>
            value.map((t, i) => {
              const { key, ...tp } = getTagProps({ index: i });
              return <TagChip key={key} tag={t} {...tp} />;
            })
          }
          renderInput={(params) => <TextField {...params} placeholder="Select tags" />}
          sx={{ mb: 2 }}
        />
      )}
      {type === "select" && (
        <Autocomplete
          multiple size="small" value={picked} options={pickOptions} loading={pickLoading}
          filterOptions={(x) => x /* search server par hota hai */}
          onChange={(_, v) => setPicked(v)}
          onInputChange={(_, v, reason) => { if (reason === "input") setPickQuery(v); }}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          getOptionLabel={(c) => `${c.name || "Unknown"} (${c.phone})`}
          noOptionsText="Koi opted-in contact nahi mila"
          renderInput={(params) => (
            <TextField
              {...params}
              placeholder={picked.length ? "" : "Naam ya number se search karein..."}
              helperText="Sirf opted-in contacts dikhte hain aur unhi ko message jayega"
            />
          )}
          sx={{ mb: 2 }}
        />
      )}
      {auto.error && <Alert severity="error" sx={{ mb: 2 }}>{auto.error}</Alert>}

      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Chip
          icon={auto.loading ? <CircularProgress size={14} /> : <LocalOfferRoundedIcon sx={{ fontSize: 16 }} />}
          label={type === "csv" ? "Upload a CSV to continue" : `Selected: ${count.toLocaleString()} contacts`}
          sx={{ bgcolor: "#EAF8F0", color: "#166534", fontWeight: 700 }}
        />
        <Button
          variant="contained" endIcon={<ArrowForwardRoundedIcon />}
          disabled={auto.loading || (type !== "csv" && count === 0)}
          onClick={next} sx={{ ...primaryBtnSx, px: 4, py: 1.1 }}
        >
          Next
        </Button>
      </Box>
    </DialogShell>
  );
}

// ============================== MANAGE TAGS ================================
function TagsDialog({ open, onClose, tags, onAdd, onDelete }) {
  const [value, setValue] = useState("");

  const add = () => {
    const t = value.trim();
    if (!t) return;
    onAdd(t);
    setValue("");
  };

  return (
    <DialogShell
      open={open} onClose={onClose}
      icon={<CampaignRoundedIcon />} title="Contact Tags" subtitle="Tags contacts ko assign karne par save hote hain"
    >
      <Box sx={{ display: "flex", gap: 1, mb: 0.5 }}>
        <TextField
          fullWidth size="small" placeholder="New tag name" value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
        />
        <Button variant="contained" onClick={add} sx={primaryBtnSx}>Add</Button>
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 2 }}>
        Naya tag Add Contact mein suggestion ke roop mein milega. Delete karne par wo sab contacts se hat jata hai.
      </Typography>

      {!tags.length && <Typography color="text.secondary">Abhi koi tag nahi hai</Typography>}

      {tags.map((t) => (
        <Box
          key={t.name}
          sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", py: 1, borderBottom: "1px solid #F1F4F9" }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <TagChip tag={t.name} />
            <Typography variant="body2" color="text.secondary">{t.count} contacts</Typography>
          </Box>
          <IconButton
            size="small" sx={{ color: "#ef4444" }}
            onClick={() => {
              if (t.count === 0 || window.confirm(`"${t.name}" tag ${t.count} contacts se hata dein?`)) onDelete(t.name);
            }}
          >
            <DeleteOutlineRoundedIcon fontSize="small" />
          </IconButton>
        </Box>
      ))}
    </DialogShell>
  );
}