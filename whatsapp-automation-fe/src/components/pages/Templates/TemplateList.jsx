import React, { useEffect, useMemo, useState } from "react";
import {
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    Divider,
    InputAdornment,
    MenuItem,
    Select,
    Skeleton,
    Stack,
    TextField,
    Typography,
    Tooltip,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Pagination,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions,
} from "@mui/material";

import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import ViewModuleRoundedIcon from "@mui/icons-material/ViewModuleRounded";
import TableRowsRoundedIcon from "@mui/icons-material/TableRowsRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import CategoryRoundedIcon from "@mui/icons-material/CategoryRounded";
import TranslateRoundedIcon from "@mui/icons-material/TranslateRounded";
import ImageRoundedIcon from "@mui/icons-material/ImageRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";

import { useNavigate } from "react-router-dom";
import { deleteTemplateApi, getTemplatesApi } from "../../api/templates.api";

// ---------------- helpers ----------------
function formatDate(iso) {
    if (!iso) return "—";
    try {
        const d = new Date(iso);
        return d.toLocaleString();
    } catch {
        return iso;
    }
}

function pickHeaderType(t) {
    const c = Array.isArray(t?.components) ? t.components : [];
    const header = c.find((x) => x?.type === "HEADER");
    if (!header) return "—";
    return header.format || "—";
}

function statusChipProps(status) {
    const s = String(status || "").toUpperCase();

    if (s === "APPROVED")
        return {
            label: "APPROVED",
            sx: {
                bgcolor: "rgba(34,197,94,0.14)",
                color: "#166534",
                fontWeight: 950,
                borderRadius: "999px",
            },
        };

    if (s === "PENDING")
        return {
            label: "PENDING",
            sx: {
                bgcolor: "rgba(245,158,11,0.16)",
                color: "#92400e",
                fontWeight: 950,
                borderRadius: "999px",
            },
        };

    if (s === "REJECTED")
        return {
            label: "REJECTED",
            sx: {
                bgcolor: "rgba(239,68,68,0.14)",
                color: "#991b1b",
                fontWeight: 950,
                borderRadius: "999px",
            },
        };

    return {
        label: s || "—",
        sx: {
            bgcolor: "rgba(148,163,184,0.20)",
            color: "#334155",
            fontWeight: 950,
            borderRadius: "999px",
        },
    };
}

function leftAccent(status) {
    const s = String(status || "").toUpperCase();
    if (s === "APPROVED") return "rgba(34,197,94,0.55)";
    if (s === "PENDING") return "rgba(245,158,11,0.55)";
    if (s === "REJECTED") return "rgba(239,68,68,0.55)";
    return "rgba(148,163,184,0.55)";
}

function cardBgByStatus(status) {
    const s = String(status || "").toUpperCase();
    if (s === "APPROVED") return "rgba(34,197,94,0.06)";
    if (s === "PENDING") return "rgba(245,158,11,0.06)";
    if (s === "REJECTED") return "rgba(239,68,68,0.05)";
    return "#ffffff";
}

// ✅ ellipsis helpers
const ellipsis1 = {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
};

const ellipsis2 = {
    overflow: "hidden",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
};

// ✅ view switch
function ViewSwitch({ value, onChange }) {
    return (
        <Stack
            direction="row"
            sx={{
                border: "1px solid #E5E7EB",
                borderRadius: "12px",
                overflow: "hidden",
                bgcolor: "#fff",
            }}
        >
            <Tooltip title="Grid view">
                <IconButton
                    onClick={() => onChange("cards")}
                    sx={{
                        borderRadius: 0,
                        px: 1.2,
                        bgcolor: value === "cards" ? "rgba(43,179,163,0.12)" : "transparent",
                    }}
                >
                    <ViewModuleRoundedIcon />
                </IconButton>
            </Tooltip>

            <Divider orientation="vertical" flexItem />

            <Tooltip title="Table view">
                <IconButton
                    onClick={() => onChange("table")}
                    sx={{
                        borderRadius: 0,
                        px: 1.2,
                        bgcolor: value === "table" ? "rgba(43,179,163,0.12)" : "transparent",
                    }}
                >
                    <TableRowsRoundedIcon />
                </IconButton>
            </Tooltip>
        </Stack>
    );
}

