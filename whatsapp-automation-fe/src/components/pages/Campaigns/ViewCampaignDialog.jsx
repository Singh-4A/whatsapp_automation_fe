import React from "react";
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Stack,
    Typography,
    Chip,
    Divider,
    Box,
    Table,
    TableHead,
    TableRow,
    TableCell,
    TableBody,
    Skeleton,
} from "@mui/material";

const statusChipSx = (status) => {
    if (status === "SENT") return { bgcolor: "rgba(46, 125, 50, 0.12)", color: "#2e7d32" };
    if (status === "FAILED") return { bgcolor: "rgba(211, 47, 47, 0.12)", color: "#d32f2f" };
    if (status === "SCHEDULED") return { bgcolor: "rgba(2, 136, 209, 0.12)", color: "#0288d1" };
    return { bgcolor: "rgba(251, 140, 0, 0.12)", color: "#fb8c00" };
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

export default function ViewCampaignDialog({ open, onClose, loading, data }) {
    const c = data;

    const total = safeNum(c?.totalContacts);
    const sent = safeNum(c?.sentCount);
    const del = safeNum(c?.deliveredCount);
    const read = safeNum(c?.readCount);
    const fail = safeNum(c?.failedCount);

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
            <DialogTitle sx={{ fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span>View Campaign</span>
                {loading ? (
                    <Skeleton width={120} height={26} />
                ) : (
                    <Chip size="small" label={c?.status || "DRAFT"} sx={{ borderRadius: 999, fontWeight: 900, ...statusChipSx(c?.status) }} />
                )}
            </DialogTitle>

            <DialogContent sx={{ pt: 1.5 }}>
                {/* Top summary */}
                <Stack spacing={1}>
                    <Typography sx={{ fontWeight: 900, fontSize: 18 }}>
                        {loading ? <Skeleton width={260} /> : (c?.name || "—")}
                    </Typography>

                    <Stack direction="row" spacing={1} flexWrap="wrap">
                        {loading ? (
                            <>
                                <Skeleton width={140} height={24} />
                                <Skeleton width={140} height={24} />
                                <Skeleton width={140} height={24} />
                            </>
                        ) : (
                            <>
                                <Chip size="small" label={`Business: ${c?.business?.name || "—"}`} sx={{ bgcolor: "rgba(0,0,0,0.06)", fontWeight: 800 }} />
                                <Chip size="small" label={`Template: ${c?.template?.name || "—"}`} sx={{ bgcolor: "rgba(0,0,0,0.06)", fontWeight: 800 }} />
                                <Chip size="small" label={`WABA: ${c?.whatsappAccount?.phoneNumber || "—"}`} sx={{ bgcolor: "rgba(0,0,0,0.06)", fontWeight: 800 }} />
                            </>
                        )}
                    </Stack>

                    <Divider sx={{ my: 1.2 }} />

                    {/* Counts */}
                    <Stack direction="row" spacing={1} flexWrap="wrap">
                        {loading ? (
                            <Skeleton width={360} />
                        ) : (
                            <>
                                <Chip size="small" label={`Total: ${total}`} sx={{ bgcolor: "rgba(0,0,0,0.06)", fontWeight: 900 }} />
                                <Chip size="small" label={`Sent: ${sent}`} sx={{ bgcolor: "rgba(46,125,50,0.12)", color: "#2e7d32", fontWeight: 900 }} />
                                <Chip size="small" label={`Del: ${del}`} sx={{ bgcolor: "rgba(2,136,209,0.12)", color: "#0288d1", fontWeight: 900 }} />
                                <Chip size="small" label={`Read: ${read}`} sx={{ bgcolor: "rgba(156,39,176,0.12)", color: "#7b1fa2", fontWeight: 900 }} />
                                <Chip size="small" label={`Fail: ${fail}`} sx={{ bgcolor: "rgba(211,47,47,0.12)", color: "#d32f2f", fontWeight: 900 }} />
                                <Chip size="small" label={`Contacts: ${safeNum(c?._count?.campaignContacts)}`} sx={{ bgcolor: "rgba(0,0,0,0.06)", fontWeight: 900 }} />
                                <Chip size="small" label={`Messages: ${safeNum(c?._count?.messages)}`} sx={{ bgcolor: "rgba(0,0,0,0.06)", fontWeight: 900 }} />
                            </>
                        )}
                    </Stack>

                    <Divider sx={{ my: 1.2 }} />

                    {/* Dates */}
                    <Box>
                        <Typography sx={{ fontSize: 13, fontWeight: 800, color: "text.secondary" }}>
                            Created: {loading ? <Skeleton width={220} /> : fmtDate(c?.createdAt)}
                        </Typography>
                        <Typography sx={{ fontSize: 13, fontWeight: 800, color: "text.secondary" }}>
                            Scheduled: {loading ? <Skeleton width={220} /> : fmtDate(c?.scheduledAt)}
                        </Typography>
                        <Typography sx={{ fontSize: 13, fontWeight: 800, color: "text.secondary" }}>
                            Sent At: {loading ? <Skeleton width={220} /> : fmtDate(c?.sentAt)}
                        </Typography>
                    </Box>

                    {/* Messages table (optional) */}
                    <Divider sx={{ my: 1.2 }} />
                    <Typography sx={{ fontWeight: 900, mb: 1 }}>Recent Messages</Typography>

                    <Box sx={{ border: "1px solid #eee", borderRadius: 2, overflow: "hidden" }}>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell sx={{ fontWeight: 900 }}>To</TableCell>
                                    <TableCell sx={{ fontWeight: 900 }}>Status</TableCell>
                                    <TableCell sx={{ fontWeight: 900 }}>Error</TableCell>
                                    <TableCell sx={{ fontWeight: 900 }}>Created</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {loading ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell><Skeleton width={140} /></TableCell>
                                            <TableCell><Skeleton width={80} /></TableCell>
                                            <TableCell><Skeleton width={160} /></TableCell>
                                            <TableCell><Skeleton width={140} /></TableCell>
                                        </TableRow>
                                    ))
                                ) : (Array.isArray(c?.messages) && c.messages.length > 0 ? (
                                    c.messages.map((m) => (
                                        <TableRow key={m.id}>
                                            <TableCell sx={{ fontWeight: 700 }}>
                                                {m?.contact?.phone || "—"}
                                            </TableCell>

                                            <TableCell>
                                                <Chip
                                                    size="small"
                                                    label={String(m?.status || "—")}
                                                    sx={{ borderRadius: 999, fontWeight: 900, bgcolor: "rgba(0,0,0,0.06)" }}
                                                />
                                            </TableCell>
                                            <TableCell sx={{ maxWidth: 260, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                                {m?.error || "—"}
                                            </TableCell>
                                            <TableCell>{fmtDate(m?.createdAt)}</TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={3}>
                                            <Typography sx={{ color: "text.secondary", fontWeight: 700 }}>
                                                No messages found
                                            </Typography>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Box>
                </Stack>
            </DialogContent>

            <DialogActions sx={{ p: 2 }}>
                <Button onClick={onClose} sx={{ textTransform: "none", fontWeight: 900 }}>
                    Close
                </Button>
            </DialogActions>
        </Dialog>
    );
}
