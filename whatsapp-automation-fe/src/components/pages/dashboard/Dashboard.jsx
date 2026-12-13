// src/components/pages/Dashboard/Dashboard.jsx
//
// Data sources:
//   - getCampaignDashboard  -> total / read / failed / readRate (fallback)
//   - fetchStats (contacts) -> total contacts, opted-in, new this month
//   - getAllCampaigns       -> campaigns (sent / delivered / read / failed counts)
//   - getCampaignById       -> messages (read list + failed list with error)
//
// Layout CSS grid se bana hai, isliye cards poori width fill karte hain.

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Card,
  Typography,
  Stack,
  IconButton,
  Button,
  Skeleton,
  Chip,
  Tooltip,
  LinearProgress,
  Alert,
} from "@mui/material";

import ChatBubbleOutlineRoundedIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import DoneAllRoundedIcon from "@mui/icons-material/DoneAllRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import CampaignRoundedIcon from "@mui/icons-material/CampaignRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined";

import { getCampaignDashboard } from "../../api/dashboard.api";
import { fetchStats } from "../../api/contactsApi";
import { getAllCampaigns, getCampaignById } from "../../api/campaignApi";
import SuperAdminDashboard from "./SuperAdminDashboard";

/* ----------------------------- helpers ----------------------------- */
const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

const fmtDate = (iso) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return "—";
  }
};

const statusChipSx = (status) => {
  if (status === "SENT") return { bgcolor: "rgba(46,125,50,0.12)", color: "#2e7d32" };
  if (status === "FAILED") return { bgcolor: "rgba(211,47,47,0.12)", color: "#d32f2f" };
  if (status === "SCHEDULED") return { bgcolor: "rgba(2,136,209,0.12)", color: "#0288d1" };
  return { bgcolor: "rgba(251,140,0,0.12)", color: "#fb8c00" };
};

const cardSx = {
  borderRadius: 3,
  border: "1px solid #E8ECF2",
  boxShadow: "0 2px 10px rgba(15,23,42,0.04)",
  bgcolor: "#fff",
};

/* ----------------------------- pieces ------------------------------ */
function StatCard({ title, value, sub, icon, accent, loading }) {
  return (
    <Card elevation={0} sx={{ ...cardSx, p: 2.2, display: "flex", alignItems: "center", gap: 2 }}>
      <Box
        sx={{
          width: 52,
          height: 52,
          borderRadius: 2.5,
          display: "grid",
          placeItems: "center",
          bgcolor: `${accent}1A`,
          color: accent,
          flexShrink: 0,
          "& svg": { fontSize: 26 },
        }}
      >
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ color: "#64748b", fontWeight: 700, fontSize: 13 }}>{title}</Typography>
        {loading ? (
          <Skeleton width={70} height={38} />
        ) : (
          <Typography sx={{ fontSize: 28, fontWeight: 800, lineHeight: 1.2, color: "#0f172a" }}>
            {Number(value).toLocaleString()}
          </Typography>
        )}
        <Typography sx={{ color: accent, fontSize: 12, fontWeight: 700 }} noWrap>
          {sub}
        </Typography>
      </Box>
    </Card>
  );
}

function SectionCard({ title, icon, action, children, sx }) {
  return (
    <Card elevation={0} sx={{ ...cardSx, display: "flex", flexDirection: "column", ...sx }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ px: 2.5, py: 1.8, borderBottom: "1px solid #F1F4F9" }}
      >
        <Stack direction="row" alignItems="center" spacing={1}>
          {icon}
          <Typography sx={{ fontWeight: 800, fontSize: 16, color: "#0f172a" }}>{title}</Typography>
        </Stack>
        {action}
      </Stack>
      <Box sx={{ flex: 1 }}>{children}</Box>
    </Card>
  );
}