// ---------------- skeleton card ----------------
function TemplateCardSkeleton() {
    return (
        <Card sx={{ borderRadius: "18px", border: "1px solid #E5E7EB", boxShadow: "none", overflow: "hidden" }}>
            <CardContent sx={{ p: 2 }}>
                <Stack spacing={1.2}>
                    <Stack direction="row" alignItems="center" justifyContent="space-between">
                        <Skeleton variant="text" width="60%" height={26} />
                        <Skeleton variant="rounded" width={95} height={26} />
                    </Stack>

                    <Stack direction="row" spacing={1}>
                        <Skeleton variant="rounded" width={92} height={26} />
                        <Skeleton variant="rounded" width={54} height={26} />
                    </Stack>

                    <Divider sx={{ my: 0.6 }} />

                    <Skeleton variant="text" width="35%" height={18} />
                    <Skeleton variant="rounded" width="100%" height={56} />

                    <Stack spacing={1} sx={{ mt: 0.5 }}>
                        <Skeleton variant="text" width="70%" height={18} />
                        <Skeleton variant="text" width="60%" height={18} />
                    </Stack>

                    <Stack direction="row" spacing={1} sx={{ mt: 1, justifyContent: "flex-end" }}>
                        <Skeleton variant="circular" width={36} height={36} />
                        <Skeleton variant="circular" width={36} height={36} />
                        <Skeleton variant="circular" width={36} height={36} />
                    </Stack>
                </Stack>
            </CardContent>
        </Card>
    );
}