function EmptyState({ icon, title, sub }) {
  return (
    <Box sx={{ textAlign: "center", py: 5, px: 2 }}>
      <Box sx={{ color: "#CBD5E1", "& svg": { fontSize: 44 } }}>{icon}</Box>
      <Typography sx={{ fontWeight: 700, color: "#475569", fontSize: 14, mt: 0.5 }}>{title}</Typography>
      {sub && (
        <Typography sx={{ color: "#94a3b8", fontWeight: 500, fontSize: 12, mt: 0.3 }}>{sub}</Typography>
      )}
    </Box>
  );
}

function MiniChip({ label, bg, color }) {
  return (
    <Chip
      size="small"
      label={label}
      sx={{ bgcolor: bg, color, fontWeight: 800, height: 22, fontSize: 11.5 }}
    />
  );
}

/* ----------------------------- page -------------------------------- */
function ClientDashboard() {
  const navigate = useNavigate();

  const tenantId = useMemo(
    () => localStorage.getItem("tenantId") || "48faf83f-152f-406e-ae8c-65bcbdb0954a",
    []
  );

  const [loading, setLoading] = useState(true);
  const [msgLoading, setMsgLoading] = useState(true);
  const [error, setError] = useState("");

  const [stats, setStats] = useState({ total: 0, read: 0, failed: 0, readRate: "0.00" });
  const [contacts, setContacts] = useState({ total: 0, optedIn: 0, newThisMonth: 0 });
  const [campaigns, setCampaigns] = useState([]);
  const [failedMsgs, setFailedMsgs] = useState([]);
  const [readMsgs, setReadMsgs] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setMsgLoading(true);
    setError("");

    const [dash, cont, camp] = await Promise.allSettled([
      getCampaignDashboard(tenantId),
      fetchStats(),
      getAllCampaigns({ page: 1, limit: 100, q: "", status: "" }),
    ]);

    if (dash.status === "rejected" && camp.status === "rejected") {
      setError(dash.reason?.response?.data?.message || "Failed to load dashboard");
    }

    if (cont.status === "fulfilled") {
      const c = cont.value?.data || {};
      setContacts({ total: n(c.total), optedIn: n(c.optedIn), newThisMonth: n(c.newThisMonth) });
    }

    let all = [];
    if (camp.status === "fulfilled") {
      all = Array.isArray(camp.value?.data) ? camp.value.data : [];
    }
    const list = all.slice(0, 5);
    setCampaigns(list);

    // Totals campaigns ke counts se (same data jo View Campaign mein dikhta hai).
    // Dashboard API (tenantId wali) se jo bada number mile wahi lete hain.
    const sum = all.reduce(
      (a, c) => {
        const sent = n(c?.sentCount);
        const del = n(c?.deliveredCount);
        const rd = n(c?.readCount);
        a.total += Math.max(sent, del, rd); // read hua matlab bheja ja chuka hai
        a.read += rd;
        a.failed += n(c?.failedCount);
        return a;
      },
      { total: 0, read: 0, failed: 0 }
    );
    const d = dash.status === "fulfilled" ? dash.value?.data || {} : {};
    const total = Math.max(sum.total, n(d.total));
    const readCnt = Math.max(sum.read, n(d.read));
    const failedCnt = Math.max(sum.failed, n(d.failed));
    setStats({
      total,
      read: readCnt,
      failed: failedCnt,
      readRate: total ? Math.min((readCnt / total) * 100, 100).toFixed(2) : "0.00",
    });
    setLoading(false);

    // read + failed messages campaign details se (same data jo ViewCampaignDialog dikhata hai)
    const withActivity = list
      .filter((c) => n(c?.sentCount) + n(c?.readCount) + n(c?.failedCount) > 0)
      .slice(0, 4);

    const details = await Promise.allSettled(withActivity.map((c) => getCampaignById(c.id)));

    const failed = [];
    const read = [];
    details.forEach((r, i) => {
      if (r.status !== "fulfilled") return;
      const resp = r.value;
      const campaign = resp?.data?.data || resp?.data || resp;
      const msgs = Array.isArray(campaign?.messages) ? campaign.messages : [];
      msgs.forEach((m) => {
        const st = String(m?.status || "").toUpperCase();
        const row = { ...m, campaignName: withActivity[i]?.name || campaign?.name || "—" };
        if (m?.error || st === "FAILED") failed.push(row);
        else if (st === "READ") read.push(row);
      });
    });

    const byNewest = (a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0);
    // failed messages list mein error mile hain to Failed count unse kam nahi hona chahiye
    setStats((s) => ({ ...s, failed: Math.max(s.failed, failed.length) }));
    setFailedMsgs(failed.sort(byNewest).slice(0, 6));
    setReadMsgs(read.sort(byNewest).slice(0, 6));
    setMsgLoading(false);
  }, [tenantId]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const readPct = Math.min(Math.max(parseFloat(stats.readRate) || 0, 0), 100);

  return (
    // p = sidebar aur content ke beech spacing
    <Box sx={{ width: "100%", boxSizing: "border-box", p: { xs: 2, sm: 3, md: 4 } }}>
      {/* Header */}
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        gap={2}
        sx={{ mb: 2.5 }}
      >
        <Box>
          <Stack direction="row" alignItems="center" gap={1}>
            <Typography sx={{ fontSize: 24, fontWeight: 800, color: "#0f172a" }}>Dashboard</Typography>
            <Chip label="v2.0.0" size="small" sx={{ fontWeight: 700, bgcolor: "#E0ECFF", color: "#2563eb" }} />
          </Stack>
          <Typography sx={{ color: "#64748b", fontWeight: 500, fontSize: 14 }}>
            Overview of your WhatsApp automation activities
          </Typography>
        </Box>

        <Tooltip title="Refresh">
          <IconButton
            onClick={() => setRefreshKey((k) => k + 1)}
            sx={{ border: "1px solid #E5E7EB", borderRadius: 2.5, bgcolor: "#fff" }}
          >
            <RefreshRoundedIcon />
          </IconButton>
        </Tooltip>
      </Stack>

      {/* Banner */}
      <Card
        elevation={0}
        sx={{
          borderRadius: 3.5,
          mb: 2.5,
          background: "linear-gradient(90deg, #6B7FE8 0%, #7B50B8 100%)",
          color: "#fff",
          px: { xs: 2.5, md: 3.5 },
          py: { xs: 2.2, md: 2.6 },
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 3,
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: { xs: 22, md: 26 }, fontWeight: 800 }}>Welcome back!</Typography>
          <Typography sx={{ opacity: 0.95, fontSize: { xs: 13, md: 14.5 }, mt: 0.4 }}>
            Here's what's happening with your WhatsApp automation today.
          </Typography>

          <Box sx={{ mt: 1.8, maxWidth: 420 }}>
            <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.6 }}>
              <Typography sx={{ fontSize: 12, fontWeight: 700, opacity: 0.95 }}>Read rate</Typography>
              <Typography sx={{ fontSize: 12, fontWeight: 800 }}>{readPct}%</Typography>
            </Stack>
            <LinearProgress
              variant="determinate"
              value={readPct}
              sx={{
                height: 7,
                borderRadius: 99,
                bgcolor: "rgba(255,255,255,0.25)",
                "& .MuiLinearProgress-bar": { bgcolor: "#fff", borderRadius: 99 },
              }}
            />
          </Box>
        </Box>

        <Box
          sx={{
            width: 76,
            height: 76,
            borderRadius: 3,
            bgcolor: "rgba(255,255,255,0.16)",
            border: "1px solid rgba(255,255,255,0.35)",
            display: { xs: "none", sm: "grid" },
            placeItems: "center",
          }}
        >
          <ChatBubbleOutlineRoundedIcon sx={{ fontSize: 38 }} />
        </Box>
      </Card>

      {error && (
        <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      {/* Stat cards */}
      <Box
        sx={{
          display: "grid",
          gap: 2,
          mb: 2.5,
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" },
        }}
      >
        <StatCard
          title="Messages Sent"
          value={stats.total}
          sub="Total messages"
          icon={<SendRoundedIcon />}
          accent="#2563eb"
          loading={loading}
        />
        <StatCard
          title="Read"
          value={stats.read}
          sub={`Read rate: ${stats.readRate}%`}
          icon={<DoneAllRoundedIcon />}
          accent="#16a34a"
          loading={loading}
        />
        <StatCard
          title="Failed"
          value={stats.failed}
          sub="Delivery failed"
          icon={<ErrorOutlineRoundedIcon />}
          accent="#ef4444"
          loading={loading}
        />
        <StatCard
          title="Total Contacts"
          value={contacts.total}
          sub={`${contacts.optedIn.toLocaleString()} opted-in • ${contacts.newThisMonth.toLocaleString()} new`}
          icon={<PeopleAltRoundedIcon />}
          accent="#9333ea"
          loading={loading}
        />
      </Box>

      {/* Recent campaigns (full width) */}
      <SectionCard
        title="Recent Campaigns"
        icon={<CampaignRoundedIcon sx={{ color: "#64748b" }} />}
        sx={{ mb: 2.5 }}
        action={
          <Button
            size="small"
            endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />}
            onClick={() => navigate("/campaigns")}
            sx={{ textTransform: "none", fontWeight: 800, color: "#0f766e" }}
          >
            View All
          </Button>
        }
      >
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Box key={i} sx={{ px: 2.5, py: 1.6, borderBottom: "1px solid #F1F4F9" }}>
              <Skeleton width="45%" />
              <Skeleton width="75%" />
            </Box>
          ))
        ) : campaigns.length === 0 ? (
          <EmptyState
            icon={<InboxOutlinedIcon />}
            title="No campaigns yet"
            sub="Create your first campaign to see activity here"
          />
        ) : (
          campaigns.map((c) => (
            <Box
              key={c.id}
              sx={{
                px: 2.5,
                py: 1.5,
                borderBottom: "1px solid #F1F4F9",
                "&:last-child": { borderBottom: 0 },
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                <Typography sx={{ fontWeight: 800, fontSize: 14.5 }} noWrap>
                  {c?.name || "—"}
                </Typography>
                <Chip
                  size="small"
                  label={c?.status || "DRAFT"}
                  sx={{ borderRadius: 99, fontWeight: 800, height: 22, ...statusChipSx(c?.status) }}
                />
              </Stack>

              <Stack direction="row" spacing={0.8} flexWrap="wrap" useFlexGap sx={{ mt: 0.9 }}>
                <MiniChip label={`Total: ${n(c?.totalContacts)}`} bg="rgba(0,0,0,0.06)" color="#334155" />
                <MiniChip label={`Sent: ${n(c?.sentCount)}`} bg="rgba(46,125,50,0.12)" color="#2e7d32" />
                <MiniChip label={`Del: ${n(c?.deliveredCount)}`} bg="rgba(2,136,209,0.12)" color="#0288d1" />
                <MiniChip label={`Read: ${n(c?.readCount)}`} bg="rgba(156,39,176,0.12)" color="#7b1fa2" />
                <MiniChip label={`Fail: ${n(c?.failedCount)}`} bg="rgba(211,47,47,0.12)" color="#d32f2f" />
              </Stack>

              <Typography sx={{ mt: 0.8, fontSize: 12, color: "text.secondary", fontWeight: 600 }}>
                {c?.business?.name || "Business"} • {c?.template?.name || c?.flow?.name || "Template"} •{" "}
                {fmtDate(c?.createdAt)}
              </Typography>
            </Box>
          ))
        )}
      </SectionCard>

      {/* Failed (errors) + Read */}
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: { xs: "1fr", lg: "repeat(2, minmax(0, 1fr))" },
        }}
      >
        <SectionCard
          title="Failed Messages"
          icon={<ErrorOutlineRoundedIcon sx={{ color: "#ef4444" }} />}
          action={
            <Chip
              size="small"
              label={`${stats.failed} failed`}
              sx={{ bgcolor: "rgba(211,47,47,0.12)", color: "#d32f2f", fontWeight: 800 }}
            />
          }
        >
          {msgLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Box key={i} sx={{ px: 2.5, py: 1.5, borderBottom: "1px solid #F1F4F9" }}>
                <Skeleton width="40%" />
                <Skeleton width="85%" />
              </Box>
            ))
          ) : failedMsgs.length === 0 ? (
            <EmptyState
              icon={<CheckCircleOutlineRoundedIcon />}
              title="No failed messages"
              sub="Delivery errors will show up here"
            />
          ) : (
            failedMsgs.map((m, i) => (
              <Box
                key={m.id || i}
                sx={{
                  px: 2.5,
                  py: 1.4,
                  borderBottom: "1px solid #F1F4F9",
                  "&:last-child": { borderBottom: 0 },
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                  <Typography sx={{ fontWeight: 800, fontSize: 14, wordBreak: "break-all" }}>
                    {m?.contact?.phone || "—"}
                  </Typography>
                  <Typography sx={{ fontSize: 12, color: "text.secondary", fontWeight: 600, flexShrink: 0 }}>
                    {fmtDate(m?.createdAt)}
                  </Typography>
                </Stack>
                <Typography sx={{ fontSize: 12, color: "text.secondary", fontWeight: 600, mb: 0.5 }}>
                  {m.campaignName}
                </Typography>
                <Typography
                  sx={{
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: "#d32f2f",
                    bgcolor: "rgba(211,47,47,0.08)",
                    borderRadius: 1.2,
                    px: 1,
                    py: 0.5,
                    wordBreak: "break-word",
                  }}
                >
                  Error: {m?.error || "Message failed"}
                </Typography>
              </Box>
            ))
          )}
        </SectionCard>

        <SectionCard
          title="Recently Read"
          icon={<DoneAllRoundedIcon sx={{ color: "#16a34a" }} />}
          action={
            <Chip
              size="small"
              label={`${stats.read} read`}
              sx={{ bgcolor: "rgba(46,125,50,0.12)", color: "#2e7d32", fontWeight: 800 }}
            />
          }
        >
          {msgLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Box key={i} sx={{ px: 2.5, py: 1.5, borderBottom: "1px solid #F1F4F9" }}>
                <Skeleton width="50%" />
                <Skeleton width="70%" />
              </Box>
            ))
          ) : readMsgs.length === 0 ? (
            <EmptyState
              icon={<DoneAllRoundedIcon />}
              title="No read messages yet"
              sub="Messages read by contacts will appear here"
            />
          ) : (
            readMsgs.map((m, i) => (
              <Box
                key={m.id || i}
                sx={{
                  px: 2.5,
                  py: 1.4,
                  borderBottom: "1px solid #F1F4F9",
                  "&:last-child": { borderBottom: 0 },
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                  <Typography sx={{ fontWeight: 800, fontSize: 14, wordBreak: "break-all" }}>
                    {m?.contact?.phone || "—"}
                  </Typography>
                  <Chip
                    size="small"
                    label="READ"
                    sx={{ bgcolor: "rgba(156,39,176,0.12)", color: "#7b1fa2", fontWeight: 800, height: 20 }}
                  />
                </Stack>
                <Typography sx={{ fontSize: 12, color: "text.secondary", fontWeight: 600, mt: 0.3 }}>
                  {m.campaignName} • {fmtDate(m?.createdAt)}
                </Typography>
              </Box>
            ))
          )}
        </SectionCard>
      </Box>
    </Box>
  );
}

/* Super Admin ko client list, baaki sabko normal dashboard */
export default function Dashboard() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  return user?.role === "SUPER_ADMIN" ? <SuperAdminDashboard /> : <ClientDashboard />;
}