// ---------------- main ----------------
export default function TemplateList() {
    const nav = useNavigate();

    const [loading, setLoading] = useState(true);
    const [rows, setRows] = useState([]);

    const [view, setView] = useState("cards"); // cards | table
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("ALL");

    const [page, setPage] = useState(1);
    const pageSize = 9;

    // delete confirm
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteItem, setDeleteItem] = useState(null);
    const [deleting, setDeleting] = useState(false);

    async function fetchTemplates() {
        try {
            setLoading(true);
            const data = await getTemplatesApi();
            const list = Array.isArray(data?.templates) ? data.templates : [];

            list.sort((a, b) => {
                const da = new Date(a?.createdAt || 0).getTime();
                const db = new Date(b?.createdAt || 0).getTime();
                return db - da;
            });

            setRows(list);
        } catch (e) {
            console.error(e);
            setRows([]);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchTemplates();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return rows.filter((t) => {
            const s = String(t?.status || "").toUpperCase();
            if (status !== "ALL" && s !== status) return false;

            if (!q) return true;
            const hay = `${t?.name || ""} ${t?.category || ""} ${t?.language || ""} ${t?.bodyText || ""}`.toLowerCase();
            return hay.includes(q);
        });
    }, [rows, search, status]);

    const totalPages = useMemo(() => Math.max(1, Math.ceil(filtered.length / pageSize)), [filtered.length]);

    const pageItems = useMemo(() => {
        const start = (page - 1) * pageSize;
        return filtered.slice(start, start + pageSize);
    }, [filtered, page, pageSize]);

    useEffect(() => {
        setPage(1);
    }, [search, status]);

    const openDelete = (t) => {
        setDeleteItem(t);
        setDeleteOpen(true);
    };

    const confirmDelete = async () => {
        if (!deleteItem?.id) return;
        try {
            setDeleting(true);
            await deleteTemplateApi(deleteItem.id);
            setRows((prev) => prev.filter((x) => x.id !== deleteItem.id));
            setDeleteOpen(false);
            setDeleteItem(null);
        } catch (e) {
            console.error(e);
        } finally {
            setDeleting(false);
        }
    };

    // ✅ sticky offsets
    const TOP_STICKY = -20;
    const FILTER_STICKY = 86;

    return (
        <Box
            sx={{
                width: "100%",
                minHeight: "calc(100vh - 64px)",
                display: "flex",
                flexDirection: "column",
                gap: 1.5,
                maxWidth: "100%",
                mx: 0,
                px: { xs: 1, md: 1.5 },
                py: 1.2,
            }}
        >
            {/* ✅ Sticky header */}
            <Box
                sx={{
                    position: "sticky",
                    top: TOP_STICKY,
                    zIndex: 50,

                    // ✅ Glass effect
                    bgcolor: "rgba(255,255,255,0.55)",
                    backdropFilter: "blur(10px)",
                    WebkitBackdropFilter: "blur(10px)",
                    // ✅ Separation + nice depth
                    borderBottom: "1px solid rgba(226,232,240,0.75)",
                    boxShadow: "0 10px 24px rgba(15,23,42,0.08)",

                    // ✅ spacing so cards don't peek
                    pb: 1.5,
                    pt: 1.2,
                    px: { xs: 0, md: 0 },                  // keep page padding controlled outside
                }}>
                {/* Top bar */}
                <Box
                    sx={{
                        borderRadius: "18px",
                        border: "1px solid #E5E7EB",
                        bgcolor: "#f8fafc",
                        px: { xs: 1.5, md: 2 },
                        py: 1.4,
                        display: "flex",
                        alignItems: { xs: "stretch", md: "center" },
                        justifyContent: "space-between",
                        gap: 1.2,
                        flexWrap: "wrap",
                    }}
                >
                    <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontSize: 22, fontWeight: 950, color: "#0f172a" }}>Templates</Typography>
                        <Typography sx={{ mt: 0.3, color: "#64748b", fontSize: 13, fontWeight: 650 }}>
                            List of all templates from API
                        </Typography>
                    </Box>

                    <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", alignItems: "center" }}>
                        <Button
                            variant="contained"
                            startIcon={<AddRoundedIcon />}
                            onClick={() => nav("/templates/create")}
                            sx={{
                                borderRadius: "12px",
                                textTransform: "none",
                                fontWeight: 950,
                                px: 2,
                                bgcolor: "rgba(43,179,163,1)",
                                "&:hover": { bgcolor: "rgba(32,150,136,1)" },
                            }}
                        >
                            Create Template
                        </Button>
                        <ViewSwitch value={view} onChange={setView} />
                    </Stack>
                </Box>

                {/* Filters */}
                <Card
                    sx={{ position: "sticky", top: TOP_STICKY, zIndex: 20, bgcolor: "#f1f5f9", pb: 1.2 }}
                >
                    <CardContent sx={{ p: 2 }}>
                        <Box
                            sx={{
                                display: "grid",
                                gridTemplateColumns: { xs: "1fr", md: "2fr 1fr 0.6fr" },
                                gap: 1.2,
                                alignItems: "center",
                                pt: 1.2,
                            }}
                        >
                            <TextField
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by name / body / language..."
                                fullWidth
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchRoundedIcon />
                                        </InputAdornment>
                                    ),
                                }}
                            />

                            <Select value={status} onChange={(e) => setStatus(e.target.value)} fullWidth>
                                <MenuItem value="ALL">All status</MenuItem>
                                <MenuItem value="APPROVED">Approved</MenuItem>
                                <MenuItem value="PENDING">Pending</MenuItem>
                                <MenuItem value="REJECTED">Rejected</MenuItem>
                            </Select>

                            <Chip label={`${filtered.length} templates`} sx={{ width: "100%", fontWeight: 950, bgcolor: "rgba(2,6,23,0.06)" }} />
                        </Box>
                    </CardContent>
                </Card>
            </Box>

            {/* ✅ Cards view (OVERLAP FIXED) */}
            {view === "cards" ? (
                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns: {
                            xs: "1fr",
                            sm: "repeat(2, minmax(0, 1fr))",
                            lg: "repeat(4, minmax(0, 1fr))",
                        },
                        gap: 1.5, // ✅ proper gap, no overlap
                        alignItems: "stretch",
                        pt: 1.2, // ✅ add this
                    }}
                >
                    {loading ? (
                        Array.from({ length: 9 }).map((_, i) => <TemplateCardSkeleton key={i} />)
                    ) : pageItems.length === 0 ? (
                        <Card sx={{ borderRadius: "18px", border: "1px dashed #CBD5E1", boxShadow: "none" }}>
                            <CardContent sx={{ p: 3 }}>
                                <Typography sx={{ fontWeight: 950, color: "#0f172a" }}>No templates found</Typography>
                                <Typography sx={{ color: "#64748b", mt: 0.5, fontWeight: 650 }}>
                                    Try changing search / status filter.
                                </Typography>
                            </CardContent>
                        </Card>
                    ) : (
                        pageItems.map((t) => {
                            const sp = statusChipProps(t?.status);
                            const headerType = pickHeaderType(t);

                            return (
                                <Card
                                    key={t.id}
                                    sx={{
                                        width: "100%",
                                        borderRadius: "18px",
                                        border: "1px solid #E5E7EB",
                                        boxShadow: "none",
                                        overflow: "hidden",
                                        position: "relative",
                                        bgcolor: cardBgByStatus(t?.status),
                                        display: "flex",
                                        flexDirection: "column",
                                        minHeight: 270, // ✅ enough height so footer never overlaps
                                        "&:before": {
                                            content: '""',
                                            position: "absolute",
                                            left: 0,
                                            top: 0,
                                            bottom: 0,
                                            width: 3,
                                            bgcolor: leftAccent(t?.status),
                                        },
                                    }}
                                >
                                    <CardContent sx={{ p: 2, flex: 1, display: "flex", flexDirection: "column" }}>
                                        {/* Name + status */}
                                        <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={1}>
                                            <Typography sx={{ fontWeight: 950, color: "#0f172a", fontSize: 16, lineHeight: 1.2, ...ellipsis1, maxWidth: "70%" }}>
                                                {t?.name || "—"}
                                            </Typography>
                                            <Chip {...sp} size="small" />
                                        </Stack>

                                        {/* pills */}
                                        <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: "wrap" }}>
                                            <Chip icon={<CategoryRoundedIcon />} label={t?.category || "—"} size="small" sx={{ fontWeight: 900, bgcolor: "rgba(255,255,255,0.9)" }} />
                                            <Chip icon={<TranslateRoundedIcon />} label={t?.language || "—"} size="small" sx={{ fontWeight: 900, bgcolor: "rgba(255,255,255,0.9)" }} />
                                        </Stack>

                                        <Divider sx={{ my: 1.3 }} />

                                        {/* Body */}
                                        <Typography sx={{ fontWeight: 950, color: "#0f172a", fontSize: 13.5, mb: 0.4 }}>Body</Typography>

                                        <Box sx={{ height: 42 }}>
                                            <Typography sx={{ color: "#334155", fontSize: 13.5, ...ellipsis2 }}>
                                                {String(t?.bodyText || "—")}
                                            </Typography>
                                        </Box>

                                        {/* Details */}
                                        <Stack spacing={0.8} sx={{ mt: 1.2 }}>
                                            <Stack direction="row" spacing={1} alignItems="center" sx={{ color: "#475569" }}>
                                                <CalendarMonthRoundedIcon fontSize="small" />
                                                <Typography sx={{ fontSize: 13.2, fontWeight: 700, ...ellipsis1 }}>{formatDate(t?.createdAt)}</Typography>
                                            </Stack>

                                            <Stack direction="row" spacing={1} alignItems="center" sx={{ color: "#475569" }}>
                                                <ImageRoundedIcon fontSize="small" />
                                                <Typography sx={{ fontSize: 13.2, fontWeight: 700, ...ellipsis1 }}>Header: {headerType}</Typography>
                                            </Stack>
                                        </Stack>

                                        {/* ✅ push footer to bottom always */}
                                        <Box sx={{ flexGrow: 1 }} />

                                        {/* ✅ ICON actions (no buttons) */}
                                        <Stack direction="row" spacing={1} sx={{ mt: 1.2, justifyContent: "flex-end" }}>
                                            <Tooltip title="View">
                                                <IconButton
                                                    onClick={() => nav(`/templates/${t.id}`)}
                                                    sx={{
                                                        border: "1px solid #E5E7EB",
                                                        bgcolor: "rgba(255,255,255,0.75)",
                                                        borderRadius: "12px",
                                                    }}
                                                >
                                                    <VisibilityRoundedIcon />
                                                </IconButton>
                                            </Tooltip>

                                            <Tooltip title="Edit">
                                                <IconButton
                                                    onClick={() => nav(`/templates/edit/${t.id}`)}
                                                    sx={{
                                                        border: "1px solid #E5E7EB",
                                                        bgcolor: "rgba(255,255,255,0.75)",
                                                        borderRadius: "12px",
                                                    }}
                                                >
                                                    <EditRoundedIcon />
                                                </IconButton>
                                            </Tooltip>

                                            <Tooltip title="Delete">
                                                <IconButton
                                                    onClick={() => openDelete(t)}
                                                    sx={{
                                                        border: "1px solid rgba(239,68,68,0.35)",
                                                        bgcolor: "rgba(239,68,68,0.10)",
                                                        color: "#ef4444",
                                                        borderRadius: "12px",
                                                        "&:hover": { bgcolor: "rgba(239,68,68,0.18)" },
                                                    }}
                                                >
                                                    <DeleteRoundedIcon />
                                                </IconButton>
                                            </Tooltip>
                                        </Stack>
                                    </CardContent>
                                </Card>
                            );
                        })
                    )}
                </Box>
            ) : (
                <TableContainer component={Paper} sx={{ borderRadius: "18px", border: "1px solid #E5E7EB", boxShadow: "none" }}>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 950 }}>Name</TableCell>
                                <TableCell sx={{ fontWeight: 950 }}>Status</TableCell>
                                <TableCell sx={{ fontWeight: 950 }}>Category</TableCell>
                                <TableCell sx={{ fontWeight: 950 }}>Language</TableCell>
                                <TableCell sx={{ fontWeight: 950 }}>Header</TableCell>
                                <TableCell sx={{ fontWeight: 950 }}>Created</TableCell>
                                <TableCell sx={{ fontWeight: 950, textAlign: "right" }}>Actions</TableCell>
                            </TableRow>
                        </TableHead>

                        <TableBody>
                            {loading
                                ? Array.from({ length: 8 }).map((_, i) => (
                                    <TableRow key={i}>
                                        {Array.from({ length: 7 }).map((__, j) => (
                                            <TableCell key={j}>
                                                <Skeleton height={18} />
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                ))
                                : pageItems.map((t) => {
                                    const sp = statusChipProps(t?.status);
                                    return (
                                        <TableRow key={t.id} hover>
                                            <TableCell sx={{ fontWeight: 900, color: "#0f172a", maxWidth: 260 }}>
                                                <Box component="span" sx={{ display: "block", ...ellipsis1 }}>
                                                    {t?.name || "—"}
                                                </Box>
                                            </TableCell>
                                            <TableCell><Chip {...sp} size="small" /></TableCell>
                                            <TableCell sx={{ maxWidth: 140 }}>
                                                <Box component="span" sx={{ display: "block", ...ellipsis1 }}>{t?.category || "—"}</Box>
                                            </TableCell>
                                            <TableCell sx={{ maxWidth: 90 }}>
                                                <Box component="span" sx={{ display: "block", ...ellipsis1 }}>{t?.language || "—"}</Box>
                                            </TableCell>
                                            <TableCell sx={{ maxWidth: 140 }}>
                                                <Box component="span" sx={{ display: "block", ...ellipsis1 }}>{pickHeaderType(t)}</Box>
                                            </TableCell>
                                            <TableCell sx={{ maxWidth: 220 }}>
                                                <Box component="span" sx={{ display: "block", ...ellipsis1 }}>{formatDate(t?.createdAt)}</Box>
                                            </TableCell>

                                            <TableCell sx={{ textAlign: "right", whiteSpace: "nowrap" }}>
                                                <Tooltip title="View">
                                                    <IconButton size="small" onClick={() => nav(`/templates/${t.id}`)}>
                                                        <VisibilityRoundedIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>

                                                <Tooltip title="Edit">
                                                    <IconButton size="small" onClick={() => nav(`/templates/edit/${t.id}`)}>
                                                        <EditRoundedIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>

                                                <Tooltip title="Delete">
                                                    <IconButton size="small" onClick={() => openDelete(t)} sx={{ color: "#ef4444" }}>
                                                        <DeleteRoundedIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            {/* Pagination */}
            <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
                <Pagination count={totalPages} page={page} onChange={(_, p) => setPage(p)} shape="rounded" />
            </Box>

            {/* Delete Confirm Dialog */}
            <Dialog open={deleteOpen} onClose={() => (deleting ? null : setDeleteOpen(false))}>
                <DialogTitle sx={{ fontWeight: 950 }}>Delete template?</DialogTitle>
                <DialogContent>
                    <DialogContentText sx={{ color: "#475569" }}>
                        Are you sure you want to delete <strong>{deleteItem?.name || "this template"}</strong>? This action cannot be undone.
                    </DialogContentText>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button
                        variant="outlined"
                        onClick={() => setDeleteOpen(false)}
                        disabled={deleting}
                        sx={{ borderRadius: "12px", textTransform: "none", fontWeight: 900 }}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={confirmDelete}
                        disabled={deleting}
                        sx={{ borderRadius: "12px", textTransform: "none", fontWeight: 950, bgcolor: "#ef4444", "&:hover": { bgcolor: "#dc2626" } }}
                    >
                        {deleting ? "Deleting..." : "Delete"}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
